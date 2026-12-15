import { and, asc, desc, eq } from "drizzle-orm";
import { generateOpaqueToken, sha256Hex } from "@/modules/identity/password";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  auditLogs,
  storeMemberships,
  storeRolePermissions,
  storeTeamInvitations,
  users,
  type StoreMemberRole,
  type TeamInvitationStatus,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

export const RBAC_PERMISSION_MODULES = [
  "catalog",
  "orders",
  "customers",
  "marketing",
  "analytics",
  "apps",
  "team",
  "settings",
] as const;

export type RbacPermissionModule = (typeof RBAC_PERMISSION_MODULES)[number];

export const DEFAULT_ROLE_MATRIX: Record<
  StoreMemberRole,
  Record<RbacPermissionModule, boolean>
> = {
  OWNER: {
    catalog: true,
    orders: true,
    customers: true,
    marketing: true,
    analytics: true,
    apps: true,
    team: true,
    settings: true,
  },
  ADMIN: {
    catalog: true,
    orders: true,
    customers: true,
    marketing: true,
    analytics: true,
    apps: true,
    team: true,
    settings: true,
  },
  STAFF: {
    catalog: true,
    orders: true,
    customers: true,
    marketing: true,
    analytics: false,
    apps: false,
    team: false,
    settings: false,
  },
};

export interface TeamMemberView {
  readonly userId: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: StoreMemberRole;
  readonly joinedAt: string;
}

export interface TeamInvitationView {
  readonly id: string;
  readonly email: string;
  readonly role: StoreMemberRole;
  readonly status: TeamInvitationStatus;
  readonly expiresAt: string;
  readonly acceptedAt: string | null;
  readonly createdAt: string;
}

export interface StoreActivityLogView {
  readonly id: string;
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly actorName: string | null;
  readonly metadata: Record<string, unknown>;
  readonly createdAt: string;
}

export interface TeamRbacWorkspaceView {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
  };
  readonly actorRole: StoreMemberRole;
  readonly members: readonly TeamMemberView[];
  readonly invitations: readonly TeamInvitationView[];
  readonly roleMatrix: Record<
    StoreMemberRole,
    Record<RbacPermissionModule, boolean>
  >;
  readonly activityLogs: readonly StoreActivityLogView[];
}

export class TeamRbacService {
  private readonly audit: AuditService;

  constructor(private readonly db: DatabaseClient) {
    this.audit = new AuditService(db);
  }

  async getWorkspace(
    userId: string,
    storeSlug: string,
  ): Promise<TeamRbacWorkspaceView> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: userId,
      storeSlug,
    });

    const memberRows = await this.db
      .select({
        userId: users.id,
        fullName: users.fullName,
        email: users.email,
        role: storeMemberships.role,
        joinedAt: storeMemberships.createdAt,
      })
      .from(storeMemberships)
      .innerJoin(users, eq(storeMemberships.userId, users.id))
      .where(eq(storeMemberships.storeId, auth.store.id))
      .orderBy(asc(storeMemberships.createdAt));

    const invitationRows = await this.db
      .select()
      .from(storeTeamInvitations)
      .where(eq(storeTeamInvitations.storeId, auth.store.id))
      .orderBy(desc(storeTeamInvitations.createdAt));

    const permissionRows = await this.db
      .select()
      .from(storeRolePermissions)
      .where(eq(storeRolePermissions.storeId, auth.store.id));

    const roleMatrix: Record<
      StoreMemberRole,
      Record<RbacPermissionModule, boolean>
    > = {
      OWNER: { ...DEFAULT_ROLE_MATRIX.OWNER },
      ADMIN: { ...DEFAULT_ROLE_MATRIX.ADMIN },
      STAFF: { ...DEFAULT_ROLE_MATRIX.STAFF },
    };

    for (const row of permissionRows) {
      const base = { ...roleMatrix[row.role] };
      for (const mod of RBAC_PERMISSION_MODULES) {
        if (typeof row.permissionsJson[mod] === "boolean") {
          base[mod] = row.permissionsJson[mod];
        }
      }
      roleMatrix[row.role] = base;
    }

    const logRows = await this.db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
        actorName: users.fullName,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorUserId, users.id))
      .where(eq(auditLogs.storeId, auth.store.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(50);

    return {
      store: {
        id: auth.store.id,
        slug: auth.store.slug,
        name: auth.store.name,
      },
      actorRole: auth.role,
      members: memberRows.map((m) => ({
        userId: m.userId,
        fullName: m.fullName,
        email: m.email,
        role: m.role,
        joinedAt: m.joinedAt.toISOString(),
      })),
      invitations: invitationRows.map((inv) => ({
        id: inv.id,
        email: inv.email,
        role: inv.role,
        status: inv.status,
        expiresAt: inv.expiresAt.toISOString(),
        acceptedAt: inv.acceptedAt ? inv.acceptedAt.toISOString() : null,
        createdAt: inv.createdAt.toISOString(),
      })),
      roleMatrix,
      activityLogs: logRows.map((l) => ({
        id: l.id,
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        actorName: l.actorName ?? null,
        metadata: l.metadata,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  }

  async inviteMember(
    actorUserId: string,
    storeSlug: string,
    input: { email: string; role: StoreMemberRole },
  ): Promise<{ invitation: TeamInvitationView; inviteToken: string }> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const normalizedEmail = input.email.trim().toLowerCase();
    if (!normalizedEmail.includes("@")) {
      throw new DomainError(
        "INVALID_INVITE_EMAIL",
        "El correo del colaborador es inválido.",
        400,
      );
    }

    const { rawToken, tokenHash } = generateOpaqueToken(24);
    const expiresAt = new Date(nowUtc().getTime() + 7 * 86_400_000);

    const [created] = await this.db
      .insert(storeTeamInvitations)
      .values({
        storeId: auth.store.id,
        email: normalizedEmail,
        role: input.role,
        tokenHash,
        status: "PENDING",
        invitedByUserId: actorUserId,
        expiresAt,
      })
      .returning();

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "team.invitation.created",
      entityType: "store_team_invitation",
      entityId: created.id,
      metadata: { email: normalizedEmail, role: input.role },
    });

    return {
      invitation: {
        id: created.id,
        email: created.email,
        role: created.role,
        status: created.status,
        expiresAt: created.expiresAt.toISOString(),
        acceptedAt: null,
        createdAt: created.createdAt.toISOString(),
      },
      inviteToken: rawToken,
    };
  }

  async revokeInvitation(
    actorUserId: string,
    storeSlug: string,
    invitationId: string,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const [existing] = await this.db
      .select()
      .from(storeTeamInvitations)
      .where(
        and(
          eq(storeTeamInvitations.id, invitationId),
          eq(storeTeamInvitations.storeId, auth.store.id),
        ),
      )
      .limit(1);
    if (!existing) {
      throw new ResourceNotFoundError("Invitación no encontrada en la tienda.");
    }

    await this.db
      .update(storeTeamInvitations)
      .set({ status: "REVOKED" })
      .where(eq(storeTeamInvitations.id, existing.id));

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "team.invitation.revoked",
      entityType: "store_team_invitation",
      entityId: existing.id,
    });
  }

  async acceptInvitation(
    acceptingUserId: string,
    rawToken: string,
  ): Promise<{ storeId: string; role: StoreMemberRole }> {
    const tokenHash = sha256Hex(rawToken.trim());
    const [invitation] = await this.db
      .select()
      .from(storeTeamInvitations)
      .where(eq(storeTeamInvitations.tokenHash, tokenHash))
      .limit(1);

    if (
      !invitation ||
      invitation.status !== "PENDING" ||
      invitation.expiresAt.getTime() < Date.now()
    ) {
      throw new DomainError(
        "INVITATION_INVALID_OR_EXPIRED",
        "La invitación es inválida, fue revocada o ha expirado.",
        410,
      );
    }

    await this.db
      .insert(storeMemberships)
      .values({
        storeId: invitation.storeId,
        userId: acceptingUserId,
        role: invitation.role,
      })
      .onConflictDoUpdate({
        target: [storeMemberships.storeId, storeMemberships.userId],
        set: { role: invitation.role },
      });

    await this.db
      .update(storeTeamInvitations)
      .set({
        status: "ACCEPTED",
        acceptedAt: nowUtc(),
      })
      .where(eq(storeTeamInvitations.id, invitation.id));

    await this.audit.record({
      storeId: invitation.storeId,
      actorUserId: acceptingUserId,
      action: "team.invitation.accepted",
      entityType: "store_team_invitation",
      entityId: invitation.id,
      metadata: { role: invitation.role },
    });

    return {
      storeId: invitation.storeId,
      role: invitation.role,
    };
  }

  private async assertNotLastOwner(
    storeId: string,
    targetUserId: string,
  ): Promise<void> {
    const owners = await this.db
      .select({ userId: storeMemberships.userId })
      .from(storeMemberships)
      .where(
        and(
          eq(storeMemberships.storeId, storeId),
          eq(storeMemberships.role, "OWNER"),
        ),
      );

    if (owners.length <= 1 && owners.some((o) => o.userId === targetUserId)) {
      throw new DomainError(
        "LAST_OWNER_PROTECTED",
        "No puedes degradar ni expulsar al último titular (OWNER) de la tienda.",
        409,
      );
    }
  }

  async updateMemberRole(
    actorUserId: string,
    storeSlug: string,
    targetUserId: string,
    nextRole: StoreMemberRole,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    if (nextRole !== "OWNER") {
      await this.assertNotLastOwner(auth.store.id, targetUserId);
    }

    const updated = await this.db
      .update(storeMemberships)
      .set({ role: nextRole })
      .where(
        and(
          eq(storeMemberships.storeId, auth.store.id),
          eq(storeMemberships.userId, targetUserId),
        ),
      )
      .returning();

    if (updated.length === 0) {
      throw new ResourceNotFoundError("Miembro no encontrado en la tienda.");
    }

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "team.member.role_updated",
      entityType: "store_membership",
      entityId: targetUserId,
      metadata: { nextRole },
    });
  }

  async removeMember(
    actorUserId: string,
    storeSlug: string,
    targetUserId: string,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    await this.assertNotLastOwner(auth.store.id, targetUserId);

    await this.db
      .delete(storeMemberships)
      .where(
        and(
          eq(storeMemberships.storeId, auth.store.id),
          eq(storeMemberships.userId, targetUserId),
        ),
      );

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "team.member.removed",
      entityType: "store_membership",
      entityId: targetUserId,
    });
  }

  async updateRolePermissions(
    actorUserId: string,
    storeSlug: string,
    role: StoreMemberRole,
    permissions: Record<string, boolean>,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const sanitized: Record<string, boolean> = {};
    for (const mod of RBAC_PERMISSION_MODULES) {
      sanitized[mod] =
        role === "OWNER" ? true : Boolean(permissions[mod]);
    }

    await this.db
      .insert(storeRolePermissions)
      .values({
        storeId: auth.store.id,
        role,
        permissionsJson: sanitized,
        updatedAt: nowUtc(),
      })
      .onConflictDoUpdate({
        target: [storeRolePermissions.storeId, storeRolePermissions.role],
        set: {
          permissionsJson: sanitized,
          updatedAt: nowUtc(),
        },
      });

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "team.role_permissions.updated",
      entityType: "store_role_permissions",
      entityId: role,
      metadata: sanitized,
    });
  }
}
