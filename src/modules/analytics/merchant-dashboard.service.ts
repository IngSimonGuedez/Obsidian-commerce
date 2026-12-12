import { and, eq, gte, lte } from "drizzle-orm";
import { requireAuthorizedStoreMembership } from "@/modules/tenants/onboarding.service";
import { StoreSettingsService } from "@/modules/tenants/store-settings.service";
import type { DatabaseClient } from "@/shared/db/client";
import { storeDailyMetrics, users } from "@/shared/db/schema";
import { Money, type CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export type DashboardDateRange = "today" | "7d" | "30d" | "month";

export interface DashboardSeriesPoint {
  readonly date: string;
  readonly label: string;
  readonly grossSalesMinor: number;
  readonly netRevenueMinor: number;
  readonly formattedGross: string;
  readonly ordersCount: number;
}

export interface ActivationChecklistItem {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly completed: boolean;
  readonly href: string;
}

export interface MerchantDashboardSnapshot {
  readonly range: DashboardDateRange;
  readonly currencyCode: CurrencyCode;
  readonly hasRecordedActivity: boolean;
  readonly kpis: {
    readonly grossSalesMinor: number;
    readonly grossSalesFormatted: string;
    readonly grossSalesDeltaPercent: number;
    readonly netRevenueMinor: number;
    readonly netRevenueFormatted: string;
    readonly netRevenueDeltaPercent: number;
    readonly ordersCount: number;
    readonly ordersDeltaPercent: number;
    readonly pendingOrdersCount: number;
    readonly newCustomersCount: number;
    readonly newCustomersDeltaPercent: number;
    readonly conversionRatePercent: number;
    readonly conversionDeltaPercent: number;
  };
  readonly series: readonly DashboardSeriesPoint[];
  readonly activationChecklist: readonly ActivationChecklistItem[];
}

function toIsoDateOnly(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addUtcDays(base: Date, deltaDays: number): Date {
  const next = new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate()),
  );
  next.setUTCDate(next.getUTCDate() + deltaDays);
  return next;
}

function formatShortSpanishDay(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  return new Intl.DateTimeFormat("es-419", {
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  }).format(dt);
}

/**
 * Computes percentage variation safely (`RF-01`), guaranteeing zero `NaN` or `Infinity`
 * when a store is brand new (`previous === 0`).
 */
export function calculateSafeDeltaPercent(
  currentValue: number,
  previousValue: number,
): number {
  if (!Number.isFinite(currentValue) || !Number.isFinite(previousValue)) {
    return 0;
  }
  if (previousValue === 0) {
    return currentValue > 0 ? 100 : 0;
  }
  return Math.round(((currentValue - previousValue) / previousValue) * 1000) / 10;
}

function resolveComparisonWindows(
  range: DashboardDateRange,
  referenceUtc: Date,
): {
  currentDates: string[];
  previousStart: string;
  previousEnd: string;
} {
  const todayUtc = addUtcDays(referenceUtc, 0);

  if (range === "today") {
    const todayStr = toIsoDateOnly(todayUtc);
    const yesterdayStr = toIsoDateOnly(addUtcDays(todayUtc, -1));
    return {
      currentDates: [todayStr],
      previousStart: yesterdayStr,
      previousEnd: yesterdayStr,
    };
  }

  if (range === "month") {
    const firstOfMonth = new Date(
      Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth(), 1),
    );
    const daysElapsed =
      Math.floor(
        (todayUtc.getTime() - firstOfMonth.getTime()) / (24 * 60 * 60 * 1000),
      ) + 1;
    const currentDates = Array.from({ length: daysElapsed }, (_, idx) =>
      toIsoDateOnly(addUtcDays(firstOfMonth, idx)),
    );
    const prevEnd = addUtcDays(firstOfMonth, -1);
    const prevStart = addUtcDays(prevEnd, -(daysElapsed - 1));
    return {
      currentDates,
      previousStart: toIsoDateOnly(prevStart),
      previousEnd: toIsoDateOnly(prevEnd),
    };
  }

  const windowLength = range === "7d" ? 7 : 30;
  const currentStart = addUtcDays(todayUtc, -(windowLength - 1));
  const currentDates = Array.from({ length: windowLength }, (_, idx) =>
    toIsoDateOnly(addUtcDays(currentStart, idx)),
  );
  const prevEnd = addUtcDays(currentStart, -1);
  const prevStart = addUtcDays(prevEnd, -(windowLength - 1));

  return {
    currentDates,
    previousStart: toIsoDateOnly(prevStart),
    previousEnd: toIsoDateOnly(prevEnd),
  };
}

/**
 * Executive Merchant Dashboard Service (`#028`).
 * Computes isolated tenant KPIs, comparative period deltas, and guided onboarding steps.
 */
export class MerchantDashboardService {
  private readonly db: DatabaseClient;
  private readonly settingsService: StoreSettingsService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.settingsService = new StoreSettingsService(db);
  }

  /**
   * Upserts a daily metric row for a specific store (`store_id` + `YYYY-MM-DD`).
   */
  public async recordDailySnapshot(params: {
    storeId: string;
    metricDate: string;
    grossSalesMinor: number;
    netRevenueMinor: number;
    ordersCount: number;
    pendingOrdersCount: number;
    newCustomersCount: number;
    visitsCount: number;
  }): Promise<void> {
    await this.db
      .insert(storeDailyMetrics)
      .values({
        storeId: params.storeId,
        metricDate: params.metricDate,
        grossSalesMinor: params.grossSalesMinor,
        netRevenueMinor: params.netRevenueMinor,
        ordersCount: params.ordersCount,
        pendingOrdersCount: params.pendingOrdersCount,
        newCustomersCount: params.newCustomersCount,
        visitsCount: params.visitsCount,
      })
      .onConflictDoUpdate({
        target: [storeDailyMetrics.storeId, storeDailyMetrics.metricDate],
        set: {
          grossSalesMinor: params.grossSalesMinor,
          netRevenueMinor: params.netRevenueMinor,
          ordersCount: params.ordersCount,
          pendingOrdersCount: params.pendingOrdersCount,
          newCustomersCount: params.newCustomersCount,
          visitsCount: params.visitsCount,
        },
      });
  }

  /**
   * Aggregates comparative KPIs and guided empty-state checklist strictly for `storeSlug`.
   */
  public async getDashboardSnapshot(params: {
    actorUserId: string;
    storeSlug: string;
    range?: DashboardDateRange;
    referenceDate?: Date;
  }): Promise<MerchantDashboardSnapshot> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const range = params.range ?? "30d";
    const refDate = params.referenceDate ?? nowUtc();
    const currency = store.defaultCurrencyCode as CurrencyCode;
    const windows = resolveComparisonWindows(range, refDate);

    const currentStart = windows.currentDates[0];
    const currentEnd = windows.currentDates[windows.currentDates.length - 1];

    const [rows, settingsBundle, actorRows] = await Promise.all([
      this.db
        .select()
        .from(storeDailyMetrics)
        .where(
          and(
            eq(storeDailyMetrics.storeId, store.id),
            gte(storeDailyMetrics.metricDate, windows.previousStart),
            lte(storeDailyMetrics.metricDate, currentEnd),
          ),
        ),
      this.settingsService.getSettings({
        actorUserId: params.actorUserId,
        storeSlug: store.slug,
      }),
      this.db
        .select({ emailVerifiedAt: users.emailVerifiedAt })
        .from(users)
        .where(eq(users.id, params.actorUserId))
        .limit(1),
    ]);

    const currentMap = new Map<string, typeof storeDailyMetrics.$inferSelect>();
    let prevGross = 0;
    let prevNet = 0;
    let prevOrders = 0;
    let prevCustomers = 0;
    let prevVisits = 0;

    for (const row of rows) {
      if (row.metricDate >= currentStart && row.metricDate <= currentEnd) {
        currentMap.set(row.metricDate, row);
      } else if (
        row.metricDate >= windows.previousStart &&
        row.metricDate <= windows.previousEnd
      ) {
        prevGross += row.grossSalesMinor;
        prevNet += row.netRevenueMinor;
        prevOrders += row.ordersCount;
        prevCustomers += row.newCustomersCount;
        prevVisits += row.visitsCount;
      }
    }

    let curGross = 0;
    let curNet = 0;
    let curOrders = 0;
    let curPending = 0;
    let curCustomers = 0;
    let curVisits = 0;

    const series: DashboardSeriesPoint[] = windows.currentDates.map((isoDate) => {
      const match = currentMap.get(isoDate);
      const gross = match?.grossSalesMinor ?? 0;
      const net = match?.netRevenueMinor ?? 0;
      const orders = match?.ordersCount ?? 0;

      curGross += gross;
      curNet += net;
      curOrders += orders;
      curPending += match?.pendingOrdersCount ?? 0;
      curCustomers += match?.newCustomersCount ?? 0;
      curVisits += match?.visitsCount ?? 0;

      return {
        date: isoDate,
        label: formatShortSpanishDay(isoDate),
        grossSalesMinor: gross,
        netRevenueMinor: net,
        formattedGross: Money.fromMinor(gross, currency).format(),
        ordersCount: orders,
      };
    });

    const curConversion =
      curVisits > 0 ? Math.round((curOrders / curVisits) * 1000) / 10 : 0;
    const prevConversion =
      prevVisits > 0 ? Math.round((prevOrders / prevVisits) * 1000) / 10 : 0;

    const emailVerified = actorRows[0]?.emailVerifiedAt !== null;
    const fiscalConfigured = Boolean(
      settingsBundle.settings.legalName.trim() &&
        settingsBundle.settings.taxId.trim(),
    );
    const taxConfigured =
      settingsBundle.settings.taxRateBasisPoints > 0 ||
      store.countryCode === "US";

    const activationChecklist: ActivationChecklistItem[] = [
      {
        id: "verify-email",
        title: "Confirmar identidad de correo del titular",
        description:
          "Habilita la publicación pública del escaparate y las alertas críticas.",
        completed: emailVerified,
        href: `/stores/${store.slug}/account/profile`,
      },
      {
        id: "fiscal-profile",
        title: "Registrar razón social e identificación tributaria",
        description:
          "Define tu NIT, RFC, RUC o RUT para comprobantes y facturación comercial.",
        completed: fiscalConfigured,
        href: `/stores/${store.slug}/settings/general`,
      },
      {
        id: "tax-rule",
        title: `Validar regla jurisdiccional (${settingsBundle.settings.taxLabel})`,
        description:
          "Confirma si tus precios publicados incluyen impuestos o los adicionan al pagar.",
        completed: taxConfigured,
        href: `/stores/${store.slug}/settings/taxes`,
      },
      {
        id: "publish-store",
        title: "Publicar tienda en estado activo",
        description: `Abre el acceso público en ${store.slug}.localhost:3000.`,
        completed: store.status === "ACTIVE",
        href: `/stores/${store.slug}`,
      },
    ];

    return {
      range,
      currencyCode: currency,
      hasRecordedActivity: rows.length > 0 && (curOrders > 0 || curGross > 0),
      kpis: {
        grossSalesMinor: curGross,
        grossSalesFormatted: Money.fromMinor(curGross, currency).format(),
        grossSalesDeltaPercent: calculateSafeDeltaPercent(curGross, prevGross),
        netRevenueMinor: curNet,
        netRevenueFormatted: Money.fromMinor(curNet, currency).format(),
        netRevenueDeltaPercent: calculateSafeDeltaPercent(curNet, prevNet),
        ordersCount: curOrders,
        ordersDeltaPercent: calculateSafeDeltaPercent(curOrders, prevOrders),
        pendingOrdersCount: curPending,
        newCustomersCount: curCustomers,
        newCustomersDeltaPercent: calculateSafeDeltaPercent(
          curCustomers,
          prevCustomers,
        ),
        conversionRatePercent: curConversion,
        conversionDeltaPercent: calculateSafeDeltaPercent(
          curConversion,
          prevConversion,
        ),
      },
      series,
      activationChecklist,
    };
  }
}
