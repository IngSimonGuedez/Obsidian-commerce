"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Download,
  Filter,
  Package,
  Repeat,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import type {
  AnalyticsDailyPoint,
  AnalyticsWindowRange,
  MerchantAnalyticsWorkspace,
} from "@/modules/analytics/merchant-analytics.service";
import { cn } from "@/shared/lib/cn";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";

type AnalyticsSectionKey =
  | "sales"
  | "products"
  | "orders"
  | "customers"
  | "conversions";

const ANALYTICS_TABS: ReadonlyArray<{
  readonly key: AnalyticsSectionKey;
  readonly label: string;
  readonly buildHref: (slug: string, range: AnalyticsWindowRange) => string;
}> = [
  {
    key: "sales",
    label: "Resumen de ventas",
    buildHref: (s, r) => `/stores/${s}/analytics/sales?range=${r}`,
  },
  {
    key: "products",
    label: "Productos",
    buildHref: (s, r) => `/stores/${s}/analytics/products?range=${r}`,
  },
  {
    key: "orders",
    label: "Pedidos y pagos",
    buildHref: (s, r) => `/stores/${s}/analytics/orders?range=${r}`,
  },
  {
    key: "customers",
    label: "Clientes y LTV",
    buildHref: (s, r) => `/stores/${s}/analytics/customers?range=${r}`,
  },
  {
    key: "conversions",
    label: "Conversiones",
    buildHref: (s, r) => `/stores/${s}/analytics/conversions?range=${r}`,
  },
];

const RANGE_OPTIONS: ReadonlyArray<{
  readonly key: AnalyticsWindowRange;
  readonly label: string;
}> = [
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "90d", label: "90D" },
  { key: "month", label: "Mes actual" },
];

function AnalyticsCommandHeader({
  storeSlug,
  storeName,
  currencyCode,
  activeTab,
  range,
  title,
  subtitle,
  basePath,
}: {
  storeSlug: string;
  storeName: string;
  currencyCode: string;
  activeTab: AnalyticsSectionKey;
  range: AnalyticsWindowRange;
  title: string;
  subtitle: string;
  basePath: string;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Dimensiones de analítica"
          className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1"
        >
          {ANALYTICS_TABS.map((tab) => {
            const isCurrent = tab.key === activeTab;
            return (
              <Link
                key={tab.key}
                href={tab.buildHref(storeSlug, range)}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "obsidian-pressable rounded-full px-3.5 py-1.5 text-[12px] transition-colors",
                  isCurrent
                    ? "bg-white text-[#171B1D] font-semibold"
                    : "text-[var(--text-header-muted)] hover:text-white font-medium",
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Ventana temporal"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1"
          >
            {RANGE_OPTIONS.map((opt) => {
              const selected = opt.key === range;
              return (
                <Link
                  key={opt.key}
                  href={`${basePath}?range=${opt.key}`}
                  className={cn(
                    "rounded-full px-3 py-1 font-mono-tech text-[11px] tabular-nums transition-colors",
                    selected
                      ? "bg-[#0787A4] text-white font-semibold"
                      : "text-[var(--text-header-muted)] hover:text-white",
                  )}
                >
                  {opt.label}
                </Link>
              );
            })}
          </div>

          <a
            href={`/api/stores/${storeSlug}/analytics/export?range=${range}`}
            className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12px] font-semibold text-[#171B1D] hover:bg-[#F1F4F5]"
          >
            <Download className="size-3.5 text-[#0787A4]" />
            <span>Exportar CSV</span>
          </a>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
            {title}
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
            {subtitle}
          </p>
        </div>
        <span className="font-mono-tech text-[11.5px] text-[var(--text-header-muted)] tabular-nums">
          {storeName} · Moneda base {currencyCode}
        </span>
      </div>
    </div>
  );
}

/**
 * Clean dual-line vector revenue chart (`DESIGN.md` — 2.5px Teal net curve + hollow white markers).
 */
function RevenueTimelineSvg({
  points,
}: {
  points: readonly AnalyticsDailyPoint[];
}) {
  const displayPoints =
    points.length > 24
      ? points.filter(
          (_, idx) => idx % Math.ceil(points.length / 18) === 0 || idx === points.length - 1,
        )
      : points;

  const safe =
    displayPoints.length >= 2
      ? displayPoints
      : [
          {
            date: "2026-12-13",
            label: "13 dic",
            grossMinor: 0,
            netMinor: 0,
            refundedMinor: 0,
            grossFormatted: "0",
            netFormatted: "0",
            ordersCount: 0,
          },
          {
            date: "2026-12-14",
            label: "14 dic",
            grossMinor: 0,
            netMinor: 0,
            refundedMinor: 0,
            grossFormatted: "0",
            netFormatted: "0",
            ordersCount: 0,
          },
        ];

  const maxVal = Math.max(
    1,
    ...safe.map((p) => Math.max(p.grossMinor, p.netMinor, p.refundedMinor)),
  );
  const width = 760;
  const height = 210;
  const padX = 24;
  const padY = 22;

  const toCoords = (selector: (p: (typeof safe)[number]) => number) =>
    safe.map((pt, i) => ({
      x: padX + (i / Math.max(1, safe.length - 1)) * (width - padX * 2),
      y:
        height -
        padY -
        (selector(pt) / maxVal) * (height - padY * 2),
      pt,
    }));

  const netCoords = toCoords((p) => p.netMinor);
  const refundCoords = toCoords((p) => p.refundedMinor);

  const buildPath = (coords: ReadonlyArray<{ x: number; y: number }>) =>
    coords
      .map(
        (c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`,
      )
      .join(" ");

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[210px] w-full min-w-[540px]"
        role="img"
        aria-label="Evolución diaria de ingresos netos y reembolsos"
      >
        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - padY - ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="var(--border-subtle)"
              strokeWidth="1"
            />
          );
        })}

        <path
          d={buildPath(refundCoords)}
          fill="none"
          stroke="var(--accent-coral)"
          strokeWidth="2"
          strokeDasharray="4 4"
        />

        <path
          d={buildPath(netCoords)}
          fill="none"
          stroke="var(--accent-teal)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {netCoords.map((c) => (
          <circle
            key={c.pt.date}
            cx={c.x}
            cy={c.y}
            r="3.5"
            fill="var(--bg-card)"
            stroke="var(--accent-teal)"
            strokeWidth="2"
          />
        ))}
      </svg>
      <div className="mt-2 flex items-center justify-between px-2 font-mono-tech text-[11px] text-[var(--text-muted)] tabular-nums">
        <span>{safe[0]?.label}</span>
        <span>{safe[Math.floor(safe.length / 2)]?.label}</span>
        <span>{safe[safe.length - 1]?.label}</span>
      </div>
    </div>
  );
}

/**
 * `#071` Sales Summary Report (`/stores/[storeSlug]/analytics/sales`).
 */
export function SalesAnalyticsView({
  data,
}: {
  data: MerchantAnalyticsWorkspace;
}) {
  const { store, sales, range } = data;
  const spark = sales.timeline.slice(-7).map((p) => p.netMinor);

  return (
    <SplitPageFrame
      headerContent={
        <AnalyticsCommandHeader
          storeSlug={store.slug}
          storeName={store.name}
          currencyCode={store.currencyCode}
          activeTab="sales"
          range={range}
          title="Resumen financiero de ventas"
          subtitle="Ingresos brutos, deducción de reembolsos, recaudación tributaria y evolución diaria."
          basePath={`/stores/${store.slug}/analytics/sales`}
        />
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="Ingresos netos"
            value={sales.netSalesFormatted}
            deltaText={`${sales.netDeltaPercent >= 0 ? "+" : ""}${sales.netDeltaPercent}% vs periodo previo`}
            trend={sales.netDeltaPercent < 0 ? "negative" : "positive"}
            icon={<TrendingUp className="size-5" />}
            iconTone="teal"
            sparkline={spark}
          />
          <SplitKpiCard
            label="Ventas brutas"
            value={sales.grossSalesFormatted}
            deltaText={`${sales.paidOrdersCount} pedidos liquidados`}
            trend="positive"
            icon={<BarChart3 className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="Ticket promedio (AOV)"
            value={sales.averageOrderValueFormatted}
            deltaText="Promedio por orden pagada"
            trend="neutral"
            icon={<ShoppingBag className="size-5" />}
            iconTone="peach"
          />
          <SplitKpiCard
            label="Reembolsos e impuestos"
            value={sales.refundedFormatted}
            deltaText={`Impuestos: ${sales.collectedTaxFormatted}`}
            trend={sales.refundedMinor > 0 ? "negative" : "neutral"}
            icon={<CreditCard className="size-5" />}
            iconTone="coral"
          />
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card p-6 lg:col-span-8 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                Curva de ingresos netos vs reembolsos
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                Importes expresados en {store.currencyCode} descontando devoluciones aprobadas.
              </p>
            </div>
            <div className="flex items-center gap-4 text-[12px] font-medium">
              <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
                <span className="size-2.5 rounded-full bg-[var(--accent-teal)]" />
                Ingresos netos
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <span className="size-2.5 rounded-full bg-[var(--accent-coral)]" />
                Reembolsos
              </span>
            </div>
          </div>

          <RevenueTimelineSvg points={sales.timeline} />
        </section>

        <section className="split-card p-6 lg:col-span-4 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Conciliación contable
            </h2>
            <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
              Resumen consolidado de la ventana activa ({range.toUpperCase()}).
            </p>

            <dl className="mt-5 divide-y divide-[var(--border-subtle)] text-[13px]">
              <div className="flex items-center justify-between py-3">
                <dt className="text-[var(--text-secondary)]">Facturación bruta</dt>
                <dd className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {sales.grossSalesFormatted}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[var(--text-secondary)]">Impuestos recaudados</dt>
                <dd className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {sales.collectedTaxFormatted}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[var(--text-secondary)]">Devoluciones liquidadas</dt>
                <dd className="font-semibold text-[var(--accent-coral-text)] tabular-nums">
                  -{sales.refundedFormatted}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="font-bold text-[var(--text-primary)]">Resultado neto</dt>
                <dd className="text-[15px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                  {sales.netSalesFormatted}
                </dd>
              </div>
            </dl>
          </div>

          <Link
            href={`/stores/${store.slug}/orders?filter=receipts`}
            className="obsidian-pressable inline-flex min-h-10 items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 text-[12.5px] font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <span>Revisar comprobantes emitidos</span>
            <ArrowRight className="size-4 text-[var(--accent-teal)]" />
          </Link>
        </section>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#072` Product Rotation & Dead Stock Report (`/stores/[storeSlug]/analytics/products`).
 */
export function ProductsAnalyticsView({
  data,
}: {
  data: MerchantAnalyticsWorkspace;
}) {
  const { store, products, range } = data;

  return (
    <SplitPageFrame
      headerContent={
        <AnalyticsCommandHeader
          storeSlug={store.slug}
          storeName={store.name}
          currencyCode={store.currencyCode}
          activeTab="products"
          range={range}
          title="Rotación de catálogo y stock inmovilizado"
          subtitle="Identifica las referencias que lideran tu facturación y el inventario activo sin movimiento."
          basePath={`/stores/${store.slug}/analytics/products`}
        />
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="Unidades vendidas"
            value={String(products.totalUnitsSold)}
            deltaText="En pedidos confirmados"
            trend="positive"
            icon={<Package className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="SKUs monitoreados"
            value={String(products.activeSkuCount)}
            deltaText="Variantes en catálogo"
            trend="neutral"
            icon={<BarChart3 className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="Piezas sin rotación"
            value={String(products.deadStockCount)}
            deltaText="0 ventas con stock disponible"
            trend={products.deadStockCount > 0 ? "negative" : "positive"}
            icon={<AlertTriangle className="size-5" />}
            iconTone="coral"
          />
          <SplitKpiCard
            label="Capital inmovilizado"
            value={products.deadStockCapitalFormatted}
            deltaText="Valor a precio de lista"
            trend="neutral"
            icon={<ShoppingBag className="size-5" />}
            iconTone="peach"
          />
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card p-6 lg:col-span-7">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Ranking de ingresos por pieza
          </h2>
          <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
            Participación porcentual sobre la venta total de productos del periodo.
          </p>

          {products.topPerformers.length === 0 ? (
            <p className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5 text-[13px] text-[var(--text-secondary)]">
              Aún no hay referencias en catálogo para analizar rotación.
            </p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                    <th className="pb-3 pr-4">Pieza / SKU</th>
                    <th className="pb-3 px-3 text-right">Unidades</th>
                    <th className="pb-3 px-3 text-right">Ingresos</th>
                    <th className="pb-3 pl-3 text-right">Stock actual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {products.topPerformers.map((item) => (
                    <tr key={item.productId}>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {item.title}
                        </p>
                        <p className="font-mono-tech text-[11px] text-[var(--text-muted)] tabular-nums">
                          {item.sku} · {item.revenueSharePercent}% de ventas
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold tabular-nums">
                        {item.unitsSold}
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold text-[var(--accent-teal-text)] tabular-nums">
                        {item.revenueFormatted}
                      </td>
                      <td className="py-3.5 pl-3 text-right font-mono-tech tabular-nums text-[var(--text-secondary)]">
                        {item.stockOnHand}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="split-card p-6 lg:col-span-5 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Inventario sin movimiento (Dead Stock)
            </h2>
            <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
              Piezas con existencias positivas y cero unidades vendidas en la ventana activa.
            </p>

            {products.deadStockItems.length === 0 ? (
              <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--accent-teal-soft)] p-4 text-[13px] text-[var(--text-primary)]">
                Todas tus referencias con inventario registraron rotación o no presentan stock retenido.
              </div>
            ) : (
              <ul className="mt-5 divide-y divide-[var(--border-subtle)]">
                {products.deadStockItems.slice(0, 6).map((item) => (
                  <li
                    key={item.productId}
                    className="flex items-center justify-between gap-3 py-3 text-[13px]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <p className="font-mono-tech text-[11px] text-[var(--text-muted)] tabular-nums">
                        {item.sku} · {item.stockOnHand} uds. en almacén
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold text-[var(--accent-coral-text)] tabular-nums">
                      {item.immobilizedValueFormatted}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href={`/stores/${store.slug}/marketing/promotions`}
            className="obsidian-pressable inline-flex min-h-10 items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 text-[12.5px] font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <span>Crear promoción para acelerar rotación</span>
            <ArrowRight className="size-4 text-[var(--accent-teal)]" />
          </Link>
        </section>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#073` Orders Fulfillment & Payment Gateways Report (`/stores/[storeSlug]/analytics/orders`).
 */
export function OrdersAnalyticsView({
  data,
}: {
  data: MerchantAnalyticsWorkspace;
}) {
  const { store, orders, range } = data;

  return (
    <SplitPageFrame
      headerContent={
        <AnalyticsCommandHeader
          storeSlug={store.slug}
          storeName={store.name}
          currencyCode={store.currencyCode}
          activeTab="orders"
          range={range}
          title="Cumplimiento de pedidos y métodos de pago"
          subtitle="Velocidad operativa de despacho, tasas de cancelación y volumen liquidado por pasarela."
          basePath={`/stores/${store.slug}/analytics/orders`}
        />
      }
      overlapContent={
        <div className="split-card-floating grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Pedidos del periodo
            </p>
            <p className="mt-1 text-[26px] font-bold tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
              {orders.totalOrdersInWindow}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Tasa de cumplimiento
            </p>
            <p className="mt-1 text-[26px] font-bold tracking-[-0.03em] text-[var(--accent-teal-text)] tabular-nums">
              {orders.fulfillmentRatePercent}%
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Cancelación / reembolso
            </p>
            <p className="mt-1 text-[26px] font-bold tracking-[-0.03em] text-[var(--accent-coral-text)] tabular-nums">
              {orders.cancellationRatePercent}%
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Tiempo medio despacho
            </p>
            <p className="mt-1 text-[26px] font-bold tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
              {orders.avgHoursToShip} h
            </p>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card p-6 lg:col-span-7">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Volumen procesado por pasarela de pago
          </h2>
          <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
            Participación de tarjetas internacionales, medios locales LATAM y transferencias.
          </p>

          <div className="mt-6 flex flex-col gap-5">
            {orders.gateways.map((gw) => (
              <div key={gw.provider} className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {gw.label}
                  </span>
                  <span className="font-mono-tech tabular-nums text-[var(--text-secondary)]">
                    {gw.volumeFormatted} · {gw.ordersCount} órdenes ({gw.sharePercent}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full bg-[var(--accent-teal)] transition-[width] duration-200"
                    style={{ width: `${Math.max(gw.ordersCount > 0 ? 4 : 0, gw.sharePercent)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="split-card p-6 lg:col-span-5">
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Estado operativo de órdenes
          </h2>
          <dl className="mt-4 divide-y divide-[var(--border-subtle)] text-[13px]">
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-secondary)]">Pagadas / confirmadas</dt>
              <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                {orders.paidCount}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-secondary)]">Despachadas o entregadas</dt>
              <dd className="font-semibold tabular-nums text-[var(--accent-teal-text)]">
                {orders.fulfilledCount}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-secondary)]">Esperando transferencia</dt>
              <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                {orders.awaitingPaymentCount}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-secondary)]">Canceladas o reembolsadas</dt>
              <dd className="font-semibold tabular-nums text-[var(--accent-coral-text)]">
                {orders.cancelledCount + orders.refundedCount}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#074` Customer Retention & LTV Report (`/stores/[storeSlug]/analytics/customers`).
 */
export function CustomersAnalyticsView({
  data,
}: {
  data: MerchantAnalyticsWorkspace;
}) {
  const { store, customers, range } = data;

  return (
    <SplitPageFrame
      headerContent={
        <AnalyticsCommandHeader
          storeSlug={store.slug}
          storeName={store.name}
          currencyCode={store.currencyCode}
          activeTab="customers"
          range={range}
          title="Retención de clientes y valor de vida (LTV)"
          subtitle="Equilibrio entre adquisición de nuevos compradores y recompra recurrente."
          basePath={`/stores/${store.slug}/analytics/customers`}
        />
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="Directorio total"
            value={String(customers.totalCustomersCount)}
            deltaText={`+${customers.newCustomersInWindow} nuevos en ventana`}
            trend="positive"
            icon={<Users className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="Tasa de recompra"
            value={`${customers.repeatPurchaseRatePercent}%`}
            deltaText={`${customers.repeatCustomersCount} compradores recurrentes`}
            trend="positive"
            icon={<Repeat className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="LTV promedio"
            value={customers.averageLtvFormatted}
            deltaText="Gasto histórico por cliente"
            trend="neutral"
            icon={<TrendingUp className="size-5" />}
            iconTone="peach"
          />
          <SplitKpiCard
            label="Nuevos en periodo"
            value={String(customers.newCustomersInWindow)}
            deltaText="Primera relación con la tienda"
            trend="positive"
            icon={<CheckCircle2 className="size-5" />}
            iconTone="teal"
          />
        </>
      }
    >
      <section className="split-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Cohorte de compradores con mayor LTV
            </h2>
            <p className="text-[12.5px] text-[var(--text-secondary)]">
              Clientes ordenados por gasto histórico acumulado exclusivamente en {store.name}.
            </p>
          </div>
          <Link
            href={`/stores/${store.slug}/customers/segments`}
            className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 text-[12px] font-semibold text-[var(--text-primary)]"
          >
            <span>Ver segmentos dinámicos</span>
            <ArrowRight className="size-3.5 text-[var(--accent-teal)]" />
          </Link>
        </div>

        {customers.topCustomers.length === 0 ? (
          <p className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5 text-[13px] text-[var(--text-secondary)]">
            Tu tienda aún no registra compradores históricos.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  <th className="pb-3 pr-4">Comprador</th>
                  <th className="pb-3 px-3">Relación</th>
                  <th className="pb-3 px-3 text-right">Órdenes</th>
                  <th className="pb-3 px-3 text-right">Puntos lealtad</th>
                  <th className="pb-3 pl-3 text-right">LTV acumulado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {customers.topCustomers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3.5 pr-4">
                      <Link
                        href={`/stores/${store.slug}/customers/${c.id}`}
                        className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-teal-text)]"
                      >
                        {c.fullName}
                      </Link>
                      <p className="text-[11.5px] text-[var(--text-muted)]">
                        {c.email}
                      </p>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          c.isRepeatBuyer
                            ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                            : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                        )}
                      >
                        {c.isRepeatBuyer ? "Recurrente" : "Primera compra"}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-semibold tabular-nums">
                      {c.ordersCount}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-tech tabular-nums text-[var(--text-secondary)]">
                      {c.loyaltyPoints} pts
                    </td>
                    <td className="py-3.5 pl-3 text-right font-bold text-[var(--accent-teal-text)] tabular-nums">
                      {c.totalSpentFormatted}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </SplitPageFrame>
  );
}

/**
 * `#075` 4-Stage Conversion Funnel Analysis (`/stores/[storeSlug]/analytics/conversions`).
 */
export function ConversionsAnalyticsView({
  data,
}: {
  data: MerchantAnalyticsWorkspace;
}) {
  const { store, conversions, range } = data;

  return (
    <SplitPageFrame
      headerContent={
        <AnalyticsCommandHeader
          storeSlug={store.slug}
          storeName={store.name}
          currencyCode={store.currencyCode}
          activeTab="conversions"
          range={range}
          title="Embudo de conversión del escaparate"
          subtitle="Trazabilidad etapa por etapa desde la visita inicial hasta el pago conciliado."
          basePath={`/stores/${store.slug}/analytics/conversions`}
        />
      }
      overlapContent={
        <div className="split-card-floating grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Conversión global a pago
            </p>
            <p className="mt-1 text-[28px] font-bold tracking-[-0.03em] text-[var(--accent-teal-text)] tabular-nums">
              {conversions.overallConversionPercent}%
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Abandono en checkout
            </p>
            <p className="mt-1 text-[28px] font-bold tracking-[-0.03em] text-[var(--accent-coral-text)] tabular-nums">
              {conversions.cartAbandonmentPercent}%
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Carritos abiertos recuperables
            </p>
            <p className="mt-1 text-[28px] font-bold tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
              {conversions.openAbandonedCartsCount}
            </p>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card p-6 lg:col-span-8 flex flex-col gap-5">
          <div>
            <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Progresión del comprador en 4 etapas
            </h2>
            <p className="text-[12.5px] text-[var(--text-secondary)]">
              Retención acumulada respecto al tráfico superior y tasa de avance respecto al paso inmediato anterior.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {conversions.stages.map((stage) => (
              <div
                key={stage.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="font-mono-tech text-[11.5px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                      {stage.stepCode}
                    </span>
                    <span className="ml-2 text-[14.5px] font-bold text-[var(--text-primary)]">
                      {stage.label}
                    </span>
                    <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                      {stage.description}
                    </p>
                  </div>

                  <div className="text-right tabular-nums">
                    <p className="text-[20px] font-bold text-[var(--text-primary)]">
                      {stage.count}
                    </p>
                    <p className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {stage.fromTopPercent}% del total · {stage.stepPassPercent}% avance etapa
                    </p>
                  </div>
                </div>

                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-teal)]"
                    style={{
                      width: `${stage.count > 0 ? Math.max(5, stage.fromTopPercent) : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="split-card p-6 lg:col-span-4 flex flex-col justify-between gap-5">
          <div>
            <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
              <Filter className="size-5" />
            </div>
            <h2 className="mt-4 text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Diagnóstico de fricción
            </h2>
            <p className="mt-2 text-[14px] font-semibold text-[var(--accent-teal-text)]">
              {conversions.bottleneckStageLabel}
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {conversions.bottleneckRecommendation}
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <Link
              href={`/stores/${store.slug}/marketing/abandoned-carts`}
              className="obsidian-pressable inline-flex min-h-10 items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 text-[12.5px] font-semibold text-[var(--text-primary)]"
            >
              <span>Recuperar carritos abandonados</span>
              <ArrowRight className="size-4 text-[var(--accent-teal)]" />
            </Link>
            <Link
              href={`/stores/${store.slug}/settings/payments`}
              className="obsidian-pressable inline-flex min-h-10 items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 text-[12.5px] font-semibold text-[var(--text-primary)]"
            >
              <span>Revisar métodos de pago</span>
              <ArrowRight className="size-4 text-[var(--accent-teal)]" />
            </Link>
          </div>
        </section>
      </div>
    </SplitPageFrame>
  );
}
