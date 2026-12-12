import { and, desc, eq, gt, isNull, ne } from "drizzle-orm";
import {
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "@/modules/identity/password";
import { AuditService } from "@/modules/platform-ops/audit.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  authSessions,
  users,
  type SupportedPanelLocale,
} from "@/shared/db/schema";
import {
  DomainError,
  InvalidCredentialsError,
  ResourceNotFoundError,
  UnauthorizedSessionError,
} from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

export const SUPPORTED_PANEL_LOCALES: readonly {
  readonly code: SupportedPanelLocale;
  readonly label: string;
}[] = [
  { code: "es-419", label: "Español (Latinoamérica)" },
  { code: "es-ES", label: "Español (España)" },
  { code: "pt-BR", label: "Português (Brasil)" },
  { code: "en-US", label: "English (International)" },
] as const;

export interface AccountProfileView {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly phone: string;
  readonly preferredLocale: SupportedPanelLocale;
  readonly emailVerified: boolean;
  readonly createdAt: Date;
}

export interface ActiveSessionView {
  readonly id: string;
  readonly deviceLabel: string;
  readonly userAgent: string | null;
  readonly ipAddress: string | null;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  readonly isCurrent: boolean;
}

function summarizeUserAgent(ua: string | null): string {
  if (!ua || !ua.trim()) return "Sesión web autenticada";
  const lower = ua.toLowerCase();
  const browser = lower.includes("edg/")
    ? "Edge"
    : lower.includes("firefox")
      ? "Firefox"
      : lower.includes("chrome")
        ? "Chrome"
        : lower.includes("safari")
          ? "Safari"
          : "Navegador";
  const os = lower.includes("linux")
    ? "Linux"
    : lower.includes("mac os")
      ? "macOS"
      : lower.includes("windows")
        ? "Windows"
        : lower.includes("iphone") || lower.includes("ios")
          ? "iOS"
          : lower.includes("android")
            ? "Android"
            : "Dispositivo";
  return `${browser} en ${os}`;
}

/**
 * Merchant User Account Profile & Active Session Security Service (`#091`, `#092`).
 */
export class AccountSecurityService {
  private readonly db: DatabaseClient;
  private readonly audit: AuditService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.audit = new AuditService(db);
  }

  /**
   * Returns the personal identity and localization profile for `actorUserId` (`#091`).
   */
  public async getProfile(actorUserId: string): Promise<AccountProfileView> {
    const [userRow] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, actorUserId))
      .limit(1);

    if (!userRow) {
      throw new UnauthorizedSessionError();
    }

    return this.toProfileView(userRow);
  }

  /**
   * Updates display name, contact phone, and preferred panel locale (`#091`).
   */
  public async updateProfile(
    actorUserId: string,
    input: {
      fullName: string;
      phone?: string | null;
      preferredLocale: SupportedPanelLocale;
    },
  ): Promise<AccountProfileView> {
    const trimmedName = input.fullName.trim();
    if (trimmedName.length < 2) {
      throw new DomainError(
        "INVALID_FULL_NAME",
        "Tu nombre completo debe tener al menos 2 caracteres.",
        400,
      );
    }

    const validLocale = SUPPORTED_PANEL_LOCALES.some(
      (item) => item.code === input.preferredLocale,
    );
    if (!validLocale) {
      throw new DomainError(
        "UNSUPPORTED_LOCALE",
        "Selecciona un idioma de panel válido.",
        400,
      );
    }

    const [updated] = await this.db
      .update(users)
      .set({
        fullName: trimmedName,
        phone: input.phone?.trim() || null,
        preferredLocale: input.preferredLocale,
        updatedAt: nowUtc(),
      })
      .where(eq(users.id, actorUserId))
      .returning();

    if (!updated) {
      throw new UnauthorizedSessionError();
    }

    await this.audit.record({
      actorUserId,
      action: "user.profile_updated",
      entityType: "user",
      entityId: actorUserId,
      metadata: {
        preferredLocale: updated.preferredLocale,
        hasPhone: Boolean(updated.phone),
      },
    });

    return this.toProfileView(updated);
  }

  /**
   * Verifies `currentPassword` via `scrypt`, updates `passwordHash`, and invalidates
   * all remote active sessions while keeping the caller's current session active (`#092`).
   */
  public async changePassword(params: {
    actorUserId: string;
    currentPassword: string;
    newPassword: string;
    currentSessionToken?: string | null;
  }): Promise<{ revokedRemoteSessions: number }> {
    if (params.newPassword.length < 8) {
      throw new DomainError(
        "WEAK_PASSWORD",
        "La nueva contraseña debe tener al menos 8 caracteres.",
        400,
      );
    }

    const [userRow] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, params.actorUserId))
      .limit(1);

    if (!userRow) {
      throw new UnauthorizedSessionError();
    }

    const matchesCurrent = await verifyPassword(
      params.currentPassword,
      userRow.passwordHash,
    );
    if (!matchesCurrent) {
      throw new InvalidCredentialsError();
    }

    const nextHash = await hashPassword(params.newPassword);
    const now = nowUtc();
    const currentDigest = params.currentSessionToken?.trim()
      ? sha256Hex(params.currentSessionToken.trim())
      : null;

    const revokedCount = await this.db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({ passwordHash: nextHash, updatedAt: now })
        .where(eq(users.id, userRow.id));

      const conditions = [
        eq(authSessions.userId, userRow.id),
        isNull(authSessions.revokedAt),
      ];
      if (currentDigest) {
        conditions.push(ne(authSessions.tokenHash, currentDigest));
      }

      const revokedRows = await tx
        .update(authSessions)
        .set({ revokedAt: now })
        .where(and(...conditions))
        .returning({ id: authSessions.id });

      return revokedRows.length;
    });

    await this.audit.record({
      actorUserId: userRow.id,
      action: "user.password_changed",
      entityType: "user",
      entityId: userRow.id,
      metadata: { revokedRemoteSessions: revokedCount },
    });

    return { revokedRemoteSessions: revokedCount };
  }

  /**
   * Lists all active (non-revoked, non-expired) sessions for `actorUserId` without exposing hashes (`#092`).
   */
  public async listActiveSessions(params: {
    actorUserId: string;
    currentSessionToken?: string | null;
  }): Promise<ActiveSessionView[]> {
    const now = nowUtc();
    const currentDigest = params.currentSessionToken?.trim()
      ? sha256Hex(params.currentSessionToken.trim())
      : null;

    const rows = await this.db
      .select()
      .from(authSessions)
      .where(
        and(
          eq(authSessions.userId, params.actorUserId),
          isNull(authSessions.revokedAt),
          gt(authSessions.expiresAt, now),
        ),
      )
      .orderBy(desc(authSessions.createdAt));

    return rows.map((row) => ({
      id: row.id,
      deviceLabel: summarizeUserAgent(row.userAgent),
      userAgent: row.userAgent,
      ipAddress: row.ipAddress,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      isCurrent: currentDigest !== null && row.tokenHash === currentDigest,
    }));
  }

  /**
   * Revokes a specific remote session owned by `actorUserId`, guarding against self-lockout.
   */
  public async revokeSession(params: {
    actorUserId: string;
    sessionId: string;
    currentSessionToken?: string | null;
  }): Promise<void> {
    const currentDigest = params.currentSessionToken?.trim()
      ? sha256Hex(params.currentSessionToken.trim())
      : null;

    const [target] = await this.db
      .select()
      .from(authSessions)
      .where(
        and(
          eq(authSessions.id, params.sessionId),
          eq(authSessions.userId, params.actorUserId),
        ),
      )
      .limit(1);

    if (!target) {
      throw new ResourceNotFoundError("La sesión indicada");
    }

    if (currentDigest && target.tokenHash === currentDigest) {
      throw new DomainError(
        "CANNOT_REVOKE_CURRENT_SESSION",
        "Para cerrar tu sesión actual utiliza el botón de salida del panel.",
        400,
      );
    }

    await this.db
      .update(authSessions)
      .set({ revokedAt: nowUtc() })
      .where(eq(authSessions.id, target.id));

    await this.audit.record({
      actorUserId: params.actorUserId,
      action: "user.session_revoked",
      entityType: "auth_session",
      entityId: target.id,
    });
  }

  /**
   * Immediately revokes all active remote sessions except the active session (`CB-02`).
   */
  public async revokeAllOtherSessions(params: {
    actorUserId: string;
    currentSessionToken: string | null | undefined;
  }): Promise<{ revokedCount: number }> {
    if (!params.currentSessionToken || !params.currentSessionToken.trim()) {
      throw new UnauthorizedSessionError();
    }

    const currentDigest = sha256Hex(params.currentSessionToken.trim());
    const revokedRows = await this.db
      .update(authSessions)
      .set({ revokedAt: nowUtc() })
      .where(
        and(
          eq(authSessions.userId, params.actorUserId),
          isNull(authSessions.revokedAt),
          ne(authSessions.tokenHash, currentDigest),
        ),
      )
      .returning({ id: authSessions.id });

    await this.audit.record({
      actorUserId: params.actorUserId,
      action: "user.remote_sessions_revoked",
      entityType: "user",
      entityId: params.actorUserId,
      metadata: { revokedCount: revokedRows.length },
    });

    return { revokedCount: revokedRows.length };
  }

  private toProfileView(row: typeof users.$inferSelect): AccountProfileView {
    return {
      id: row.id,
      email: row.email,
      fullName: row.fullName,
      phone: row.phone ?? "",
      preferredLocale: row.preferredLocale,
      emailVerified: row.emailVerifiedAt !== null,
      createdAt: row.createdAt,
    };
  }
}
