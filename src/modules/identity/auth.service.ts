import { and, eq, gt, isNull } from "drizzle-orm";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "@/modules/identity/password";
import type { DatabaseClient } from "@/shared/db/client";
import {
  authActionTokens,
  authSessions,
  storeMemberships,
  stores,
  users,
  type SaasPlanTier,
  type StoreMemberRole,
  type StoreStatus,
} from "@/shared/db/schema";
import {
  DomainError,
  EmailAlreadyRegisteredError,
  InvalidCredentialsError,
  InvalidOrExpiredActionTokenError,
} from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const VERIFY_EMAIL_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_PASSWORD_TTL_MS = 60 * 60 * 1000;

export interface AuthenticatedStoreSummary {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly status: StoreStatus;
  readonly planTier: SaasPlanTier;
  readonly countryCode: string;
  readonly defaultCurrencyCode: string;
  readonly role: StoreMemberRole;
}

export interface AuthenticatedUserView {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly emailVerified: boolean;
  readonly platformRole: "USER" | "PLATFORM_SUPERADMIN";
}

export interface SessionResolution {
  readonly user: AuthenticatedUserView;
  readonly stores: AuthenticatedStoreSummary[];
  readonly freeStoresOwnedCount: number;
}

/**
 * Determines the smart post-authentication destination according to Spec 003 RF-02.
 */
export function resolvePostAuthDestination(
  memberStores: readonly { slug: string }[],
): string {
  if (memberStores.length === 0) return "/onboarding";
  if (memberStores.length === 1) return `/stores/${memberStores[0].slug}`;
  return "/stores";
}

/**
 * Identity & Access Management service handling registration, sessions, email verification,
 * and single-use password recovery.
 */
export class AuthService {
  private readonly db: DatabaseClient;
  private readonly audit: AuditService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.audit = new AuditService(db);
  }

  public async register(input: {
    fullName: string;
    email: string;
    password: string;
    userAgent?: string;
    ipAddress?: string;
  }) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const trimmedName = input.fullName.trim();

    if (trimmedName.length < 2) {
      throw new DomainError(
        "INVALID_FULL_NAME",
        "Ingresa tu nombre completo (mínimo 2 caracteres).",
        400,
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new DomainError(
        "INVALID_EMAIL",
        "Ingresa una dirección de correo electrónico válida.",
        400,
      );
    }

    const existing = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existing.length > 0) {
      throw new EmailAlreadyRegisteredError();
    }

    const passwordHash = await hashPassword(input.password);
    const sessionPair = generateOpaqueToken(32);
    const verifyPair = generateOpaqueToken(24);
    const now = nowUtc();

    const createdUser = await this.db.transaction(async (tx) => {
      const [userRow] = await tx
        .insert(users)
        .values({
          email: normalizedEmail,
          passwordHash,
          fullName: trimmedName,
          platformRole: "USER",
        })
        .returning();

      await tx.insert(authSessions).values({
        userId: userRow.id,
        tokenHash: sessionPair.tokenHash,
        userAgent: input.userAgent?.slice(0, 255) ?? null,
        ipAddress: input.ipAddress?.slice(0, 64) ?? null,
        expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
      });

      await tx.insert(authActionTokens).values({
        userId: userRow.id,
        purpose: "EMAIL_VERIFICATION",
        tokenHash: verifyPair.tokenHash,
        expiresAt: new Date(now.getTime() + VERIFY_EMAIL_TTL_MS),
      });

      return userRow;
    });

    await this.audit.record({
      actorUserId: createdUser.id,
      action: "user.registered",
      entityType: "user",
      entityId: createdUser.id,
      metadata: { email: createdUser.email },
    });

    return {
      user: this.toUserView(createdUser),
      sessionToken: sessionPair.rawToken,
      verificationToken: verifyPair.rawToken,
      nextPath: "/onboarding",
    };
  }

  public async login(input: {
    email: string;
    password: string;
    userAgent?: string;
    ipAddress?: string;
  }) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const [userRow] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (!userRow) {
      throw new InvalidCredentialsError();
    }

    const valid = await verifyPassword(input.password, userRow.passwordHash);
    if (!valid) {
      throw new InvalidCredentialsError();
    }

    const sessionPair = generateOpaqueToken(32);
    const now = nowUtc();

    await this.db.insert(authSessions).values({
      userId: userRow.id,
      tokenHash: sessionPair.tokenHash,
      userAgent: input.userAgent?.slice(0, 255) ?? null,
      ipAddress: input.ipAddress?.slice(0, 64) ?? null,
      expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
    });

    const memberStores = await this.listStoresForUser(userRow.id);

    await this.audit.record({
      actorUserId: userRow.id,
      action: "user.logged_in",
      entityType: "user",
      entityId: userRow.id,
      metadata: { storeCount: memberStores.length },
    });

    return {
      user: this.toUserView(userRow),
      sessionToken: sessionPair.rawToken,
      stores: memberStores,
      nextPath: resolvePostAuthDestination(memberStores),
    };
  }

  public async resolveSession(
    rawSessionToken: string | null | undefined,
  ): Promise<SessionResolution | null> {
    if (!rawSessionToken || !rawSessionToken.trim()) return null;

    const digest = sha256Hex(rawSessionToken.trim());
    const now = nowUtc();

    const rows = await this.db
      .select({
        session: authSessions,
        user: users,
      })
      .from(authSessions)
      .innerJoin(users, eq(authSessions.userId, users.id))
      .where(
        and(
          eq(authSessions.tokenHash, digest),
          isNull(authSessions.revokedAt),
          gt(authSessions.expiresAt, now),
        ),
      )
      .limit(1);

    const match = rows[0];
    if (!match) return null;

    const memberStores = await this.listStoresForUser(match.user.id);
    const ownedFree = await this.db
      .select({ id: stores.id })
      .from(stores)
      .where(
        and(eq(stores.ownerUserId, match.user.id), eq(stores.planTier, "FREE")),
      );

    return {
      user: this.toUserView(match.user),
      stores: memberStores,
      freeStoresOwnedCount: ownedFree.length,
    };
  }

  public async logout(rawSessionToken: string | null | undefined): Promise<void> {
    if (!rawSessionToken || !rawSessionToken.trim()) return;
    const digest = sha256Hex(rawSessionToken.trim());
    await this.db
      .update(authSessions)
      .set({ revokedAt: nowUtc() })
      .where(eq(authSessions.tokenHash, digest));
  }

  public async verifyEmail(rawToken: string): Promise<AuthenticatedUserView> {
    const digest = sha256Hex(rawToken.trim());
    const now = nowUtc();

    const updatedUser = await this.db.transaction(async (tx) => {
      const [tokenRow] = await tx
        .select()
        .from(authActionTokens)
        .where(
          and(
            eq(authActionTokens.tokenHash, digest),
            eq(authActionTokens.purpose, "EMAIL_VERIFICATION"),
            isNull(authActionTokens.consumedAt),
            gt(authActionTokens.expiresAt, now),
          ),
        )
        .limit(1);

      if (!tokenRow) {
        throw new InvalidOrExpiredActionTokenError();
      }

      await tx
        .update(authActionTokens)
        .set({ consumedAt: now })
        .where(eq(authActionTokens.id, tokenRow.id));

      const [userRow] = await tx
        .update(users)
        .set({ emailVerifiedAt: now, updatedAt: now })
        .where(eq(users.id, tokenRow.userId))
        .returning();

      return userRow;
    });

    await this.audit.record({
      actorUserId: updatedUser.id,
      action: "user.email_verified",
      entityType: "user",
      entityId: updatedUser.id,
    });

    return this.toUserView(updatedUser);
  }

  public async issueEmailVerificationToken(userId: string): Promise<string> {
    const pair = generateOpaqueToken(24);
    const now = nowUtc();

    await this.db.insert(authActionTokens).values({
      userId,
      purpose: "EMAIL_VERIFICATION",
      tokenHash: pair.tokenHash,
      expiresAt: new Date(now.getTime() + VERIFY_EMAIL_TTL_MS),
    });

    return pair.rawToken;
  }

  public async requestPasswordReset(rawEmail: string): Promise<{
    accepted: true;
    resetToken: string | null;
  }> {
    const normalizedEmail = rawEmail.trim().toLowerCase();
    const [userRow] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (!userRow) {
      return { accepted: true, resetToken: null };
    }

    const pair = generateOpaqueToken(24);
    const now = nowUtc();

    await this.db.insert(authActionTokens).values({
      userId: userRow.id,
      purpose: "PASSWORD_RESET",
      tokenHash: pair.tokenHash,
      expiresAt: new Date(now.getTime() + RESET_PASSWORD_TTL_MS),
    });

    await this.audit.record({
      actorUserId: userRow.id,
      action: "user.password_reset_requested",
      entityType: "user",
      entityId: userRow.id,
    });

    return { accepted: true, resetToken: pair.rawToken };
  }

  public async resetPassword(params: {
    rawResetToken: string;
    newPassword: string;
  }): Promise<void> {
    const digest = sha256Hex(params.rawResetToken.trim());
    const newHash = await hashPassword(params.newPassword);
    const now = nowUtc();

    const affectedUserId = await this.db.transaction(async (tx) => {
      const [tokenRow] = await tx
        .select()
        .from(authActionTokens)
        .where(
          and(
            eq(authActionTokens.tokenHash, digest),
            eq(authActionTokens.purpose, "PASSWORD_RESET"),
            isNull(authActionTokens.consumedAt),
            gt(authActionTokens.expiresAt, now),
          ),
        )
        .limit(1);

      if (!tokenRow) {
        throw new InvalidOrExpiredActionTokenError();
      }

      await tx
        .update(authActionTokens)
        .set({ consumedAt: now })
        .where(eq(authActionTokens.id, tokenRow.id));

      await tx
        .update(users)
        .set({ passwordHash: newHash, updatedAt: now })
        .where(eq(users.id, tokenRow.userId));

      // Invalidate all prior active sessions upon password change
      await tx
        .update(authSessions)
        .set({ revokedAt: now })
        .where(
          and(
            eq(authSessions.userId, tokenRow.userId),
            isNull(authSessions.revokedAt),
          ),
        );

      return tokenRow.userId;
    });

    await this.audit.record({
      actorUserId: affectedUserId,
      action: "user.password_reset_completed",
      entityType: "user",
      entityId: affectedUserId,
    });
  }

  public async listStoresForUser(
    userId: string,
  ): Promise<AuthenticatedStoreSummary[]> {
    const rows = await this.db
      .select({
        store: stores,
        role: storeMemberships.role,
      })
      .from(storeMemberships)
      .innerJoin(stores, eq(storeMemberships.storeId, stores.id))
      .where(eq(storeMemberships.userId, userId));

    return rows.map(({ store, role }) => ({
      id: store.id,
      slug: store.slug,
      name: store.name,
      status: store.status,
      planTier: store.planTier,
      countryCode: store.countryCode,
      defaultCurrencyCode: store.defaultCurrencyCode,
      role,
    }));
  }

  private toUserView(row: typeof users.$inferSelect): AuthenticatedUserView {
    return {
      id: row.id,
      email: row.email,
      fullName: row.fullName,
      emailVerified: row.emailVerifiedAt !== null,
      platformRole: row.platformRole,
    };
  }
}
