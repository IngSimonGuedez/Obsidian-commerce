import { and, desc, eq, ne, sql } from "drizzle-orm";
import {
  DEFAULT_SAAS_TRIAL_DAYS,
  PAST_DUE_GRACE_DAYS,
  SAAS_PLANS_CATALOG,
  evaluatePlanDowngradeImpact,
  formatUsdMinor,
  resolveCycleAmountUsdMinor,
  resolvePlanDefinition,
  resolvePlanEntitlements,
} from "@/modules/billing/plan-entitlements";
import { generateOpaqueToken } from "@/modules/identity/password";
import type { DatabaseClient } from "@/shared/db/client";
import {
  auditLogs,
  catalogProducts,
  merchantNotifications,
  saasBillingInvoices,
  saasBillingWebhookEvents,
  saasPaymentMethods,
  saasSubscriptions,
  storeMemberships,
  stores,
  type SaasBillingInterval,
  type SaasBillingProvider,
  type SaasInvoiceStatus,
  type SaasPlanTier,
  type SaasSubscriptionStatus,
  type StoreMemberRole,
} from "@/shared/db/schema";
import { DomainError } from "@/shared/domain/errors";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SubscriptionWorkspacePayload {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly planTier: SaasPlanTier;
  };
  readonly role: StoreMemberRole;
  readonly subscription: {
    readonly id: string;
    readonly planTier: SaasPlanTier;
    readonly planName: string;
    readonly billingInterval: SaasBillingInterval;
    readonly status: SaasSubscriptionStatus;
    readonly billingProvider: SaasBillingProvider;
    readonly priceUsdMinor: number;
    readonly priceUsdFormatted: string;
    readonly trialUsed: boolean;
    readonly trialEndsAt: string | null;
    readonly currentPeriodStart: string;
    readonly currentPeriodEnd: string;
    readonly gracePeriodEndsAt: string | null;
    readonly cancelAtPeriodEnd: boolean;
  };
  readonly usage: {
    readonly activeOrDraftProducts: number;
    readonly maxProducts: number | null;
    readonly exceedsProductCap: boolean;
    readonly excessProductsCount: number;
    readonly teamMembersCount: number;
    readonly maxTeamMembers: number;
    readonly ownedStoresCount: number;
    readonly maxStoresOwned: number;
  };
  readonly plansCatalog: typeof SAAS_PLANS_CATALOG;
  readonly paymentMethods: ReadonlyArray<{
    readonly id: string;
    readonly provider: SaasBillingProvider;
    readonly brand: string;
    readonly last4: string;
    readonly expMonth: number;
    readonly expYear: number;
    readonly holderName: string;
    readonly isDefault: boolean;
    readonly createdAt: string;
  }>;
  readonly invoices: ReadonlyArray<{
    readonly id: string;
    readonly invoiceNumber: string;
    readonly planTier: SaasPlanTier;
    readonly billingInterval: SaasBillingInterval;
    readonly amountMinor: number;
    readonly amountFormatted: string;
    readonly status: SaasInvoiceStatus;
    readonly billingProvider: SaasBillingProvider;
    readonly paymentMethodLabel: string;
    readonly description: string;
    readonly periodStart: string;
    readonly periodEnd: string;
    readonly paidAt: string | null;
    readonly createdAt: string;
  }>;
}

/**
 * Multi-tenant SaaS Subscriptions, Entitlements & Billing Service (Epic 008 · `#085`–`#088`).
 */
export class BillingSaasService {
  constructor(private readonly db: DatabaseClient) {}

  private async assertAccess(
    actorUserId: string,
    storeSlug: string,
    requireOwner = false,
  ) {
    const [row] = await this.db
      .select({
        store: stores,
        role: storeMemberships.role,
      })
      .from(storeMemberships)
      .innerJoin(stores, eq(stores.id, storeMemberships.storeId))
      .where(
        and(
          eq(storeMemberships.userId, actorUserId),
          eq(stores.slug, storeSlug),
        ),
      )
      .limit(1);

    if (!row) {
      throw new DomainError(
        "FORBIDDEN_STORE_ACCESS",
        "No tienes acceso a la suscripción de este comercio.",
        403,
      );
    }

    if (requireOwner && row.role !== "OWNER") {
      throw new DomainError(
        "OWNER_ROLE_REQUIRED",
        "Solo el propietario titular (OWNER) puede modificar planes o métodos de pago de la suscripción.",
        403,
      );
    }

    return row;
  }

  private async ensureSubscriptionRecord(
    storeId: string,
    currentTier: SaasPlanTier,
  ) {
    const [existing] = await this.db
      .select()
      .from(saasSubscriptions)
      .where(eq(saasSubscriptions.storeId, storeId))
      .limit(1);

    if (existing) return existing;

    const now = new Date();
    const periodEnd = new Date(now.getTime() + 30 * DAY_MS);
    const amount = resolveCycleAmountUsdMinor(currentTier, "MONTHLY");

    const [created] = await this.db
      .insert(saasSubscriptions)
      .values({
        storeId,
        planTier: currentTier,
        billingInterval: "MONTHLY",
        status: "ACTIVE",
        billingProvider: "STRIPE_BILLING",
        priceUsdMinor: amount,
        trialUsed: false,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      })
      .returning();

    return created!;
  }

  /**
   * `#085`–`#088` Complete Subscription, Quota Usage, Payment Vault & Invoices Workspace.
   */
  async getSubscriptionWorkspace(input: {
    actorUserId: string;
    storeSlug: string;
  }): Promise<SubscriptionWorkspacePayload> {
    const { store, role } = await this.assertAccess(
      input.actorUserId,
      input.storeSlug,
      false,
    );

    const sub = await this.ensureSubscriptionRecord(store.id, store.planTier);

    const [
      [{ productCount }],
      [{ memberCount }],
      [{ ownedCount }],
      methods,
      invoices,
    ] = await Promise.all([
      this.db
        .select({ productCount: sql<number>`count(*)::int` })
        .from(catalogProducts)
        .where(
          and(
            eq(catalogProducts.storeId, store.id),
            ne(catalogProducts.status, "ARCHIVED"),
          ),
        ),
      this.db
        .select({ memberCount: sql<number>`count(*)::int` })
        .from(storeMemberships)
        .where(eq(storeMemberships.storeId, store.id)),
      this.db
        .select({ ownedCount: sql<number>`count(*)::int` })
        .from(stores)
        .where(eq(stores.ownerUserId, store.ownerUserId)),
      this.db
        .select()
        .from(saasPaymentMethods)
        .where(eq(saasPaymentMethods.storeId, store.id))
        .orderBy(
          desc(saasPaymentMethods.isDefault),
          desc(saasPaymentMethods.createdAt),
        ),
      this.db
        .select()
        .from(saasBillingInvoices)
        .where(eq(saasBillingInvoices.storeId, store.id))
        .orderBy(desc(saasBillingInvoices.createdAt)),
    ]);

    const limits = resolvePlanEntitlements(store.planTier);
    const impact = evaluatePlanDowngradeImpact({
      targetTier: store.planTier,
      currentActiveOrDraftProducts: productCount ?? 0,
    });
    const planDef = resolvePlanDefinition(sub.planTier);

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        planTier: store.planTier,
      },
      role,
      subscription: {
        id: sub.id,
        planTier: sub.planTier,
        planName: planDef.name,
        billingInterval: sub.billingInterval,
        status: sub.status,
        billingProvider: sub.billingProvider,
        priceUsdMinor: sub.priceUsdMinor,
        priceUsdFormatted: formatUsdMinor(sub.priceUsdMinor),
        trialUsed: sub.trialUsed,
        trialEndsAt: sub.trialEndsAt ? sub.trialEndsAt.toISOString() : null,
        currentPeriodStart: sub.currentPeriodStart.toISOString(),
        currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
        gracePeriodEndsAt: sub.gracePeriodEndsAt
          ? sub.gracePeriodEndsAt.toISOString()
          : null,
        cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
      },
      usage: {
        activeOrDraftProducts: productCount ?? 0,
        maxProducts: limits.maxProducts,
        exceedsProductCap: impact.exceedsProductCap,
        excessProductsCount: impact.excessProductsCount,
        teamMembersCount: memberCount ?? 1,
        maxTeamMembers: limits.maxTeamMembers,
        ownedStoresCount: ownedCount ?? 1,
        maxStoresOwned: limits.maxStoresOwned,
      },
      plansCatalog: SAAS_PLANS_CATALOG,
      paymentMethods: methods.map((m) => ({
        id: m.id,
        provider: m.provider,
        brand: m.brand,
        last4: m.last4,
        expMonth: m.expMonth,
        expYear: m.expYear,
        holderName: m.holderName,
        isDefault: m.isDefault,
        createdAt: m.createdAt.toISOString(),
      })),
      invoices: invoices.map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        planTier: inv.planTier,
        billingInterval: inv.billingInterval,
        amountMinor: inv.amountMinor,
        amountFormatted: formatUsdMinor(inv.amountMinor),
        status: inv.status,
        billingProvider: inv.billingProvider,
        paymentMethodLabel: inv.paymentMethodLabel,
        description: inv.description,
        periodStart: inv.periodStart.toISOString(),
        periodEnd: inv.periodEnd.toISOString(),
        paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
        createdAt: inv.createdAt.toISOString(),
      })),
    };
  }

  /**
   * `#086` Changes commercial plan (`upgrade`, `downgrade`, or `14-day free trial` without card).
   * Protected against duplicate clicks via `idempotencyKey` (`CB-01`) and preserves existing data (`RF-01`).
   */
  async changeStorePlan(input: {
    actorUserId: string;
    storeSlug: string;
    idempotencyKey: string;
    targetTier: SaasPlanTier;
    billingInterval: SaasBillingInterval;
    billingProvider: SaasBillingProvider;
    startTrial?: boolean;
  }): Promise<SubscriptionWorkspacePayload> {
    const { store } = await this.assertAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );
    const sub = await this.ensureSubscriptionRecord(store.id, store.planTier);

    // CB-01 Idempotency Guard
    if (sub.lastIdempotencyKey === input.idempotencyKey) {
      return this.getSubscriptionWorkspace({
        actorUserId: input.actorUserId,
        storeSlug: input.storeSlug,
      });
    }

    const planDef = resolvePlanDefinition(input.targetTier);
    const cycleAmountMinor = resolveCycleAmountUsdMinor(
      input.targetTier,
      input.billingInterval,
    );
    const now = new Date();
    const eligibleForTrial =
      Boolean(input.startTrial) &&
      input.targetTier !== "FREE" &&
      !sub.trialUsed;

    const durationDays = eligibleForTrial
      ? DEFAULT_SAAS_TRIAL_DAYS
      : input.billingInterval === "YEARLY"
        ? 365
        : 30;
    const periodEnd = new Date(now.getTime() + durationDays * DAY_MS);

    await this.db.transaction(async (tx) => {
      // Find or auto-provision Sandbox tokenized instrument when charging a paid plan directly
      let paymentLabel = "Sin cargo (Prueba gratuita 14 días)";

      if (input.targetTier === "FREE") {
        paymentLabel = "Plan Free (US$ 0.00)";
      } else if (!eligibleForTrial) {
        const existingMethods = await tx
          .select()
          .from(saasPaymentMethods)
          .where(eq(saasPaymentMethods.storeId, store.id))
          .orderBy(desc(saasPaymentMethods.isDefault));

        if (existingMethods.length > 0) {
          const defMethod = existingMethods[0]!;
          paymentLabel = `${defMethod.brand} •••• ${defMethod.last4}`;
        } else {
          // Auto-seed PCI-safe Sandbox payment token so local MVP upgrades work seamlessly without paid keys
          const brand =
            input.billingProvider === "MERCADO_PAGO_SUBSCRIPTIONS"
              ? "Mercado Pago"
              : "Visa";
          const last4 =
            input.billingProvider === "MERCADO_PAGO_SUBSCRIPTIONS"
              ? "8821"
              : "4242";
          await tx.insert(saasPaymentMethods).values({
            storeId: store.id,
            provider: input.billingProvider,
            brand,
            last4,
            expMonth: 12,
            expYear: 2029,
            holderName: store.name,
            providerToken: `tok_sbx_${generateOpaqueToken(12).rawToken}`,
            isDefault: true,
          });
          paymentLabel = `${brand} •••• ${last4} (Sandbox)`;
        }
      }

      const nextStatus: SaasSubscriptionStatus = eligibleForTrial
        ? "TRIALING"
        : "ACTIVE";

      await tx
        .update(saasSubscriptions)
        .set({
          planTier: input.targetTier,
          billingInterval: input.billingInterval,
          status: nextStatus,
          billingProvider: input.billingProvider,
          priceUsdMinor: cycleAmountMinor,
          trialUsed: sub.trialUsed || eligibleForTrial,
          trialEndsAt: eligibleForTrial ? periodEnd : null,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          gracePeriodEndsAt: null,
          cancelAtPeriodEnd: false,
          lastIdempotencyKey: input.idempotencyKey,
          updatedAt: now,
        })
        .where(eq(saasSubscriptions.id, sub.id));

      await tx
        .update(stores)
        .set({
          planTier: input.targetTier,
          updatedAt: now,
        })
        .where(eq(stores.id, store.id));

      if (input.targetTier !== "FREE") {
        const [{ invCount }] = await tx
          .select({ invCount: sql<number>`count(*)::int` })
          .from(saasBillingInvoices)
          .where(eq(saasBillingInvoices.storeId, store.id));

        const year = now.getUTCFullYear();
        const seq = String((invCount ?? 0) + 1).padStart(4, "0");
        const suffix = store.slug.slice(0, 4).toUpperCase();
        const invoiceNumber = `SAAS-${year}-${suffix}-${seq}`;
        const chargedMinor = eligibleForTrial ? 0 : cycleAmountMinor;

        await tx.insert(saasBillingInvoices).values({
          storeId: store.id,
          invoiceNumber,
          planTier: input.targetTier,
          billingInterval: input.billingInterval,
          amountMinor: chargedMinor,
          currencyCode: "USD",
          status: "PAID",
          billingProvider: input.billingProvider,
          paymentMethodLabel: paymentLabel,
          description: eligibleForTrial
            ? `Activación prueba gratuita 14 días · Plan ${planDef.name}`
            : `Suscripción Plan ${planDef.name} (${input.billingInterval === "YEARLY" ? "Anual 20% dto." : "Mensual"})`,
          periodStart: now,
          periodEnd,
          paidAt: now,
        });
      }

      await tx.insert(auditLogs).values({
        storeId: store.id,
        actorUserId: input.actorUserId,
        action: "SAAS_PLAN_CHANGED",
        entityType: "saas_subscriptions",
        entityId: sub.id,
        metadata: {
          previousTier: store.planTier,
          targetTier: input.targetTier,
          billingInterval: input.billingInterval,
          trialActivated: eligibleForTrial,
        },
      });

      await tx.insert(merchantNotifications).values({
        storeId: store.id,
        category: "ACCOUNT",
        title: eligibleForTrial
          ? `Prueba gratuita de 14 días activada · Plan ${planDef.name}`
          : `Plan actualizado a ${planDef.name}`,
        body: `Tus límites de catálogo y equipo ya operan bajo el nivel ${planDef.name}.`,
        actionHref: `/stores/${store.slug}/billing`,
      });
    });

    return this.getSubscriptionWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `CB-02` Schedules cancellation at period end (preserving paid days) or reactivates renewal.
   */
  async setCancelAtPeriodEnd(input: {
    actorUserId: string;
    storeSlug: string;
    cancelAtPeriodEnd: boolean;
  }): Promise<SubscriptionWorkspacePayload> {
    const { store } = await this.assertAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );
    const sub = await this.ensureSubscriptionRecord(store.id, store.planTier);

    if (sub.planTier === "FREE" && input.cancelAtPeriodEnd) {
      throw new DomainError(
        "CANNOT_CANCEL_FREE_PLAN",
        "El plan Free no tiene cobros recurrentes que cancelar.",
        400,
      );
    }

    await this.db
      .update(saasSubscriptions)
      .set({
        cancelAtPeriodEnd: input.cancelAtPeriodEnd,
        updatedAt: new Date(),
      })
      .where(eq(saasSubscriptions.id, sub.id));

    await this.db.insert(auditLogs).values({
      storeId: store.id,
      actorUserId: input.actorUserId,
      action: input.cancelAtPeriodEnd
        ? "SAAS_SUBSCRIPTION_CANCEL_SCHEDULED"
        : "SAAS_SUBSCRIPTION_REACTIVATED",
      entityType: "saas_subscriptions",
      entityId: sub.id,
      metadata: { cancelAtPeriodEnd: input.cancelAtPeriodEnd },
    });

    return this.getSubscriptionWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `#088` Adds a PCI-safe tokenized payment method (`brand` + `last4` + opaque token only).
   */
  async addPaymentMethod(input: {
    actorUserId: string;
    storeSlug: string;
    provider: SaasBillingProvider;
    holderName: string;
    brand: string;
    last4: string;
    expMonth: number;
    expYear: number;
    setAsDefault?: boolean;
  }): Promise<SubscriptionWorkspacePayload> {
    const { store } = await this.assertAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    const existing = await this.db
      .select()
      .from(saasPaymentMethods)
      .where(eq(saasPaymentMethods.storeId, store.id));

    const makeDefault = existing.length === 0 || Boolean(input.setAsDefault);

    await this.db.transaction(async (tx) => {
      if (makeDefault) {
        await tx
          .update(saasPaymentMethods)
          .set({ isDefault: false })
          .where(eq(saasPaymentMethods.storeId, store.id));
      }

      await tx.insert(saasPaymentMethods).values({
        storeId: store.id,
        provider: input.provider,
        brand: input.brand,
        last4: input.last4,
        expMonth: input.expMonth,
        expYear: input.expYear,
        holderName: input.holderName.trim(),
        providerToken: `pm_tok_${generateOpaqueToken(14).rawToken}`,
        isDefault: makeDefault,
      });

      await tx.insert(auditLogs).values({
        storeId: store.id,
        actorUserId: input.actorUserId,
        action: "SAAS_PAYMENT_METHOD_ADDED",
        entityType: "saas_payment_methods",
        entityId: store.id,
        metadata: { brand: input.brand, last4: input.last4 },
      });
    });

    return this.getSubscriptionWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  async setDefaultPaymentMethod(input: {
    actorUserId: string;
    storeSlug: string;
    methodId: string;
  }): Promise<SubscriptionWorkspacePayload> {
    const { store } = await this.assertAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    const [target] = await this.db
      .select()
      .from(saasPaymentMethods)
      .where(
        and(
          eq(saasPaymentMethods.id, input.methodId),
          eq(saasPaymentMethods.storeId, store.id),
        ),
      )
      .limit(1);

    if (!target) {
      throw new DomainError(
        "PAYMENT_METHOD_NOT_FOUND",
        "El medio de pago indicado no pertenece a esta tienda.",
        404,
      );
    }

    await this.db.transaction(async (tx) => {
      await tx
        .update(saasPaymentMethods)
        .set({ isDefault: false })
        .where(eq(saasPaymentMethods.storeId, store.id));

      await tx
        .update(saasPaymentMethods)
        .set({ isDefault: true })
        .where(eq(saasPaymentMethods.id, target.id));
    });

    return this.getSubscriptionWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  async removePaymentMethod(input: {
    actorUserId: string;
    storeSlug: string;
    methodId: string;
  }): Promise<SubscriptionWorkspacePayload> {
    const { store } = await this.assertAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    await this.db
      .delete(saasPaymentMethods)
      .where(
        and(
          eq(saasPaymentMethods.id, input.methodId),
          eq(saasPaymentMethods.storeId, store.id),
        ),
      );

    const remaining = await this.db
      .select()
      .from(saasPaymentMethods)
      .where(eq(saasPaymentMethods.storeId, store.id))
      .orderBy(desc(saasPaymentMethods.createdAt));

    if (remaining.length > 0 && !remaining.some((m) => m.isDefault)) {
      await this.db
        .update(saasPaymentMethods)
        .set({ isDefault: true })
        .where(eq(saasPaymentMethods.id, remaining[0]!.id));
    }

    return this.getSubscriptionWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `#087` Pays / regularizes a `PAST_DUE` SaaS invoice and restores subscription to `ACTIVE`.
   */
  async retryPastDueInvoice(input: {
    actorUserId: string;
    storeSlug: string;
    invoiceId: string;
  }): Promise<SubscriptionWorkspacePayload> {
    const { store } = await this.assertAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    const [invoice] = await this.db
      .select()
      .from(saasBillingInvoices)
      .where(
        and(
          eq(saasBillingInvoices.id, input.invoiceId),
          eq(saasBillingInvoices.storeId, store.id),
        ),
      )
      .limit(1);

    if (!invoice) {
      throw new DomainError(
        "INVOICE_NOT_FOUND",
        "La factura indicada no existe en este comercio.",
        404,
      );
    }

    const now = new Date();
    await this.db.transaction(async (tx) => {
      await tx
        .update(saasBillingInvoices)
        .set({
          status: "PAID",
          paidAt: now,
        })
        .where(eq(saasBillingInvoices.id, invoice.id));

      await tx
        .update(saasSubscriptions)
        .set({
          status: "ACTIVE",
          gracePeriodEndsAt: null,
          updatedAt: now,
        })
        .where(eq(saasSubscriptions.storeId, store.id));

      await tx.insert(auditLogs).values({
        storeId: store.id,
        actorUserId: input.actorUserId,
        action: "SAAS_PAST_DUE_INVOICE_PAID",
        entityType: "saas_billing_invoices",
        entityId: invoice.id,
        metadata: { invoiceNumber: invoice.invoiceNumber },
      });
    });

    return this.getSubscriptionWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `RF-02` / `RNF-01` Idempotent Recurring Billing Webhook Handler (`PAST_DUE` grace period & renewals).
   */
  async processRecurringWebhook(input: {
    provider: SaasBillingProvider;
    providerEventId: string;
    storeSlug: string;
    eventType:
      | "INVOICE_PAYMENT_FAILED"
      | "INVOICE_PAYMENT_SUCCEEDED"
      | "SUBSCRIPTION_CANCELED";
  }): Promise<{ duplicate: boolean; status: SaasSubscriptionStatus }> {
    const [store] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.slug, input.storeSlug))
      .limit(1);

    if (!store) {
      throw new DomainError(
        "STORE_NOT_FOUND",
        "Comercio no encontrado para webhook de facturación.",
        404,
      );
    }

    const sub = await this.ensureSubscriptionRecord(store.id, store.planTier);

    return this.db.transaction(async (tx) => {
      const [already] = await tx
        .select()
        .from(saasBillingWebhookEvents)
        .where(
          and(
            eq(saasBillingWebhookEvents.provider, input.provider),
            eq(saasBillingWebhookEvents.providerEventId, input.providerEventId),
          ),
        )
        .limit(1);

      if (already) {
        return { duplicate: true, status: sub.status };
      }

      await tx.insert(saasBillingWebhookEvents).values({
        provider: input.provider,
        providerEventId: input.providerEventId,
        storeId: store.id,
      });

      const now = new Date();

      if (input.eventType === "INVOICE_PAYMENT_FAILED") {
        const graceEnds = new Date(now.getTime() + PAST_DUE_GRACE_DAYS * DAY_MS);
        await tx
          .update(saasSubscriptions)
          .set({
            status: "PAST_DUE",
            gracePeriodEndsAt: graceEnds,
            updatedAt: now,
          })
          .where(eq(saasSubscriptions.id, sub.id));

        const [{ invCount }] = await tx
          .select({ invCount: sql<number>`count(*)::int` })
          .from(saasBillingInvoices)
          .where(eq(saasBillingInvoices.storeId, store.id));

        const invoiceNumber = `SAAS-${now.getUTCFullYear()}-${store.slug.slice(0, 4).toUpperCase()}-PD${(invCount ?? 0) + 1}`;
        await tx.insert(saasBillingInvoices).values({
          storeId: store.id,
          invoiceNumber,
          planTier: sub.planTier,
          billingInterval: sub.billingInterval,
          amountMinor: sub.priceUsdMinor,
          currencyCode: "USD",
          status: "PAST_DUE",
          billingProvider: input.provider,
          paymentMethodLabel: "Cobro recurrente rechazado",
          description: `Renovación pendiente · Período de gracia ${PAST_DUE_GRACE_DAYS} días`,
          periodStart: now,
          periodEnd: sub.currentPeriodEnd,
        });

        await tx.insert(merchantNotifications).values({
          storeId: store.id,
          category: "ACCOUNT",
          title: "Cobro de suscripción pendiente (Período de gracia activo)",
          body: `Tu tienda sigue 100% operativa durante ${PAST_DUE_GRACE_DAYS} días mientras regularizas tu método de pago.`,
          actionHref: `/stores/${store.slug}/billing/invoices`,
        });

        return { duplicate: false, status: "PAST_DUE" as const };
      }

      if (input.eventType === "INVOICE_PAYMENT_SUCCEEDED") {
        const days = sub.billingInterval === "YEARLY" ? 365 : 30;
        const nextEnd = new Date(now.getTime() + days * DAY_MS);

        await tx
          .update(saasSubscriptions)
          .set({
            status: "ACTIVE",
            gracePeriodEndsAt: null,
            currentPeriodStart: now,
            currentPeriodEnd: nextEnd,
            updatedAt: now,
          })
          .where(eq(saasSubscriptions.id, sub.id));

        return { duplicate: false, status: "ACTIVE" as const };
      }

      // SUBSCRIPTION_CANCELED at period end expiration -> reverts cleanly to FREE without deleting store products
      await tx
        .update(saasSubscriptions)
        .set({
          planTier: "FREE",
          status: "CANCELED",
          priceUsdMinor: 0,
          cancelAtPeriodEnd: false,
          updatedAt: now,
        })
        .where(eq(saasSubscriptions.id, sub.id));

      await tx
        .update(stores)
        .set({ planTier: "FREE", updatedAt: now })
        .where(eq(stores.id, store.id));

      return { duplicate: false, status: "CANCELED" as const };
    });
  }
}
