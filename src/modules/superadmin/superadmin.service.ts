import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import {
  SAAS_PLANS_CATALOG,
  formatUsdMinor,
} from "@/modules/billing/plan-entitlements";
import type { DatabaseClient } from "@/shared/db/client";
import {
  auditLogs,
  authSessions,
  catalogProducts,
  commercialLeads,
  merchantNotifications,
  platformGlobalSettings,
  saasBillingInvoices,
  saasPlatformPlans,
  saasSubscriptions,
  storeOrders,
  stores,
  supportTicketMessages,
  supportTickets,
  users,
  type PlatformRole,
  type SaasBillingInterval,
  type SaasBillingProvider,
  type SaasInvoiceStatus,
  type SaasPlanTier,
  type SaasSubscriptionStatus,
  type StoreStatus,
  type SupportTicketCategory,
  type SupportTicketPriority,
  type SupportTicketStatus,
} from "@/shared/db/schema";
import { DomainError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";

export interface SuperadminGlobalDashboardPayload {
  readonly kpis: {
    readonly mrrUsdMinor: number;
    readonly mrrUsdFormatted: string;
    readonly arrUsdMinor: number;
    readonly arrUsdFormatted: string;
    readonly totalStoresCount: number;
    readonly activeStoresCount: number;
    readonly suspendedStoresCount: number;
    readonly draftStoresCount: number;
    readonly totalUsersCount: number;
    readonly openTicketsCount: number;
    readonly urgentTicketsCount: number;
    readonly paidOrdersGlobalCount: number;
    readonly commercialLeadsCount: number;
    readonly collectedBillingUsdMinor: number;
    readonly collectedBillingUsdFormatted: string;
  };
  readonly planDistribution: ReadonlyArray<{
    readonly tier: SaasPlanTier;
    readonly storesCount: number;
    readonly percentage: number;
  }>;
  readonly recentStores: ReadonlyArray<{
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly status: StoreStatus;
    readonly planTier: SaasPlanTier;
    readonly countryCode: string;
    readonly currencyCode: string;
    readonly ownerEmail: string;
    readonly createdAt: string;
  }>;
  readonly recentAuditLogs: ReadonlyArray<{
    readonly id: string;
    readonly action: string;
    readonly entityType: string;
    readonly entityId: string;
    readonly storeId: string | null;
    readonly createdAt: string;
  }>;
}

export interface SuperadminUserDirectoryItem {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly platformRole: PlatformRole;
  readonly emailVerified: boolean;
  readonly ownedStoresCount: number;
  readonly activeSessionsCount: number;
  readonly createdAt: string;
}

export interface SuperadminStoreListItem {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly status: StoreStatus;
  readonly planTier: SaasPlanTier;
  readonly countryCode: string;
  readonly currencyCode: string;
  readonly paidOrdersCount: number;
  readonly productsCount: number;
  readonly ownerId: string;
  readonly ownerFullName: string;
  readonly ownerEmail: string;
  readonly suspensionReason: string | null;
  readonly suspendedAt: string | null;
  readonly createdAt: string;
}

export interface SuperadminStoreGovernanceDetail {
  readonly store: SuperadminStoreListItem;
  readonly financials: {
    readonly grossPaidVolumeMinor: number;
    readonly grossPaidVolumeFormatted: string;
    readonly totalOrdersCount: number;
  };
  readonly subscription: {
    readonly planTier: SaasPlanTier;
    readonly billingInterval: SaasBillingInterval;
    readonly status: SaasSubscriptionStatus;
    readonly priceUsdFormatted: string;
    readonly billingProvider: SaasBillingProvider;
    readonly currentPeriodEnd: string | null;
    readonly cancelAtPeriodEnd: boolean;
  };
  readonly recentTickets: ReadonlyArray<{
    readonly id: string;
    readonly ticketNumber: string;
    readonly subject: string;
    readonly status: SupportTicketStatus;
    readonly priority: SupportTicketPriority;
    readonly createdAt: string;
  }>;
  readonly recentAudit: ReadonlyArray<{
    readonly id: string;
    readonly action: string;
    readonly entityType: string;
    readonly metadata: Record<string, unknown>;
    readonly createdAt: string;
  }>;
}

export interface SuperadminSubscriptionRow {
  readonly id: string;
  readonly storeId: string;
  readonly storeSlug: string;
  readonly storeName: string;
  readonly storeStatus: StoreStatus;
  readonly ownerEmail: string;
  readonly planTier: SaasPlanTier;
  readonly billingInterval: SaasBillingInterval;
  readonly status: SaasSubscriptionStatus;
  readonly billingProvider: SaasBillingProvider;
  readonly priceUsdMinor: number;
  readonly priceUsdFormatted: string;
  readonly currentPeriodEnd: string;
  readonly gracePeriodEndsAt: string | null;
  readonly cancelAtPeriodEnd: boolean;
}

export interface SuperadminGlobalInvoiceRow {
  readonly id: string;
  readonly invoiceNumber: string;
  readonly storeId: string;
  readonly storeSlug: string;
  readonly storeName: string;
  readonly planTier: SaasPlanTier;
  readonly billingInterval: SaasBillingInterval;
  readonly amountMinor: number;
  readonly amountFormatted: string;
  readonly status: SaasInvoiceStatus;
  readonly billingProvider: SaasBillingProvider;
  readonly paymentMethodLabel: string;
  readonly description: string;
  readonly createdAt: string;
}

export interface SuperadminPlatformPlanRow {
  readonly tier: SaasPlanTier;
  readonly code: string;
  readonly name: string;
  readonly tagline: string;
  readonly monthlyUsdMinor: number;
  readonly monthlyUsdFormatted: string;
  readonly yearlyMonthlyEquivalentUsdMinor: number;
  readonly yearlyMonthlyEquivalentFormatted: string;
  readonly yearlyTotalUsdMinor: number;
  readonly yearlyTotalFormatted: string;
  readonly trialDays: number;
  readonly maxProducts: number | null;
  readonly maxTeamMembers: number;
  readonly maxStoresOwned: number;
  readonly customDomainAllowed: boolean;
  readonly isPubliclyListed: boolean;
  readonly activeSubscribersCount: number;
  readonly updatedAt: string;
}

export interface SuperadminSupportTicketItem {
  readonly id: string;
  readonly ticketNumber: string;
  readonly storeId: string;
  readonly storeSlug: string;
  readonly storeName: string;
  readonly storePlanTier: SaasPlanTier;
  readonly authorFullName: string;
  readonly authorEmail: string;
  readonly category: SupportTicketCategory;
  readonly priority: SupportTicketPriority;
  readonly status: SupportTicketStatus;
  readonly subject: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly messages: ReadonlyArray<{
    readonly id: string;
    readonly authorRole: "MERCHANT" | "PLATFORM_SUPPORT";
    readonly body: string;
    readonly createdAt: string;
  }>;
}

export interface PlatformGlobalSettingsPayload {
  readonly platformName: string;
  readonly supportEmail: string;
  readonly salesEmail: string;
  readonly maintenanceMode: boolean;
  readonly allowNewRegistrations: boolean;
  readonly defaultTrialDays: number;
  readonly pastDueGraceDays: number;
  readonly maxFreeStoresPerOwner: number;
  readonly platformAnnouncement: string | null;
  readonly updatedAt: string;
}

/**
 * Global SaaS Platform Governance & Superadmin Service (Epic 009 · `#116`–`#122`, `#130`, `#133`).
 * Every read enforces `PLATFORM_SUPERADMIN` (`RNF-01`), and 100% of mutations record `audit_logs` (`RNF-02`).
 */
export class SuperadminService {
  constructor(private readonly db: DatabaseClient) {}

  async assertSuperadmin(actorUserId: string) {
    const [actor] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, actorUserId))
      .limit(1);

    if (!actor || actor.platformRole !== "PLATFORM_SUPERADMIN") {
      throw new DomainError(
        "SUPERADMIN_ROLE_REQUIRED",
        "Acceso restringido exclusivamente al equipo Superadministrador de la plataforma.",
        403,
      );
    }

    return actor;
  }

  async countSuperadmins(): Promise<number> {
    const [{ count }] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.platformRole, "PLATFORM_SUPERADMIN"));
    return count ?? 0;
  }

  /**
   * Safe zero-SQL local bootstrap: only succeeds when `0` superadmins exist in DB and `NODE_ENV !== 'production'`.
   */
  async claimInitialLocalSuperadmin(actorUserId: string): Promise<void> {
    if (process.env.NODE_ENV === "production") {
      throw new DomainError(
        "BOOTSTRAP_DISABLED_IN_PRODUCTION",
        "La reclamación automática inicial está deshabilitada en producción.",
        403,
      );
    }

    const totalSuperadmins = await this.countSuperadmins();
    if (totalSuperadmins > 0) {
      throw new DomainError(
        "SUPERADMIN_ALREADY_PROVISIONED",
        "Ya existe al menos un Superadministrador registrado en la plataforma.",
        409,
      );
    }

    const [target] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, actorUserId))
      .limit(1);

    if (!target) {
      throw new DomainError("USER_NOT_FOUND", "Usuario no encontrado.", 404);
    }

    const now = new Date();
    await this.db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({
          platformRole: "PLATFORM_SUPERADMIN",
          updatedAt: now,
        })
        .where(eq(users.id, target.id));

      await tx.insert(auditLogs).values({
        storeId: null,
        actorUserId: target.id,
        action: "PLATFORM_INITIAL_SUPERADMIN_CLAIMED",
        entityType: "users",
        entityId: target.id,
        metadata: { email: target.email },
      });
    });
  }

  private async ensurePlatformPlansSeeded(): Promise<void> {
    const existing = await this.db.select().from(saasPlatformPlans);
    if (existing.length >= SAAS_PLANS_CATALOG.length) return;

    for (const def of SAAS_PLANS_CATALOG) {
      await this.db
        .insert(saasPlatformPlans)
        .values({
          tier: def.tier,
          code: def.code,
          name: def.name,
          tagline: def.tagline,
          monthlyUsdMinor: def.monthlyUsdMinor,
          yearlyMonthlyEquivalentUsdMinor: def.yearlyMonthlyEquivalentUsdMinor,
          yearlyTotalUsdMinor: def.yearlyTotalUsdMinor,
          trialDays: def.trialDays,
          maxProducts: def.limits.maxProducts,
          maxTeamMembers: def.limits.maxTeamMembers,
          maxStoresOwned: def.limits.maxStoresOwned,
          customDomainAllowed: def.limits.customDomainAllowed,
          isPubliclyListed: true,
        })
        .onConflictDoNothing();
    }
  }

  private async ensureGlobalSettingsRow() {
    const [existing] = await this.db
      .select()
      .from(platformGlobalSettings)
      .where(eq(platformGlobalSettings.id, "global"))
      .limit(1);

    if (existing) return existing;

    const [created] = await this.db
      .insert(platformGlobalSettings)
      .values({ id: "global" })
      .returning();

    return created!;
  }

  /**
   * `#116` Global SaaS Executive Dashboard (MRR, ARR, Store Distribution, Audit & Health).
   */
  async getGlobalDashboard(
    actorUserId: string,
  ): Promise<SuperadminGlobalDashboardPayload> {
    await this.assertSuperadmin(actorUserId);
    await this.ensurePlatformPlansSeeded();

    const [
      allStores,
      [{ usersCount }],
      allSubs,
      allInvoices,
      allTickets,
      [{ leadsCount }],
      recentAudit,
    ] = await Promise.all([
      this.db
        .select({
          store: stores,
          ownerEmail: users.email,
        })
        .from(stores)
        .innerJoin(users, eq(users.id, stores.ownerUserId))
        .orderBy(desc(stores.createdAt)),
      this.db.select({ usersCount: sql<number>`count(*)::int` }).from(users),
      this.db.select().from(saasSubscriptions),
      this.db.select().from(saasBillingInvoices),
      this.db.select().from(supportTickets),
      this.db
        .select({ leadsCount: sql<number>`count(*)::int` })
        .from(commercialLeads),
      this.db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(8),
    ]);

    // Calculate normalized MRR & ARR from active / past_due paid SaaS subscriptions
    let mrrUsdMinor = 0;
    for (const sub of allSubs) {
      if (
        (sub.status === "ACTIVE" || sub.status === "PAST_DUE") &&
        sub.planTier !== "FREE" &&
        sub.priceUsdMinor > 0
      ) {
        if (sub.billingInterval === "YEARLY") {
          mrrUsdMinor += Math.round(sub.priceUsdMinor / 12);
        } else {
          mrrUsdMinor += sub.priceUsdMinor;
        }
      }
    }
    const arrUsdMinor = mrrUsdMinor * 12;

    const collectedBillingUsdMinor = allInvoices
      .filter((inv) => inv.status === "PAID")
      .reduce((acc, inv) => acc + inv.amountMinor, 0);

    const totalStoresCount = allStores.length;
    const activeStoresCount = allStores.filter(
      (r) => r.store.status === "ACTIVE",
    ).length;
    const suspendedStoresCount = allStores.filter(
      (r) => r.store.status === "SUSPENDED",
    ).length;
    const draftStoresCount = allStores.filter(
      (r) => r.store.status === "DRAFT",
    ).length;
    const paidOrdersGlobalCount = allStores.reduce(
      (acc, r) => acc + r.store.paidOrdersCount,
      0,
    );

    const openTickets = allTickets.filter(
      (t) => t.status === "OPEN" || t.status === "IN_PROGRESS",
    );
    const urgentTickets = openTickets.filter((t) => t.priority === "URGENT");

    const tiersOrder: readonly SaasPlanTier[] = [
      "FREE",
      "STARTER",
      "PROFESSIONAL",
      "ENTERPRISE",
    ];
    const planDistribution = tiersOrder.map((tier) => {
      const count = allStores.filter((r) => r.store.planTier === tier).length;
      const percentage =
        totalStoresCount > 0 ? Math.round((count / totalStoresCount) * 100) : 0;
      return { tier, storesCount: count, percentage };
    });

    return {
      kpis: {
        mrrUsdMinor,
        mrrUsdFormatted: formatUsdMinor(mrrUsdMinor),
        arrUsdMinor,
        arrUsdFormatted: formatUsdMinor(arrUsdMinor),
        totalStoresCount,
        activeStoresCount,
        suspendedStoresCount,
        draftStoresCount,
        totalUsersCount: usersCount ?? 0,
        openTicketsCount: openTickets.length,
        urgentTicketsCount: urgentTickets.length,
        paidOrdersGlobalCount,
        commercialLeadsCount: leadsCount ?? 0,
        collectedBillingUsdMinor,
        collectedBillingUsdFormatted: formatUsdMinor(collectedBillingUsdMinor),
      },
      planDistribution,
      recentStores: allStores.slice(0, 6).map(({ store, ownerEmail }) => ({
        id: store.id,
        slug: store.slug,
        name: store.name,
        status: store.status,
        planTier: store.planTier,
        countryCode: store.countryCode,
        currencyCode: store.defaultCurrencyCode,
        ownerEmail,
        createdAt: store.createdAt.toISOString(),
      })),
      recentAuditLogs: recentAudit.map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        storeId: log.storeId,
        createdAt: log.createdAt.toISOString(),
      })),
    };
  }

  /**
   * `#117` Global Registered Users Directory.
   */
  async listUsers(
    actorUserId: string,
  ): Promise<ReadonlyArray<SuperadminUserDirectoryItem>> {
    await this.assertSuperadmin(actorUserId);

    const [allUsers, allStores, activeSessions] = await Promise.all([
      this.db.select().from(users).orderBy(desc(users.createdAt)),
      this.db
        .select({ ownerUserId: stores.ownerUserId })
        .from(stores),
      this.db
        .select({ userId: authSessions.userId, revokedAt: authSessions.revokedAt })
        .from(authSessions),
    ]);

    const storesByOwner = new Map<string, number>();
    for (const s of allStores) {
      storesByOwner.set(s.ownerUserId, (storesByOwner.get(s.ownerUserId) ?? 0) + 1);
    }

    const sessionsByUser = new Map<string, number>();
    for (const sess of activeSessions) {
      if (!sess.revokedAt) {
        sessionsByUser.set(
          sess.userId,
          (sessionsByUser.get(sess.userId) ?? 0) + 1,
        );
      }
    }

    return allUsers.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      platformRole: u.platformRole,
      emailVerified: Boolean(u.emailVerifiedAt),
      ownedStoresCount: storesByOwner.get(u.id) ?? 0,
      activeSessionsCount: sessionsByUser.get(u.id) ?? 0,
      createdAt: u.createdAt.toISOString(),
    }));
  }

  /**
   * `#117` Updates global platform role with `CB-02` Anti-Lockout & `RNF-02` Audit Trail.
   */
  async updateUserPlatformRole(input: {
    actorUserId: string;
    targetUserId: string;
    nextRole: PlatformRole;
    reason: string;
  }): Promise<ReadonlyArray<SuperadminUserDirectoryItem>> {
    await this.assertSuperadmin(input.actorUserId);

    const [target] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, input.targetUserId))
      .limit(1);

    if (!target) {
      throw new DomainError("USER_NOT_FOUND", "Cuenta no encontrada.", 404);
    }

    // CB-02: Prevent revoking the last active Superadmin
    if (
      target.platformRole === "PLATFORM_SUPERADMIN" &&
      input.nextRole !== "PLATFORM_SUPERADMIN"
    ) {
      const superadminCount = await this.countSuperadmins();
      if (superadminCount <= 1) {
        throw new DomainError(
          "LAST_SUPERADMIN_LOCKOUT_PREVENTED",
          "No es posible revocar el rol del único Superadministrador activo de la plataforma.",
          409,
        );
      }
    }

    const now = new Date();
    await this.db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({
          platformRole: input.nextRole,
          updatedAt: now,
        })
        .where(eq(users.id, target.id));

      await tx.insert(auditLogs).values({
        storeId: null,
        actorUserId: input.actorUserId,
        action: "SUPERADMIN_USER_ROLE_UPDATED",
        entityType: "users",
        entityId: target.id,
        metadata: {
          previousRole: target.platformRole,
          nextRole: input.nextRole,
          reason: input.reason.trim(),
          email: target.email,
        },
      });
    });

    return this.listUsers(input.actorUserId);
  }

  /**
   * `#118` Global Stores & Merchants Directory.
   */
  async listStores(
    actorUserId: string,
  ): Promise<ReadonlyArray<SuperadminStoreListItem>> {
    await this.assertSuperadmin(actorUserId);

    const [rows, productRows] = await Promise.all([
      this.db
        .select({
          store: stores,
          ownerFullName: users.fullName,
          ownerEmail: users.email,
        })
        .from(stores)
        .innerJoin(users, eq(users.id, stores.ownerUserId))
        .orderBy(desc(stores.createdAt)),
      this.db
        .select({
          storeId: catalogProducts.storeId,
          status: catalogProducts.status,
        })
        .from(catalogProducts),
    ]);

    const prodCounts = new Map<string, number>();
    for (const p of productRows) {
      if (p.status !== "ARCHIVED") {
        prodCounts.set(p.storeId, (prodCounts.get(p.storeId) ?? 0) + 1);
      }
    }

    return rows.map(({ store, ownerFullName, ownerEmail }) => ({
      id: store.id,
      slug: store.slug,
      name: store.name,
      status: store.status,
      planTier: store.planTier,
      countryCode: store.countryCode,
      currencyCode: store.defaultCurrencyCode,
      paidOrdersCount: store.paidOrdersCount,
      productsCount: prodCounts.get(store.id) ?? 0,
      ownerId: store.ownerUserId,
      ownerFullName,
      ownerEmail,
      suspensionReason: store.suspensionReason,
      suspendedAt: store.suspendedAt ? store.suspendedAt.toISOString() : null,
      createdAt: store.createdAt.toISOString(),
    }));
  }

  /**
   * `#119` Detailed Store Governance Dossier.
   */
  async getStoreGovernanceDetail(
    actorUserId: string,
    storeId: string,
  ): Promise<SuperadminStoreGovernanceDetail> {
    await this.assertSuperadmin(actorUserId);

    const allStores = await this.listStores(actorUserId);
    const storeItem = allStores.find((s) => s.id === storeId);
    if (!storeItem) {
      throw new DomainError(
        "STORE_NOT_FOUND",
        "Comercio no encontrado en el registro global.",
        404,
      );
    }

    const [orders, [sub], tickets, audit] = await Promise.all([
      this.db
        .select()
        .from(storeOrders)
        .where(eq(storeOrders.storeId, storeId)),
      this.db
        .select()
        .from(saasSubscriptions)
        .where(eq(saasSubscriptions.storeId, storeId))
        .limit(1),
      this.db
        .select()
        .from(supportTickets)
        .where(eq(supportTickets.storeId, storeId))
        .orderBy(desc(supportTickets.createdAt))
        .limit(6),
      this.db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.storeId, storeId))
        .orderBy(desc(auditLogs.createdAt))
        .limit(10),
    ]);

    const grossPaidVolumeMinor = orders
      .filter((o) => o.paymentStatus === "PAID")
      .reduce((acc, o) => acc + o.totalMinor, 0);

    const currencyCode = storeItem.currencyCode as CurrencyCode;

    return {
      store: storeItem,
      financials: {
        grossPaidVolumeMinor,
        grossPaidVolumeFormatted: Money.fromMinor(
          grossPaidVolumeMinor,
          currencyCode,
        ).format("es-419"),
        totalOrdersCount: orders.length,
      },
      subscription: sub
        ? {
            planTier: sub.planTier,
            billingInterval: sub.billingInterval,
            status: sub.status,
            priceUsdFormatted: formatUsdMinor(sub.priceUsdMinor),
            billingProvider: sub.billingProvider,
            currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
            cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
          }
        : {
            planTier: storeItem.planTier,
            billingInterval: "MONTHLY",
            status: "ACTIVE",
            priceUsdFormatted: "US$ 0.00",
            billingProvider: "STRIPE_BILLING",
            currentPeriodEnd: null,
            cancelAtPeriodEnd: false,
          },
      recentTickets: tickets.map((t) => ({
        id: t.id,
        ticketNumber: t.ticketNumber,
        subject: t.subject,
        status: t.status,
        priority: t.priority,
        createdAt: t.createdAt.toISOString(),
      })),
      recentAudit: audit.map((a) => ({
        id: a.id,
        action: a.action,
        entityType: a.entityType,
        metadata: a.metadata,
        createdAt: a.createdAt.toISOString(),
      })),
    };
  }

  /**
   * `RF-01` Audited Store Suspension / Reactivation (`#118`, `#119`).
   */
  async setStoreSuspensionStatus(input: {
    actorUserId: string;
    storeId: string;
    action: "SUSPEND" | "REACTIVATE";
    reason: string;
  }): Promise<SuperadminStoreGovernanceDetail> {
    await this.assertSuperadmin(input.actorUserId);

    const trimmedReason = input.reason.trim();
    if (trimmedReason.length < 8) {
      throw new DomainError(
        "SUSPENSION_REASON_REQUIRED",
        "Debes especificar un motivo explícito de al menos 8 caracteres.",
        400,
      );
    }

    const [store] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.id, input.storeId))
      .limit(1);

    if (!store) {
      throw new DomainError("STORE_NOT_FOUND", "Comercio no encontrado.", 404);
    }

    const nextStatus: StoreStatus =
      input.action === "SUSPEND" ? "SUSPENDED" : "ACTIVE";
    const now = new Date();

    await this.db.transaction(async (tx) => {
      await tx
        .update(stores)
        .set({
          status: nextStatus,
          suspensionReason: input.action === "SUSPEND" ? trimmedReason : null,
          suspendedAt: input.action === "SUSPEND" ? now : null,
          updatedAt: now,
        })
        .where(eq(stores.id, store.id));

      await tx.insert(merchantNotifications).values({
        storeId: store.id,
        category: "SYSTEM",
        title:
          input.action === "SUSPEND"
            ? "Comercio suspendido preventivamente por Gobierno SaaS"
            : "Comercio reactivado — Escaparate público restaurado",
        body: `Motivo registrado: ${trimmedReason}`,
        actionHref: `/stores/${store.slug}/support/tickets`,
      });

      await tx.insert(auditLogs).values({
        storeId: store.id,
        actorUserId: input.actorUserId,
        action:
          input.action === "SUSPEND"
            ? "SUPERADMIN_STORE_SUSPENDED"
            : "SUPERADMIN_STORE_REACTIVATED",
        entityType: "stores",
        entityId: store.id,
        metadata: {
          previousStatus: store.status,
          nextStatus,
          reason: trimmedReason,
        },
      });
    });

    return this.getStoreGovernanceDetail(input.actorUserId, store.id);
  }

  /**
   * `#120` & `#122` Global SaaS Subscriptions & Consolidated Billing Ledger.
   */
  async getGlobalSubscriptionsAndBilling(actorUserId: string): Promise<{
    readonly subscriptions: ReadonlyArray<SuperadminSubscriptionRow>;
    readonly invoices: ReadonlyArray<SuperadminGlobalInvoiceRow>;
    readonly summary: {
      readonly mrrUsdMinor: number;
      readonly mrrUsdFormatted: string;
      readonly collectedUsdMinor: number;
      readonly collectedUsdFormatted: string;
      readonly pastDueUsdMinor: number;
      readonly pastDueUsdFormatted: string;
      readonly activePaidCount: number;
      readonly trialingCount: number;
      readonly pastDueCount: number;
    };
  }> {
    await this.assertSuperadmin(actorUserId);

    const [subRows, invRows] = await Promise.all([
      this.db
        .select({
          sub: saasSubscriptions,
          storeSlug: stores.slug,
          storeName: stores.name,
          storeStatus: stores.status,
          ownerEmail: users.email,
        })
        .from(saasSubscriptions)
        .innerJoin(stores, eq(stores.id, saasSubscriptions.storeId))
        .innerJoin(users, eq(users.id, stores.ownerUserId))
        .orderBy(desc(saasSubscriptions.updatedAt)),
      this.db
        .select({
          inv: saasBillingInvoices,
          storeSlug: stores.slug,
          storeName: stores.name,
        })
        .from(saasBillingInvoices)
        .innerJoin(stores, eq(stores.id, saasBillingInvoices.storeId))
        .orderBy(desc(saasBillingInvoices.createdAt)),
    ]);

    let mrrUsdMinor = 0;
    let activePaidCount = 0;
    let trialingCount = 0;
    let pastDueCount = 0;

    for (const { sub } of subRows) {
      if (sub.status === "TRIALING") trialingCount += 1;
      if (sub.status === "PAST_DUE") pastDueCount += 1;
      if (sub.status === "ACTIVE" && sub.planTier !== "FREE") {
        activePaidCount += 1;
      }
      if (
        (sub.status === "ACTIVE" || sub.status === "PAST_DUE") &&
        sub.planTier !== "FREE" &&
        sub.priceUsdMinor > 0
      ) {
        mrrUsdMinor +=
          sub.billingInterval === "YEARLY"
            ? Math.round(sub.priceUsdMinor / 12)
            : sub.priceUsdMinor;
      }
    }

    const collectedUsdMinor = invRows
      .filter((r) => r.inv.status === "PAID")
      .reduce((acc, r) => acc + r.inv.amountMinor, 0);

    const pastDueUsdMinor = invRows
      .filter((r) => r.inv.status === "PAST_DUE")
      .reduce((acc, r) => acc + r.inv.amountMinor, 0);

    return {
      subscriptions: subRows.map(
        ({ sub, storeSlug, storeName, storeStatus, ownerEmail }) => ({
          id: sub.id,
          storeId: sub.storeId,
          storeSlug,
          storeName,
          storeStatus,
          ownerEmail,
          planTier: sub.planTier,
          billingInterval: sub.billingInterval,
          status: sub.status,
          billingProvider: sub.billingProvider,
          priceUsdMinor: sub.priceUsdMinor,
          priceUsdFormatted: formatUsdMinor(sub.priceUsdMinor),
          currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
          gracePeriodEndsAt: sub.gracePeriodEndsAt
            ? sub.gracePeriodEndsAt.toISOString()
            : null,
          cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
        }),
      ),
      invoices: invRows.map(({ inv, storeSlug, storeName }) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        storeId: inv.storeId,
        storeSlug,
        storeName,
        planTier: inv.planTier,
        billingInterval: inv.billingInterval,
        amountMinor: inv.amountMinor,
        amountFormatted: formatUsdMinor(inv.amountMinor),
        status: inv.status,
        billingProvider: inv.billingProvider,
        paymentMethodLabel: inv.paymentMethodLabel,
        description: inv.description,
        createdAt: inv.createdAt.toISOString(),
      })),
      summary: {
        mrrUsdMinor,
        mrrUsdFormatted: formatUsdMinor(mrrUsdMinor),
        collectedUsdMinor,
        collectedUsdFormatted: formatUsdMinor(collectedUsdMinor),
        pastDueUsdMinor,
        pastDueUsdFormatted: formatUsdMinor(pastDueUsdMinor),
        activePaidCount,
        trialingCount,
        pastDueCount,
      },
    };
  }

  /**
   * `#121` Lists commercial SaaS plans with live active subscriber counts.
   */
  async listCommercialPlans(
    actorUserId: string,
  ): Promise<ReadonlyArray<SuperadminPlatformPlanRow>> {
    await this.assertSuperadmin(actorUserId);
    await this.ensurePlatformPlansSeeded();

    const [plans, storeTiers] = await Promise.all([
      this.db
        .select()
        .from(saasPlatformPlans)
        .orderBy(asc(saasPlatformPlans.code)),
      this.db
        .select({ planTier: stores.planTier, status: stores.status })
        .from(stores),
    ]);

    const subCountByTier = new Map<SaasPlanTier, number>();
    for (const s of storeTiers) {
      if (s.status !== "SUSPENDED") {
        subCountByTier.set(
          s.planTier,
          (subCountByTier.get(s.planTier) ?? 0) + 1,
        );
      }
    }

    return plans.map((p) => ({
      tier: p.tier,
      code: p.code,
      name: p.name,
      tagline: p.tagline,
      monthlyUsdMinor: p.monthlyUsdMinor,
      monthlyUsdFormatted: formatUsdMinor(p.monthlyUsdMinor),
      yearlyMonthlyEquivalentUsdMinor: p.yearlyMonthlyEquivalentUsdMinor,
      yearlyMonthlyEquivalentFormatted: formatUsdMinor(
        p.yearlyMonthlyEquivalentUsdMinor,
      ),
      yearlyTotalUsdMinor: p.yearlyTotalUsdMinor,
      yearlyTotalFormatted: formatUsdMinor(p.yearlyTotalUsdMinor),
      trialDays: p.trialDays,
      maxProducts: p.maxProducts,
      maxTeamMembers: p.maxTeamMembers,
      maxStoresOwned: p.maxStoresOwned,
      customDomainAllowed: p.customDomainAllowed,
      isPubliclyListed: p.isPubliclyListed,
      activeSubscribersCount: subCountByTier.get(p.tier) ?? 0,
      updatedAt: p.updatedAt.toISOString(),
    }));
  }

  /**
   * `RF-02` Updates a commercial plan for new signups without retroactively modifying historical `priceUsdMinor`.
   */
  async updateCommercialPlan(input: {
    actorUserId: string;
    tier: SaasPlanTier;
    name: string;
    tagline: string;
    monthlyUsdMinor: number;
    yearlyMonthlyEquivalentUsdMinor: number;
    yearlyTotalUsdMinor: number;
    trialDays: number;
    maxProducts: number | null;
    maxTeamMembers: number;
    maxStoresOwned: number;
    customDomainAllowed: boolean;
    isPubliclyListed: boolean;
  }): Promise<ReadonlyArray<SuperadminPlatformPlanRow>> {
    await this.assertSuperadmin(input.actorUserId);
    await this.ensurePlatformPlansSeeded();

    const [existing] = await this.db
      .select()
      .from(saasPlatformPlans)
      .where(eq(saasPlatformPlans.tier, input.tier))
      .limit(1);

    if (!existing) {
      throw new DomainError("PLAN_NOT_FOUND", "Plan comercial no existe.", 404);
    }

    const now = new Date();
    await this.db.transaction(async (tx) => {
      await tx
        .update(saasPlatformPlans)
        .set({
          name: input.name.trim(),
          tagline: input.tagline.trim(),
          monthlyUsdMinor: input.monthlyUsdMinor,
          yearlyMonthlyEquivalentUsdMinor:
            input.yearlyMonthlyEquivalentUsdMinor,
          yearlyTotalUsdMinor: input.yearlyTotalUsdMinor,
          trialDays: input.trialDays,
          maxProducts: input.maxProducts,
          maxTeamMembers: input.maxTeamMembers,
          maxStoresOwned: input.maxStoresOwned,
          customDomainAllowed: input.customDomainAllowed,
          isPubliclyListed: input.isPubliclyListed,
          updatedAt: now,
        })
        .where(eq(saasPlatformPlans.tier, input.tier));

      await tx.insert(auditLogs).values({
        storeId: null,
        actorUserId: input.actorUserId,
        action: "SUPERADMIN_COMMERCIAL_PLAN_UPDATED",
        entityType: "saas_platform_plans",
        entityId: input.tier,
        metadata: {
          previousMonthlyUsdMinor: existing.monthlyUsdMinor,
          nextMonthlyUsdMinor: input.monthlyUsdMinor,
          isPubliclyListed: input.isPubliclyListed,
        },
      });
    });

    return this.listCommercialPlans(input.actorUserId);
  }

  /**
   * `CB-01` Blocks physical deletion of a plan that has active subscribed stores, offering legacy hiding instead.
   */
  async deleteOrRetireCommercialPlan(input: {
    actorUserId: string;
    tier: SaasPlanTier;
  }): Promise<void> {
    await this.assertSuperadmin(input.actorUserId);
    await this.ensurePlatformPlansSeeded();

    const [{ activeCount }] = await this.db
      .select({ activeCount: sql<number>`count(*)::int` })
      .from(stores)
      .where(
        and(
          eq(stores.planTier, input.tier),
          ne(stores.status, "SUSPENDED"),
        ),
      );

    if ((activeCount ?? 0) > 0) {
      throw new DomainError(
        "PLAN_HAS_ACTIVE_SUBSCRIBERS",
        `No es posible eliminar el plan ${input.tier} porque tiene ${activeCount} comercios suscritos activos. Márcalo como legado/oculto para nuevas ventas.`,
        409,
      );
    }

    if (input.tier === "FREE") {
      throw new DomainError(
        "CANNOT_DELETE_BASE_FREE_PLAN",
        "El nivel base FREE es estructural para la plataforma y no puede eliminarse.",
        409,
      );
    }

    await this.db.transaction(async (tx) => {
      await tx
        .update(saasPlatformPlans)
        .set({ isPubliclyListed: false, updatedAt: new Date() })
        .where(eq(saasPlatformPlans.tier, input.tier));

      await tx.insert(auditLogs).values({
        storeId: null,
        actorUserId: input.actorUserId,
        action: "SUPERADMIN_COMMERCIAL_PLAN_RETIRED",
        entityType: "saas_platform_plans",
        entityId: input.tier,
        metadata: { retiredToLegacy: true },
      });
    });
  }

  /**
   * `#130` Centralized Merchant Support Inbox across all stores (`RF-03`).
   */
  async listGlobalSupportTickets(
    actorUserId: string,
  ): Promise<ReadonlyArray<SuperadminSupportTicketItem>> {
    await this.assertSuperadmin(actorUserId);

    const [ticketRows, messageRows] = await Promise.all([
      this.db
        .select({
          ticket: supportTickets,
          storeSlug: stores.slug,
          storeName: stores.name,
          storePlanTier: stores.planTier,
          authorFullName: users.fullName,
          authorEmail: users.email,
        })
        .from(supportTickets)
        .innerJoin(stores, eq(stores.id, supportTickets.storeId))
        .innerJoin(users, eq(users.id, supportTickets.createdByUserId))
        .orderBy(desc(supportTickets.updatedAt)),
      this.db
        .select()
        .from(supportTicketMessages)
        .orderBy(asc(supportTicketMessages.createdAt)),
    ]);

    const messagesByTicket = new Map<
      string,
      Array<{
        id: string;
        authorRole: "MERCHANT" | "PLATFORM_SUPPORT";
        body: string;
        createdAt: string;
      }>
    >();

    for (const msg of messageRows) {
      const list = messagesByTicket.get(msg.ticketId) ?? [];
      list.push({
        id: msg.id,
        authorRole: msg.authorRole,
        body: msg.body,
        createdAt: msg.createdAt.toISOString(),
      });
      messagesByTicket.set(msg.ticketId, list);
    }

    return ticketRows.map(
      ({
        ticket,
        storeSlug,
        storeName,
        storePlanTier,
        authorFullName,
        authorEmail,
      }) => ({
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        storeId: ticket.storeId,
        storeSlug,
        storeName,
        storePlanTier,
        authorFullName,
        authorEmail,
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status,
        subject: ticket.subject,
        createdAt: ticket.createdAt.toISOString(),
        updatedAt: ticket.updatedAt.toISOString(),
        messages: messagesByTicket.get(ticket.id) ?? [],
      }),
    );
  }

  /**
   * `RF-03` Replies to a merchant ticket as `PLATFORM_SUPPORT`, updates status, notifies merchant, and audits.
   */
  async replyAndUpdateSupportTicket(input: {
    actorUserId: string;
    ticketId: string;
    replyBody?: string;
    nextStatus: SupportTicketStatus;
    nextPriority?: SupportTicketPriority;
  }): Promise<ReadonlyArray<SuperadminSupportTicketItem>> {
    await this.assertSuperadmin(input.actorUserId);

    const [row] = await this.db
      .select({
        ticket: supportTickets,
        storeSlug: stores.slug,
      })
      .from(supportTickets)
      .innerJoin(stores, eq(stores.id, supportTickets.storeId))
      .where(eq(supportTickets.id, input.ticketId))
      .limit(1);

    if (!row) {
      throw new DomainError(
        "SUPPORT_TICKET_NOT_FOUND",
        "Ticket de soporte no encontrado.",
        404,
      );
    }

    const trimmedReply = (input.replyBody ?? "").trim();
    const now = new Date();

    await this.db.transaction(async (tx) => {
      if (trimmedReply.length > 0) {
        await tx.insert(supportTicketMessages).values({
          ticketId: row.ticket.id,
          storeId: row.ticket.storeId,
          authorUserId: input.actorUserId,
          authorRole: "PLATFORM_SUPPORT",
          body: trimmedReply,
        });
      }

      await tx
        .update(supportTickets)
        .set({
          status: input.nextStatus,
          priority: input.nextPriority ?? row.ticket.priority,
          updatedAt: now,
        })
        .where(eq(supportTickets.id, row.ticket.id));

      await tx.insert(merchantNotifications).values({
        storeId: row.ticket.storeId,
        category: "SYSTEM",
        title: `Actualización en ticket ${row.ticket.ticketNumber}`,
        body:
          trimmedReply.length > 0
            ? `Soporte OBSIDIAN respondió: "${trimmedReply.slice(0, 110)}"`
            : `El estado de tu solicitud cambió a ${input.nextStatus}.`,
        actionHref: `/stores/${row.storeSlug}/support/tickets`,
      });

      await tx.insert(auditLogs).values({
        storeId: row.ticket.storeId,
        actorUserId: input.actorUserId,
        action: "SUPERADMIN_SUPPORT_TICKET_UPDATED",
        entityType: "support_tickets",
        entityId: row.ticket.id,
        metadata: {
          ticketNumber: row.ticket.ticketNumber,
          nextStatus: input.nextStatus,
          replied: trimmedReply.length > 0,
        },
      });
    });

    return this.listGlobalSupportTickets(input.actorUserId);
  }

  /**
   * `#133` Global Master Platform Parameters.
   */
  async getGlobalSettings(
    actorUserId: string,
  ): Promise<PlatformGlobalSettingsPayload> {
    await this.assertSuperadmin(actorUserId);
    const row = await this.ensureGlobalSettingsRow();

    return {
      platformName: row.platformName,
      supportEmail: row.supportEmail,
      salesEmail: row.salesEmail,
      maintenanceMode: row.maintenanceMode,
      allowNewRegistrations: row.allowNewRegistrations,
      defaultTrialDays: row.defaultTrialDays,
      pastDueGraceDays: row.pastDueGraceDays,
      maxFreeStoresPerOwner: row.maxFreeStoresPerOwner,
      platformAnnouncement: row.platformAnnouncement,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async updateGlobalSettings(input: {
    actorUserId: string;
    platformName: string;
    supportEmail: string;
    salesEmail: string;
    maintenanceMode: boolean;
    allowNewRegistrations: boolean;
    defaultTrialDays: number;
    pastDueGraceDays: number;
    maxFreeStoresPerOwner: number;
    platformAnnouncement?: string | null;
  }): Promise<PlatformGlobalSettingsPayload> {
    await this.assertSuperadmin(input.actorUserId);
    await this.ensureGlobalSettingsRow();

    const now = new Date();
    const cleanAnnouncement =
      input.platformAnnouncement && input.platformAnnouncement.trim().length > 0
        ? input.platformAnnouncement.trim()
        : null;

    await this.db.transaction(async (tx) => {
      await tx
        .update(platformGlobalSettings)
        .set({
          platformName: input.platformName.trim(),
          supportEmail: input.supportEmail.trim().toLowerCase(),
          salesEmail: input.salesEmail.trim().toLowerCase(),
          maintenanceMode: input.maintenanceMode,
          allowNewRegistrations: input.allowNewRegistrations,
          defaultTrialDays: input.defaultTrialDays,
          pastDueGraceDays: input.pastDueGraceDays,
          maxFreeStoresPerOwner: input.maxFreeStoresPerOwner,
          platformAnnouncement: cleanAnnouncement,
          updatedAt: now,
        })
        .where(eq(platformGlobalSettings.id, "global"));

      await tx.insert(auditLogs).values({
        storeId: null,
        actorUserId: input.actorUserId,
        action: "SUPERADMIN_GLOBAL_SETTINGS_UPDATED",
        entityType: "platform_global_settings",
        entityId: "global",
        metadata: {
          maintenanceMode: input.maintenanceMode,
          allowNewRegistrations: input.allowNewRegistrations,
          defaultTrialDays: input.defaultTrialDays,
          pastDueGraceDays: input.pastDueGraceDays,
        },
      });
    });

    return this.getGlobalSettings(input.actorUserId);
  }
}
