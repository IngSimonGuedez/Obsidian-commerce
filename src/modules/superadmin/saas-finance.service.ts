import { desc, eq } from "drizzle-orm";
import {
  formatUsdMinor,
  resolvePlanDefinition,
} from "@/modules/billing/plan-entitlements";
import { safeRatePercent } from "@/modules/analytics/merchant-analytics.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  saasBillingInvoices,
  saasBillingWebhookEvents,
  saasPlatformCoupons,
  saasSubscriptions,
  storeOrders,
  stores,
  users,
  type SaasBillingInterval,
  type SaasBillingProvider,
  type SaasInvoiceStatus,
  type SaasPlanTier,
} from "@/shared/db/schema";
import { DomainError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";

export interface SuperadminTransactionRow {
  readonly id: string;
  readonly invoiceNumber: string;
  readonly storeId: string;
  readonly storeSlug: string;
  readonly storeName: string;
  readonly planTier: SaasPlanTier;
  readonly billingInterval: SaasBillingInterval;
  readonly billingProvider: SaasBillingProvider;
  readonly status: SaasInvoiceStatus;
  readonly amountUsdMinor: number;
  readonly amountUsdFormatted: string;
  readonly paymentMethodLabel: string;
  readonly description: string;
  readonly paidAt: string | null;
  readonly createdAt: string;
}

export interface SuperadminWebhookEventRow {
  readonly id: string;
  readonly provider: SaasBillingProvider;
  readonly providerEventId: string;
  readonly storeSlug: string;
  readonly storeName: string;
  readonly processedAt: string;
}

export interface SuperadminTransactionsWorkspace {
  readonly summary: {
    readonly totalInvoicesCount: number;
    readonly paidInvoicesCount: number;
    readonly failedOrPastDueCount: number;
    readonly voidedCount: number;
    readonly collectedUsdMinor: number;
    readonly collectedUsdFormatted: string;
    readonly processedWebhooksCount: number;
  };
  readonly transactions: readonly SuperadminTransactionRow[];
  readonly webhookEvents: readonly SuperadminWebhookEventRow[];
}

export interface PlanTierRevenueBreakdown {
  readonly tier: SaasPlanTier;
  readonly label: string;
  readonly activeSubscriptionsCount: number;
  readonly trialingCount: number;
  readonly mrrUsdMinor: number;
  readonly mrrUsdFormatted: string;
  readonly shareOfMrrPercent: number;
}

export interface CurrencyGmvBreakdown {
  readonly currencyCode: CurrencyCode;
  readonly paidOrdersCount: number;
  readonly gmvMinor: number;
  readonly gmvFormatted: string;
}

export interface SuperadminFinanceReportsWorkspace {
  readonly kpis: {
    readonly netMrrUsdMinor: number;
    readonly netMrrUsdFormatted: string;
    readonly projectedArrUsdMinor: number;
    readonly projectedArrUsdFormatted: string;
    readonly arpuUsdMinor: number;
    readonly arpuUsdFormatted: string;
    readonly atRiskMrrUsdMinor: number;
    readonly atRiskMrrUsdFormatted: string;
    readonly paidSubscribersCount: number;
    readonly churnOrCancelingCount: number;
    readonly churnRatePercent: number;
    readonly collectedLifetimeUsdMinor: number;
    readonly collectedLifetimeUsdFormatted: string;
    readonly activeSaasCouponsCount: number;
  };
  readonly tierBreakdown: readonly PlanTierRevenueBreakdown[];
  readonly gmvByCurrency: readonly CurrencyGmvBreakdown[];
}

function computeMonthlyNormalizedUsdMinor(
  tier: SaasPlanTier,
  interval: SaasBillingInterval,
  priceUsdMinor: number,
): number {
  if (tier === "FREE") return 0;
  if (priceUsdMinor > 0) {
    return interval === "YEARLY"
      ? Math.round(priceUsdMinor / 12)
      : priceUsdMinor;
  }
  const def = resolvePlanDefinition(tier);
  return interval === "YEARLY"
    ? def.yearlyMonthlyEquivalentUsdMinor
    : def.monthlyUsdMinor;
}

/**
 * Superadmin SaaS Billing Transactions (`#123`) & Executive Financial Reports (`#137`) Service (`RF-05`).
 */
export class SaasFinanceReportsService {
  private readonly db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  private async assertSuperadmin(actorUserId: string): Promise<void> {
    const [actor] = await this.db
      .select({ platformRole: users.platformRole })
      .from(users)
      .where(eq(users.id, actorUserId))
      .limit(1);

    if (!actor || actor.platformRole !== "PLATFORM_SUPERADMIN") {
      throw new DomainError(
        "SUPERADMIN_REQUIRED",
        "Acceso reservado a cuentas con rol PLATFORM_SUPERADMIN.",
        403,
      );
    }
  }

  /**
   * `#123` Global SaaS Transactions, failed charge attempts & idempotent billing webhook logs.
   */
  public async getTransactionsWorkspace(
    actorUserId: string,
  ): Promise<SuperadminTransactionsWorkspace> {
    await this.assertSuperadmin(actorUserId);

    const [allStores, invoices, webhooks] = await Promise.all([
      this.db
        .select({ id: stores.id, slug: stores.slug, name: stores.name })
        .from(stores),
      this.db
        .select()
        .from(saasBillingInvoices)
        .orderBy(desc(saasBillingInvoices.createdAt)),
      this.db
        .select()
        .from(saasBillingWebhookEvents)
        .orderBy(desc(saasBillingWebhookEvents.processedAt))
        .limit(50),
    ]);

    const storeById = new Map(allStores.map((s) => [s.id, s]));

    let paidCount = 0;
    let pastDueCount = 0;
    let voidCount = 0;
    let collectedUsdMinor = 0;

    const transactions: SuperadminTransactionRow[] = invoices.map((inv) => {
      if (inv.status === "PAID") {
        paidCount += 1;
        collectedUsdMinor += inv.amountMinor;
      } else if (inv.status === "PAST_DUE") {
        pastDueCount += 1;
      } else {
        voidCount += 1;
      }
      const st = storeById.get(inv.storeId);
      return {
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        storeId: inv.storeId,
        storeSlug: st?.slug ?? "comercio-eliminado",
        storeName: st?.name ?? "Comercio eliminado",
        planTier: inv.planTier,
        billingInterval: inv.billingInterval,
        billingProvider: inv.billingProvider,
        status: inv.status,
        amountUsdMinor: inv.amountMinor,
        amountUsdFormatted: formatUsdMinor(inv.amountMinor),
        paymentMethodLabel: inv.paymentMethodLabel,
        description: inv.description,
        paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
        createdAt: inv.createdAt.toISOString(),
      };
    });

    const webhookEvents: SuperadminWebhookEventRow[] = webhooks.map((wh) => {
      const st = storeById.get(wh.storeId);
      return {
        id: wh.id,
        provider: wh.provider,
        providerEventId: wh.providerEventId,
        storeSlug: st?.slug ?? "comercio-eliminado",
        storeName: st?.name ?? "Comercio eliminado",
        processedAt: wh.processedAt.toISOString(),
      };
    });

    return {
      summary: {
        totalInvoicesCount: invoices.length,
        paidInvoicesCount: paidCount,
        failedOrPastDueCount: pastDueCount,
        voidedCount: voidCount,
        collectedUsdMinor,
        collectedUsdFormatted: formatUsdMinor(collectedUsdMinor),
        processedWebhooksCount: webhooks.length,
      },
      transactions,
      webhookEvents,
    };
  }

  /**
   * `#137` Consolidated SaaS Financial Intelligence: Net MRR, ARR, ARPU, At-Risk MRR, Churn & Multi-Currency GMV.
   */
  public async getFinanceReportsWorkspace(
    actorUserId: string,
  ): Promise<SuperadminFinanceReportsWorkspace> {
    await this.assertSuperadmin(actorUserId);

    const [allStores, subscriptions, invoices, orders, coupons] =
      await Promise.all([
        this.db.select().from(stores),
        this.db.select().from(saasSubscriptions),
        this.db.select().from(saasBillingInvoices),
        this.db.select().from(storeOrders),
        this.db.select().from(saasPlatformCoupons),
      ]);

    const subByStoreId = new Map(subscriptions.map((s) => [s.storeId, s]));

    const tiers: readonly SaasPlanTier[] = [
      "FREE",
      "STARTER",
      "PROFESSIONAL",
      "ENTERPRISE",
    ];
    const tierBuckets = new Map<
      SaasPlanTier,
      { activeCount: number; trialingCount: number; mrrMinor: number }
    >(tiers.map((t) => [t, { activeCount: 0, trialingCount: 0, mrrMinor: 0 }]));

    let netMrrUsdMinor = 0;
    let atRiskMrrUsdMinor = 0;
    let paidSubscribersCount = 0;
    let churnOrCancelingCount = 0;
    let totalTrackedPaidOrCanceled = 0;

    for (const store of allStores) {
      const sub = subByStoreId.get(store.id);
      const tier = sub?.planTier ?? store.planTier;
      const status = sub?.status ?? "ACTIVE";
      const interval = sub?.billingInterval ?? "MONTHLY";
      const monthlyUsd = computeMonthlyNormalizedUsdMinor(
        tier,
        interval,
        sub?.priceUsdMinor ?? 0,
      );

      const bucket = tierBuckets.get(tier)!;

      if (status === "CANCELED") {
        if (tier !== "FREE") {
          churnOrCancelingCount += 1;
          totalTrackedPaidOrCanceled += 1;
        }
        continue;
      }

      if (status === "TRIALING") {
        bucket.trialingCount += 1;
        continue;
      }

      bucket.activeCount += 1;
      bucket.mrrMinor += monthlyUsd;
      netMrrUsdMinor += monthlyUsd;

      if (tier !== "FREE") {
        paidSubscribersCount += 1;
        totalTrackedPaidOrCanceled += 1;
      }

      if (status === "PAST_DUE" || sub?.cancelAtPeriodEnd) {
        atRiskMrrUsdMinor += monthlyUsd;
        if (sub?.cancelAtPeriodEnd && tier !== "FREE") {
          churnOrCancelingCount += 1;
        }
      }
    }

    const projectedArrUsdMinor = netMrrUsdMinor * 12;
    const arpuUsdMinor =
      paidSubscribersCount > 0
        ? Math.round(netMrrUsdMinor / paidSubscribersCount)
        : 0;

    const collectedLifetimeUsdMinor = invoices
      .filter((i) => i.status === "PAID")
      .reduce((acc, i) => acc + i.amountMinor, 0);

    const tierBreakdown: PlanTierRevenueBreakdown[] = tiers.map((tier) => {
      const b = tierBuckets.get(tier)!;
      const def = resolvePlanDefinition(tier);
      return {
        tier,
        label: def.name,
        activeSubscriptionsCount: b.activeCount,
        trialingCount: b.trialingCount,
        mrrUsdMinor: b.mrrMinor,
        mrrUsdFormatted: formatUsdMinor(b.mrrMinor),
        shareOfMrrPercent: safeRatePercent(b.mrrMinor, netMrrUsdMinor),
      };
    });

    // Strictly separate GMV per ISO 4217 currency (`docs/constitution.md` §2.4 — never sum heterogeneous currencies)
    const gmvMap = new Map<CurrencyCode, { ordersCount: number; gmvMinor: number }>();
    for (const ord of orders) {
      if (ord.paymentStatus !== "PAID") continue;
      const cur = ord.currencyCode as CurrencyCode;
      const prev = gmvMap.get(cur) ?? { ordersCount: 0, gmvMinor: 0 };
      gmvMap.set(cur, {
        ordersCount: prev.ordersCount + 1,
        gmvMinor: prev.gmvMinor + ord.totalMinor,
      });
    }

    const gmvByCurrency: CurrencyGmvBreakdown[] = Array.from(gmvMap.entries())
      .map(([currencyCode, data]) => ({
        currencyCode,
        paidOrdersCount: data.ordersCount,
        gmvMinor: data.gmvMinor,
        gmvFormatted: Money.fromMinor(data.gmvMinor, currencyCode).format(),
      }))
      .sort((a, b) => b.paidOrdersCount - a.paidOrdersCount);

    return {
      kpis: {
        netMrrUsdMinor,
        netMrrUsdFormatted: formatUsdMinor(netMrrUsdMinor),
        projectedArrUsdMinor,
        projectedArrUsdFormatted: formatUsdMinor(projectedArrUsdMinor),
        arpuUsdMinor,
        arpuUsdFormatted: formatUsdMinor(arpuUsdMinor),
        atRiskMrrUsdMinor,
        atRiskMrrUsdFormatted: formatUsdMinor(atRiskMrrUsdMinor),
        paidSubscribersCount,
        churnOrCancelingCount,
        churnRatePercent: safeRatePercent(
          churnOrCancelingCount,
          totalTrackedPaidOrCanceled,
        ),
        collectedLifetimeUsdMinor,
        collectedLifetimeUsdFormatted: formatUsdMinor(collectedLifetimeUsdMinor),
        activeSaasCouponsCount: coupons.filter((c) => c.isActive).length,
      },
      tierBreakdown,
      gmvByCurrency,
    };
  }

  /**
   * Exports the SaaS tier revenue summary (`#137`) to CSV for executive financial reporting.
   */
  public async exportFinanceReportCsv(
    actorUserId: string,
  ): Promise<{ filename: string; csvContent: string }> {
    const workspace = await this.getFinanceReportsWorkspace(actorUserId);
    const lines = [
      "plan_tier,active_subscriptions,trialing_subscriptions,mrr_usd_minor,share_of_mrr_percent",
      ...workspace.tierBreakdown.map((row) =>
        [
          row.tier,
          row.activeSubscriptionsCount,
          row.trialingCount,
          row.mrrUsdMinor,
          row.shareOfMrrPercent,
        ].join(","),
      ),
    ];
    const stamp = new Date().toISOString().slice(0, 10);
    return {
      filename: `informe-financiero-saas-${stamp}.csv`,
      csvContent: `${lines.join("\n")}\n`,
    };
  }
}
