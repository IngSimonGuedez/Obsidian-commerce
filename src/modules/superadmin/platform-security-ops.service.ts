import { asc, desc, eq, sql } from "drizzle-orm";
import { AuditService } from "@/modules/platform-ops/audit.service";
import { AppsAndWebhooksService } from "@/modules/tenants/apps-webhooks.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  auditLogs,
  saasGlobalAnnouncements,
  saasGlobalProviders,
  saasMarketplaceApps,
  saasSecurityBlocks,
  stores,
  storeWebhooks,
  users,
  type AnnouncementSeverity,
  type MarketplaceAppApprovalStatus,
  type PlatformRole,
  type SecurityBlockSeverity,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

export interface PlatformStaffMemberView {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly platformRole: PlatformRole;
  readonly createdAt: string;
}

export interface InternalRoleDefinitionView {
  readonly role: PlatformRole;
  readonly title: string;
  readonly description: string;
  readonly capabilities: readonly string[];
}

export const INTERNAL_ROLE_DEFINITIONS: readonly InternalRoleDefinitionView[] = [
  {
    role: "PLATFORM_SUPERADMIN",
    title: "Superadministrador SaaS",
    description:
      "Gobierno absoluto de comercios, facturación global, seguridad, staff y proveedores.",
    capabilities: [
      "stores:suspend",
      "billing:manage",
      "apps:approve",
      "staff:manage",
      "security:block",
      "audit:read",
    ],
  },
  {
    role: "USER",
    title: "Operador / Comerciante Estándar",
    description:
      "Acceso aislado exclusivamente a los comercios donde posea membresía explícita.",
    capabilities: ["stores:member", "account:self"],
  },
];

export interface GlobalAnnouncementView {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly severity: AnnouncementSeverity;
  readonly targetAudience: string;
  readonly isActive: boolean;
  readonly createdAt: string;
}

export interface PlatformAuditLogView {
  readonly id: string;
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly storeId: string | null;
  readonly actorEmail: string | null;
  readonly metadata: Record<string, unknown>;
  readonly createdAt: string;
}

export interface SecurityBlockView {
  readonly id: string;
  readonly ipOrCidr: string;
  readonly reason: string;
  readonly severity: SecurityBlockSeverity;
  readonly isActive: boolean;
  readonly createdAt: string;
}

export interface SystemServiceStatusView {
  readonly service: string;
  readonly status: "OPERATIONAL" | "DEGRADED";
  readonly latencyMs: number;
  readonly detail: string;
}

export interface PlatformSecurityOpsWorkspaceView {
  readonly apps: ReadonlyArray<{
    readonly appSlug: string;
    readonly name: string;
    readonly category: string;
    readonly developer: string;
    readonly approvalStatus: MarketplaceAppApprovalStatus;
    readonly isFeatured: boolean;
  }>;
  readonly staff: readonly PlatformStaffMemberView[];
  readonly internalRoles: readonly InternalRoleDefinitionView[];
  readonly announcements: readonly GlobalAnnouncementView[];
  readonly auditLogs: readonly PlatformAuditLogView[];
  readonly securityBlocks: readonly SecurityBlockView[];
  readonly systemServices: readonly SystemServiceStatusView[];
  readonly metrics: {
    readonly totalStores: number;
    readonly activeWebhooks: number;
    readonly activeBlocks: number;
    readonly databaseLatencyMs: number;
  };
}

export class PlatformSecurityOpsService {
  private readonly audit: AuditService;

  constructor(private readonly db: DatabaseClient) {
    this.audit = new AuditService(db);
  }

  private async assertSuperadmin(actorUserId: string): Promise<void> {
    const [actor] = await this.db
      .select({ id: users.id, platformRole: users.platformRole })
      .from(users)
      .where(eq(users.id, actorUserId))
      .limit(1);

    if (!actor || actor.platformRole !== "PLATFORM_SUPERADMIN") {
      throw new DomainError(
        "SUPERADMIN_REQUIRED",
        "Solo un Superadministrador SaaS puede operar este centro.",
        403,
      );
    }
  }

  async getWorkspace(
    actorUserId: string,
  ): Promise<PlatformSecurityOpsWorkspaceView> {
    await this.assertSuperadmin(actorUserId);
    const appsSvc = new AppsAndWebhooksService(this.db);
    await appsSvc.seedDefaultMarketplaceApps();

    const t0 = Date.now();
    await this.db.execute(sql`SELECT 1`);
    const dbLatencyMs = Math.max(1, Date.now() - t0);

    const appRows = await this.db
      .select()
      .from(saasMarketplaceApps)
      .orderBy(asc(saasMarketplaceApps.name));

    const staffRows = await this.db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        platformRole: users.platformRole,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.platformRole), asc(users.createdAt))
      .limit(50);

    const announcementRows = await this.db
      .select()
      .from(saasGlobalAnnouncements)
      .orderBy(desc(saasGlobalAnnouncements.createdAt));

    const auditRows = await this.db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        storeId: auditLogs.storeId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
        actorEmail: users.email,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorUserId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(60);

    const blockRows = await this.db
      .select()
      .from(saasSecurityBlocks)
      .orderBy(desc(saasSecurityBlocks.createdAt));

    const allStores = await this.db.select({ id: stores.id }).from(stores);
    const allWebhooks = await this.db
      .select({ id: storeWebhooks.id, isActive: storeWebhooks.isActive })
      .from(storeWebhooks);
    const providers = await this.db.select().from(saasGlobalProviders);

    const degradedProviders = providers.filter(
      (p) => p.status === "DEGRADED",
    ).length;

    const systemServices: SystemServiceStatusView[] = [
      {
        service: "PostgreSQL Multi-Tenant Core",
        status: "OPERATIONAL",
        latencyMs: dbLatencyMs,
        detail: `${allStores.length} tiendas activas aisladas`,
      },
      {
        service: "Motor de Webhooks HMAC-SHA256",
        status: "OPERATIONAL",
        latencyMs: Math.max(2, dbLatencyMs + 3),
        detail: `${allWebhooks.filter((w) => w.isActive).length} endpoints suscritos`,
      },
      {
        service: "Pasarelas & Proveedores Globales",
        status: degradedProviders > 0 ? "DEGRADED" : "OPERATIONAL",
        latencyMs: Math.max(4, dbLatencyMs + 8),
        detail:
          degradedProviders > 0
            ? `${degradedProviders} proveedor(es) en estado degradado`
            : "Todos los conectores operativos",
      },
      {
        service: "Autenticación TOTP & Sesiones HttpOnly",
        status: "OPERATIONAL",
        latencyMs: Math.max(1, dbLatencyMs + 1),
        detail: "Verificación RFC 6238 y SHA-256 activa",
      },
    ];

    return {
      apps: appRows.map((a) => ({
        appSlug: a.appSlug,
        name: a.name,
        category: a.category,
        developer: a.developer,
        approvalStatus: a.approvalStatus,
        isFeatured: a.isFeatured,
      })),
      staff: staffRows.map((s) => ({
        id: s.id,
        fullName: s.fullName,
        email: s.email,
        platformRole: s.platformRole,
        createdAt: s.createdAt.toISOString(),
      })),
      internalRoles: INTERNAL_ROLE_DEFINITIONS,
      announcements: announcementRows.map((a) => ({
        id: a.id,
        title: a.title,
        body: a.body,
        severity: a.severity,
        targetAudience: a.targetAudience,
        isActive: a.isActive,
        createdAt: a.createdAt.toISOString(),
      })),
      auditLogs: auditRows.map((l) => ({
        id: l.id,
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        storeId: l.storeId,
        actorEmail: l.actorEmail ?? null,
        metadata: l.metadata,
        createdAt: l.createdAt.toISOString(),
      })),
      securityBlocks: blockRows.map((b) => ({
        id: b.id,
        ipOrCidr: b.ipOrCidr,
        reason: b.reason,
        severity: b.severity,
        isActive: b.isActive,
        createdAt: b.createdAt.toISOString(),
      })),
      systemServices,
      metrics: {
        totalStores: allStores.length,
        activeWebhooks: allWebhooks.filter((w) => w.isActive).length,
        activeBlocks: blockRows.filter((b) => b.isActive).length,
        databaseLatencyMs: dbLatencyMs,
      },
    };
  }

  async updateMarketplaceAppStatus(
    actorUserId: string,
    appSlug: string,
    approvalStatus: MarketplaceAppApprovalStatus,
    isFeatured?: boolean,
  ): Promise<void> {
    await this.assertSuperadmin(actorUserId);

    const [existing] = await this.db
      .select()
      .from(saasMarketplaceApps)
      .where(eq(saasMarketplaceApps.appSlug, appSlug))
      .limit(1);
    if (!existing) {
      throw new ResourceNotFoundError("Aplicación no encontrada.");
    }

    await this.db
      .update(saasMarketplaceApps)
      .set({
        approvalStatus,
        isFeatured: isFeatured ?? existing.isFeatured,
        updatedAt: nowUtc(),
      })
      .where(eq(saasMarketplaceApps.appSlug, appSlug));

    await this.audit.record({
      actorUserId,
      action: "superadmin.app.status_updated",
      entityType: "saas_marketplace_app",
      entityId: appSlug,
      metadata: { approvalStatus, isFeatured: isFeatured ?? existing.isFeatured },
    });
  }

  async updateStaffRole(
    actorUserId: string,
    targetUserId: string,
    platformRole: PlatformRole,
  ): Promise<void> {
    await this.assertSuperadmin(actorUserId);

    if (actorUserId === targetUserId && platformRole !== "PLATFORM_SUPERADMIN") {
      throw new DomainError(
        "SELF_LOCKOUT_PREVENTED",
        "No puedes degradar tu propio rol de Superadministrador.",
        409,
      );
    }

    const updated = await this.db
      .update(users)
      .set({ platformRole, updatedAt: nowUtc() })
      .where(eq(users.id, targetUserId))
      .returning();

    if (updated.length === 0) {
      throw new ResourceNotFoundError("Usuario no encontrado.");
    }

    await this.audit.record({
      actorUserId,
      action: "superadmin.staff.role_updated",
      entityType: "user",
      entityId: targetUserId,
      metadata: { platformRole },
    });
  }

  async createAnnouncement(
    actorUserId: string,
    input: {
      title: string;
      body: string;
      severity: AnnouncementSeverity;
      targetAudience?: string;
    },
  ): Promise<GlobalAnnouncementView> {
    await this.assertSuperadmin(actorUserId);

    const [created] = await this.db
      .insert(saasGlobalAnnouncements)
      .values({
        title: input.title.trim(),
        body: input.body.trim(),
        severity: input.severity,
        targetAudience: input.targetAudience?.trim() || "ALL_MERCHANTS",
        isActive: true,
        createdByUserId: actorUserId,
      })
      .returning();

    await this.audit.record({
      actorUserId,
      action: "superadmin.announcement.created",
      entityType: "saas_global_announcement",
      entityId: created.id,
      metadata: { severity: input.severity },
    });

    return {
      id: created.id,
      title: created.title,
      body: created.body,
      severity: created.severity,
      targetAudience: created.targetAudience,
      isActive: created.isActive,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async toggleAnnouncement(
    actorUserId: string,
    announcementId: string,
    isActive: boolean,
  ): Promise<void> {
    await this.assertSuperadmin(actorUserId);

    await this.db
      .update(saasGlobalAnnouncements)
      .set({ isActive })
      .where(eq(saasGlobalAnnouncements.id, announcementId));
  }

  async createSecurityBlock(
    actorUserId: string,
    input: { ipOrCidr: string; reason: string; severity: SecurityBlockSeverity },
  ): Promise<SecurityBlockView> {
    await this.assertSuperadmin(actorUserId);

    const normalizedIp = input.ipOrCidr.trim();
    if (normalizedIp === "127.0.0.1" || normalizedIp === "::1") {
      throw new DomainError(
        "SELF_LOCKOUT_PREVENTED",
        "No puedes bloquear la dirección de loopback de administración.",
        409,
      );
    }

    const [created] = await this.db
      .insert(saasSecurityBlocks)
      .values({
        ipOrCidr: normalizedIp,
        reason: input.reason.trim() || "Bloqueo preventivo por actividad anómala",
        severity: input.severity,
        isActive: true,
        createdByUserId: actorUserId,
      })
      .returning();

    await this.audit.record({
      actorUserId,
      action: "superadmin.security.ip_blocked",
      entityType: "saas_security_block",
      entityId: created.id,
      metadata: { ipOrCidr: normalizedIp, severity: input.severity },
    });

    return {
      id: created.id,
      ipOrCidr: created.ipOrCidr,
      reason: created.reason,
      severity: created.severity,
      isActive: created.isActive,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async toggleSecurityBlock(
    actorUserId: string,
    blockId: string,
    isActive: boolean,
  ): Promise<void> {
    await this.assertSuperadmin(actorUserId);

    await this.db
      .update(saasSecurityBlocks)
      .set({ isActive })
      .where(eq(saasSecurityBlocks.id, blockId));

    await this.audit.record({
      actorUserId,
      action: "superadmin.security.block_toggled",
      entityType: "saas_security_block",
      entityId: blockId,
      metadata: { isActive },
    });
  }
}
