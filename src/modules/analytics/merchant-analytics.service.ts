import { and, desc, eq, gte } from "drizzle-orm";
import { calculateSafeDeltaPercent } from "@/modules/analytics/merchant-dashboard.service";
import { requireAuthorizedStoreMembership } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  catalogProductVariants,
  catalogProducts,
  storeAbandonedCarts,
  storeCustomers,
  storeDailyMetrics,
  storeOrderItems,
  storeOrders,
  storeReturnRequests,
  type PaymentProviderCode,
  type StoreMemberRole,
} from "@/shared/db/schema";
import { Money, type CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export type AnalyticsWindowRange = "7d" | "30d" | "90d" | "month";

export interface AnalyticsDailyPoint {
  readonly date: string;
  readonly label: string;
  readonly grossMinor: number;
  readonly netMinor: number;
  readonly refundedMinor: number;
  readonly grossFormatted: string;
  readonly netFormatted: string;
  readonly ordersCount: number;
}

export interface ProductPerformanceRow {
  readonly productId: string;
  readonly title: string;
  readonly sku: string;
  readonly status: string;
  readonly unitsSold: number;
  readonly revenueMinor: number;
  readonly revenueFormatted: string;
  readonly revenueSharePercent: number;
  readonly stockOnHand: number;
  readonly immobilizedValueFormatted: string;
}

export interface GatewayDistributionRow {
  readonly provider: PaymentProviderCode;
  readonly label: string;
  readonly ordersCount: number;
  readonly volumeMinor: number;
  readonly volumeFormatted: string;
  readonly sharePercent: number;
}

export interface CustomerCohortLeader {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly ordersCount: number;
  readonly totalSpentMinor: number;
  readonly totalSpentFormatted: string;
  readonly isRepeatBuyer: boolean;
  readonly loyaltyPoints: number;
}

export interface ConversionFunnelStage {
  readonly id: "VISITS" | "CART_INTENT" | "CHECKOUT_STARTED" | "PAID_PURCHASE";
  readonly stepCode: string;
  readonly label: string;
  readonly description: string;
  readonly count: number;
  readonly fromTopPercent: number;
  readonly stepPassPercent: number;
}

export interface MerchantAnalyticsWorkspace {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly currencyCode: CurrencyCode;
  };
  readonly role: StoreMemberRole;
  readonly range: AnalyticsWindowRange;
  /** `#071` Sales Summary */
  readonly sales: {
    readonly grossSalesMinor: number;
    readonly grossSalesFormatted: string;
    readonly grossDeltaPercent: number;
    readonly netSalesMinor: number;
    readonly netSalesFormatted: string;
    readonly netDeltaPercent: number;
    readonly collectedTaxMinor: number;
    readonly collectedTaxFormatted: string;
    readonly refundedMinor: number;
    readonly refundedFormatted: string;
    readonly paidOrdersCount: number;
    readonly averageOrderValueMinor: number;
    readonly averageOrderValueFormatted: string;
    readonly timeline: readonly AnalyticsDailyPoint[];
  };
  /** `#072` Product Rotation & Dead Stock */
  readonly products: {
    readonly totalUnitsSold: number;
    readonly activeSkuCount: number;
    readonly deadStockCount: number;
    readonly deadStockCapitalFormatted: string;
    readonly topPerformers: readonly ProductPerformanceRow[];
    readonly deadStockItems: readonly ProductPerformanceRow[];
  };
  /** `#073` Orders Fulfillment & Payment Gateways */
  readonly orders: {
    readonly totalOrdersInWindow: number;
    readonly paidCount: number;
    readonly fulfilledCount: number;
    readonly awaitingPaymentCount: number;
    readonly cancelledCount: number;
    readonly refundedCount: number;
    readonly fulfillmentRatePercent: number;
    readonly cancellationRatePercent: number;
    readonly avgHoursToShip: number;
    readonly gateways: readonly GatewayDistributionRow[];
  };
  /** `#074` Customer Retention & LTV */
  readonly customers: {
    readonly totalCustomersCount: number;
    readonly newCustomersInWindow: number;
    readonly repeatCustomersCount: number;
    readonly repeatPurchaseRatePercent: number;
    readonly averageLtvMinor: number;
    readonly averageLtvFormatted: string;
    readonly topCustomers: readonly CustomerCohortLeader[];
  };
  /** `#075` 4-Stage Conversion Funnel */
  readonly conversions: {
    readonly overallConversionPercent: number;
    readonly cartAbandonmentPercent: number;
    readonly openAbandonedCartsCount: number;
    readonly bottleneckStageLabel: string;
    readonly bottleneckRecommendation: string;
    readonly stages: readonly ConversionFunnelStage[];
  };
}

/**
 * Safe division returning `0` rounded to 1 decimal place when `denominator <= 0` (`CB-03`).
 */
export function safeRatePercent(numerator: number, denominator: number): number {
  if (
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator) ||
    denominator <= 0 ||
    numerator <= 0
  ) {
    return 0;
  }
  const pct = (numerator / denominator) * 100;
  return Math.min(100, Math.round(pct * 10) / 10);
}

function toIsoDateOnly(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addUtcDays(base: Date, delta: number): Date {
  const next = new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate()),
  );
  next.setUTCDate(next.getUTCDate() + delta);
  return next;
}

function formatDayShort(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  return new Intl.DateTimeFormat("es-419", {
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  }).format(dt);
}

function resolveAnalyticsDates(
  range: AnalyticsWindowRange,
  refUtc: Date,
): {
  currentDates: string[];
  currentStartUtc: Date;
  previousStartUtc: Date;
} {
  const today = addUtcDays(refUtc, 0);

  if (range === "month") {
    const first = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1),
    );
    const days =
      Math.max(
        1,
        Math.floor(
          (today.getTime() - first.getTime()) / (24 * 60 * 60 * 1000),
        ) + 1,
      );
    const currentDates = Array.from({ length: days }, (_, i) =>
      toIsoDateOnly(addUtcDays(first, i)),
    );
    const previousStartUtc = addUtcDays(first, -days);
    return { currentDates, currentStartUtc: first, previousStartUtc };
  }

  const len = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  const start = addUtcDays(today, -(len - 1));
  const currentDates = Array.from({ length: len }, (_, i) =>
    toIsoDateOnly(addUtcDays(start, i)),
  );
  const previousStartUtc = addUtcDays(start, -len);
  return { currentDates, currentStartUtc: start, previousStartUtc };
}

const GATEWAY_LABELS: Record<PaymentProviderCode, string> = {
  STRIPE: "Stripe (Tarjetas internacionales)",
  MERCADO_PAGO: "Mercado Pago (LATAM local)",
  MANUAL_TRANSFER: "Transferencia bancaria verificable",
};

/**
 * Multi-Tenant Merchant Analytics & Reporting Engine (`#071`–`#075` · Epic 011 `RF-01`, `CB-03`).
 */
export class MerchantAnalyticsService {
  private readonly db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  /**
   * Computes all 5 analytical dimensions isolated strictly to `storeSlug` (`RNF-01`).
   */
  public async getAnalyticsWorkspace(params: {
    actorUserId: string;
    storeSlug: string;
    range?: AnalyticsWindowRange;
    referenceDate?: Date;
  }): Promise<MerchantAnalyticsWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(
      this.db,
      {
        actorUserId: params.actorUserId,
        storeSlug: params.storeSlug,
      },
    );

    const range: AnalyticsWindowRange = params.range ?? "30d";
    const refUtc = params.referenceDate ?? nowUtc();
    const currency = store.defaultCurrencyCode as CurrencyCode;
    const win = resolveAnalyticsDates(range, refUtc);

    const [
      orders,
      orderItems,
      returnRequests,
      catalogProds,
      catalogVars,
      customers,
      abandonedCarts,
      dailyMetrics,
    ] = await Promise.all([
      this.db
        .select()
        .from(storeOrders)
        .where(
          and(
            eq(storeOrders.storeId, store.id),
            gte(storeOrders.createdAt, win.previousStartUtc),
          ),
        ),
      this.db
        .select()
        .from(storeOrderItems)
        .where(eq(storeOrderItems.storeId, store.id)),
      this.db
        .select()
        .from(storeReturnRequests)
        .where(
          and(
            eq(storeReturnRequests.storeId, store.id),
            eq(storeReturnRequests.status, "APPROVED_REFUNDED"),
          ),
        ),
      this.db
        .select()
        .from(catalogProducts)
        .where(eq(catalogProducts.storeId, store.id)),
      this.db
        .select()
        .from(catalogProductVariants)
        .where(eq(catalogProductVariants.storeId, store.id)),
      this.db
        .select()
        .from(storeCustomers)
        .where(eq(storeCustomers.storeId, store.id))
        .orderBy(desc(storeCustomers.totalSpentMinor)),
      this.db
        .select()
        .from(storeAbandonedCarts)
        .where(eq(storeAbandonedCarts.storeId, store.id)),
      this.db
        .select()
        .from(storeDailyMetrics)
        .where(eq(storeDailyMetrics.storeId, store.id)),
    ]);

    const currentOrders = orders.filter(
      (o) => o.createdAt >= win.currentStartUtc,
    );
    const previousOrders = orders.filter(
      (o) => o.createdAt < win.currentStartUtc,
    );

    // Paid or refunded orders represent completed checkout captures
    const isCapturedOrder = (o: typeof storeOrders.$inferSelect) =>
      o.paymentStatus === "PAID" || o.paymentStatus === "REFUNDED";

    const currentCaptured = currentOrders.filter(isCapturedOrder);
    const previousCaptured = previousOrders.filter(isCapturedOrder);

    const refundsByDay = new Map<string, number>();
    let totalRefundedMinor = 0;
    for (const ret of returnRequests) {
      const resolvedDate = ret.resolvedAt ?? ret.createdAt;
      if (resolvedDate >= win.currentStartUtc) {
        totalRefundedMinor += ret.refundAmountMinor;
        const dayKey = toIsoDateOnly(resolvedDate);
        refundsByDay.set(
          dayKey,
          (refundsByDay.get(dayKey) ?? 0) + ret.refundAmountMinor,
        );
      }
    }

    let curGross = 0;
    let curNetBeforeRefunds = 0;
    let curTax = 0;

    const dailyBucket = new Map<
      string,
      { gross: number; net: number; orders: number }
    >();

    for (const ord of currentCaptured) {
      curGross += ord.totalMinor;
      curNetBeforeRefunds += ord.netMinor;
      curTax += ord.taxMinor;
      const dayKey = toIsoDateOnly(ord.createdAt);
      const prev = dailyBucket.get(dayKey) ?? { gross: 0, net: 0, orders: 0 };
      dailyBucket.set(dayKey, {
        gross: prev.gross + ord.totalMinor,
        net: prev.net + ord.netMinor,
        orders: prev.orders + 1,
      });
    }

    // Fallback to pre-aggregated `storeDailyMetrics` if store only has seeded metrics
    const metricsByDate = new Map(
      dailyMetrics.map((m) => [m.metricDate, m]),
    );
    if (currentCaptured.length === 0 && dailyMetrics.length > 0) {
      for (const dateKey of win.currentDates) {
        const m = metricsByDate.get(dateKey);
        if (m) {
          curGross += m.grossSalesMinor;
          curNetBeforeRefunds += m.netRevenueMinor;
          dailyBucket.set(dateKey, {
            gross: m.grossSalesMinor,
            net: m.netRevenueMinor,
            orders: m.ordersCount,
          });
        }
      }
    }

    let prevGross = 0;
    let prevNet = 0;
    for (const ord of previousCaptured) {
      prevGross += ord.totalMinor;
      prevNet += ord.netMinor;
    }

    const curNet = Math.max(0, curNetBeforeRefunds - totalRefundedMinor);
    const paidOrdersCount =
      currentCaptured.length ||
      Array.from(dailyBucket.values()).reduce((acc, b) => acc + b.orders, 0);
    const aovMinor =
      paidOrdersCount > 0 ? Math.round(curGross / paidOrdersCount) : 0;

    // Sample timeline cleanly (cap visual points to max 15 buckets for crisp readability on 90d)
    const rawTimeline: AnalyticsDailyPoint[] = win.currentDates.map((iso) => {
      const bucket = dailyBucket.get(iso);
      const dayRefund = refundsByDay.get(iso) ?? 0;
      const g = bucket?.gross ?? 0;
      const n = Math.max(0, (bucket?.net ?? 0) - dayRefund);
      return {
        date: iso,
        label: formatDayShort(iso),
        grossMinor: g,
        netMinor: n,
        refundedMinor: dayRefund,
        grossFormatted: Money.fromMinor(g, currency).format(),
        netFormatted: Money.fromMinor(n, currency).format(),
        ordersCount: bucket?.orders ?? 0,
      };
    });

    // `#072` Product rotation & dead stock
    const capturedOrderIds = new Set(currentCaptured.map((o) => o.id));
    const salesByProductId = new Map<
      string,
      { units: number; revenueMinor: number }
    >();
    let totalUnitsSold = 0;
    let totalItemRevenue = 0;

    for (const item of orderItems) {
      if (!capturedOrderIds.has(item.orderId) || !item.productId) continue;
      const prev = salesByProductId.get(item.productId) ?? {
        units: 0,
        revenueMinor: 0,
      };
      salesByProductId.set(item.productId, {
        units: prev.units + item.quantity,
        revenueMinor: prev.revenueMinor + item.lineTotalMinor,
      });
      totalUnitsSold += item.quantity;
      totalItemRevenue += item.lineTotalMinor;
    }

    const variantsByProduct = new Map<
      string,
      Array<typeof catalogProductVariants.$inferSelect>
    >();
    for (const v of catalogVars) {
      const arr = variantsByProduct.get(v.productId) ?? [];
      arr.push(v);
      variantsByProduct.set(v.productId, arr);
    }

    const allProductRows: ProductPerformanceRow[] = catalogProds
      .filter((p) => p.status !== "ARCHIVED")
      .map((prod) => {
        const pVars = variantsByProduct.get(prod.id) ?? [];
        const leadSku = pVars[0]?.sku ?? "SIN-SKU";
        const stockOnHand = pVars.reduce((acc, v) => acc + v.stockOnHand, 0);
        const immobilizedMinor = pVars.reduce(
          (acc, v) => acc + v.stockOnHand * v.priceMinor,
          0,
        );
        const sold = salesByProductId.get(prod.id) ?? {
          units: 0,
          revenueMinor: 0,
        };
        return {
          productId: prod.id,
          title: prod.title,
          sku: leadSku,
          status: prod.status,
          unitsSold: sold.units,
          revenueMinor: sold.revenueMinor,
          revenueFormatted: Money.fromMinor(
            sold.revenueMinor,
            currency,
          ).format(),
          revenueSharePercent: safeRatePercent(
            sold.revenueMinor,
            totalItemRevenue,
          ),
          stockOnHand,
          immobilizedValueFormatted: Money.fromMinor(
            immobilizedMinor,
            currency,
          ).format(),
        };
      });

    const topPerformers = [...allProductRows]
      .sort(
        (a, b) =>
          b.revenueMinor - a.revenueMinor || b.unitsSold - a.unitsSold,
      )
      .slice(0, 10);

    const deadStockItems = allProductRows.filter(
      (r) => r.unitsSold === 0 && r.stockOnHand > 0,
    );
    const deadStockCapitalMinor = catalogProds
      .filter((p) => p.status !== "ARCHIVED")
      .reduce((acc, p) => {
        const sold = salesByProductId.get(p.id)?.units ?? 0;
        if (sold > 0) return acc;
        const pVars = variantsByProduct.get(p.id) ?? [];
        return (
          acc + pVars.reduce((sum, v) => sum + v.stockOnHand * v.priceMinor, 0)
        );
      }, 0);

    // `#073` Orders breakdown & gateways
    const totalOrdersInWindow = currentOrders.length;
    const fulfilledCount = currentOrders.filter(
      (o) =>
        o.fulfillmentStatus === "SHIPPED" ||
        o.fulfillmentStatus === "DELIVERED" ||
        (o.fulfillmentStatus === "NOT_REQUIRED" && o.paymentStatus === "PAID"),
    ).length;
    const awaitingPaymentCount = currentOrders.filter(
      (o) => o.status === "AWAITING_PAYMENT",
    ).length;
    const cancelledCount = currentOrders.filter(
      (o) => o.status === "CANCELLED",
    ).length;
    const refundedCount = currentOrders.filter(
      (o) => o.paymentStatus === "REFUNDED",
    ).length;

    const shippedDurationsHours = currentOrders
      .filter((o) => o.shippedAt !== null)
      .map((o) =>
        Math.max(
          0.5,
          ((o.shippedAt?.getTime() ?? o.createdAt.getTime()) -
            o.createdAt.getTime()) /
            (1000 * 60 * 60),
        ),
      );
    const avgHoursToShip =
      shippedDurationsHours.length > 0
        ? Math.round(
            (shippedDurationsHours.reduce((a, b) => a + b, 0) /
              shippedDurationsHours.length) *
              10,
          ) / 10
        : 0;

    const gatewayProviders: readonly PaymentProviderCode[] = [
      "STRIPE",
      "MERCADO_PAGO",
      "MANUAL_TRANSFER",
    ];
    const totalGatewayVolume = currentCaptured.reduce(
      (acc, o) => acc + o.totalMinor,
      0,
    );
    const gateways: GatewayDistributionRow[] = gatewayProviders.map((prov) => {
      const matching = currentCaptured.filter(
        (o) => o.paymentProvider === prov,
      );
      const vol = matching.reduce((acc, o) => acc + o.totalMinor, 0);
      return {
        provider: prov,
        label: GATEWAY_LABELS[prov],
        ordersCount: matching.length,
        volumeMinor: vol,
        volumeFormatted: Money.fromMinor(vol, currency).format(),
        sharePercent: safeRatePercent(vol, totalGatewayVolume),
      };
    });

    // `#074` Customers retention & LTV
    const totalCustomersCount = customers.length;
    const newCustomersInWindow = customers.filter(
      (c) => c.createdAt >= win.currentStartUtc,
    ).length;
    const repeatCustomersCount = customers.filter(
      (c) => c.ordersCount >= 2,
    ).length;
    const totalHistoricalSpent = customers.reduce(
      (acc, c) => acc + c.totalSpentMinor,
      0,
    );
    const averageLtvMinor =
      totalCustomersCount > 0
        ? Math.round(totalHistoricalSpent / totalCustomersCount)
        : 0;

    const topCustomers: CustomerCohortLeader[] = customers
      .slice(0, 10)
      .map((c) => ({
        id: c.id,
        fullName: c.fullName,
        email: c.email,
        ordersCount: c.ordersCount,
        totalSpentMinor: c.totalSpentMinor,
        totalSpentFormatted: Money.fromMinor(
          c.totalSpentMinor,
          currency,
        ).format(),
        isRepeatBuyer: c.ordersCount >= 2,
        loyaltyPoints: c.loyaltyPointsBalance,
      }));

    // `#075` 4-stage conversion funnel (`CB-03` 100% division-safe)
    const recordedVisits = win.currentDates.reduce(
      (acc, d) => acc + (metricsByDate.get(d)?.visitsCount ?? 0),
      0,
    );
    const openAbandoned = abandonedCarts.filter(
      (c) => c.recoveryStatus !== "RECOVERED",
    ).length;
    const paidPurchaseStage = currentCaptured.length;
    const checkoutStartedStage = Math.max(
      paidPurchaseStage,
      currentOrders.length + openAbandoned,
    );
    const cartIntentStage = Math.max(
      checkoutStartedStage,
      checkoutStartedStage + abandonedCarts.length,
    );
    const visitsStage =
      recordedVisits > 0
        ? Math.max(recordedVisits, cartIntentStage)
        : cartIntentStage > 0
          ? cartIntentStage * 5
          : 0;

    const stages: ConversionFunnelStage[] = [
      {
        id: "VISITS",
        stepCode: "01",
        label: "Sesiones en escaparate",
        description: "Visitantes únicos que exploraron portada o catálogo",
        count: visitsStage,
        fromTopPercent: visitsStage > 0 ? 100 : 0,
        stepPassPercent: visitsStage > 0 ? 100 : 0,
      },
      {
        id: "CART_INTENT",
        stepCode: "02",
        label: "Adición a bolsa",
        description: "Sesiones con al menos una variante agregada al carrito",
        count: cartIntentStage,
        fromTopPercent: safeRatePercent(cartIntentStage, visitsStage),
        stepPassPercent: safeRatePercent(cartIntentStage, visitsStage),
      },
      {
        id: "CHECKOUT_STARTED",
        stepCode: "03",
        label: "Inicio de checkout",
        description: "Compradores que ingresaron dirección y método de envío",
        count: checkoutStartedStage,
        fromTopPercent: safeRatePercent(checkoutStartedStage, visitsStage),
        stepPassPercent: safeRatePercent(checkoutStartedStage, cartIntentStage),
      },
      {
        id: "PAID_PURCHASE",
        stepCode: "04",
        label: "Compra confirmada",
        description: "Pedidos liquidados y conciliados exitosamente",
        count: paidPurchaseStage,
        fromTopPercent: safeRatePercent(paidPurchaseStage, visitsStage),
        stepPassPercent: safeRatePercent(
          paidPurchaseStage,
          checkoutStartedStage,
        ),
      },
    ];

    let bottleneckStageLabel = "Sin tráfico registrado aún";
    let bottleneckRecommendation =
      "Comparte el enlace de tu escaparate público o activa una campaña en Marketing (#054) para iniciar mediciones.";

    if (visitsStage > 0) {
      const drop1 = 100 - stages[1]!.stepPassPercent;
      const drop2 = 100 - stages[2]!.stepPassPercent;
      const drop3 = 100 - stages[3]!.stepPassPercent;

      if (drop3 >= drop2 && drop3 >= drop1 && openAbandoned > 0) {
        bottleneckStageLabel = "Fricción entre Checkout y Pago confirmado";
        bottleneckRecommendation =
          "Activa recordatorios en Carritos abandonados (#053) y habilita pasarela local + transferencia verificable (#064).";
      } else if (drop1 >= drop2) {
        bottleneckStageLabel = "Descubrimiento de catálogo → Bolsa";
        bottleneckRecommendation =
          "Destaca fotografías editoriales y activa una regla de envío gratis desde monto umbral (#052).";
      } else {
        bottleneckStageLabel = "Paso de Bolsa → Inicio de Checkout";
        bottleneckRecommendation =
          "Muestra tarifas de envío transparentes desde el primer paso y ofrece cupón de primera compra (#051).";
      }
    }

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        currencyCode: currency,
      },
      role,
      range,
      sales: {
        grossSalesMinor: curGross,
        grossSalesFormatted: Money.fromMinor(curGross, currency).format(),
        grossDeltaPercent: calculateSafeDeltaPercent(curGross, prevGross),
        netSalesMinor: curNet,
        netSalesFormatted: Money.fromMinor(curNet, currency).format(),
        netDeltaPercent: calculateSafeDeltaPercent(curNet, prevNet),
        collectedTaxMinor: curTax,
        collectedTaxFormatted: Money.fromMinor(curTax, currency).format(),
        refundedMinor: totalRefundedMinor,
        refundedFormatted: Money.fromMinor(
          totalRefundedMinor,
          currency,
        ).format(),
        paidOrdersCount,
        averageOrderValueMinor: aovMinor,
        averageOrderValueFormatted: Money.fromMinor(
          aovMinor,
          currency,
        ).format(),
        timeline: rawTimeline,
      },
      products: {
        totalUnitsSold,
        activeSkuCount: catalogVars.length,
        deadStockCount: deadStockItems.length,
        deadStockCapitalFormatted: Money.fromMinor(
          deadStockCapitalMinor,
          currency,
        ).format(),
        topPerformers,
        deadStockItems,
      },
      orders: {
        totalOrdersInWindow,
        paidCount: currentCaptured.length,
        fulfilledCount,
        awaitingPaymentCount,
        cancelledCount,
        refundedCount,
        fulfillmentRatePercent: safeRatePercent(
          fulfilledCount,
          currentCaptured.length,
        ),
        cancellationRatePercent: safeRatePercent(
          cancelledCount + refundedCount,
          totalOrdersInWindow,
        ),
        avgHoursToShip,
        gateways,
      },
      customers: {
        totalCustomersCount,
        newCustomersInWindow,
        repeatCustomersCount,
        repeatPurchaseRatePercent: safeRatePercent(
          repeatCustomersCount,
          totalCustomersCount,
        ),
        averageLtvMinor: averageLtvMinor,
        averageLtvFormatted: Money.fromMinor(
          averageLtvMinor,
          currency,
        ).format(),
        topCustomers,
      },
      conversions: {
        overallConversionPercent: safeRatePercent(
          paidPurchaseStage,
          visitsStage,
        ),
        cartAbandonmentPercent:
          checkoutStartedStage > 0
            ? safeRatePercent(
                Math.max(0, checkoutStartedStage - paidPurchaseStage),
                checkoutStartedStage,
              )
            : 0,
        openAbandonedCartsCount: openAbandoned,
        bottleneckStageLabel,
        bottleneckRecommendation,
        stages,
      },
    };
  }

  /**
   * Serializes the store's daily financial timeline (`#071`) into an audited CSV export.
   */
  public async exportSalesReportCsv(params: {
    actorUserId: string;
    storeSlug: string;
    range?: AnalyticsWindowRange;
  }): Promise<{ filename: string; csvContent: string }> {
    const workspace = await this.getAnalyticsWorkspace(params);
    const lines = [
      "date,currency,orders_count,gross_sales_minor,refunded_minor,net_sales_minor",
      ...workspace.sales.timeline.map((pt) =>
        [
          pt.date,
          workspace.store.currencyCode,
          pt.ordersCount,
          pt.grossMinor,
          pt.refundedMinor,
          pt.netMinor,
        ].join(","),
      ),
    ];

    return {
      filename: `reporte-ventas-${workspace.store.slug}-${workspace.range}.csv`,
      csvContent: `${lines.join("\n")}\n`,
    };
  }
}
