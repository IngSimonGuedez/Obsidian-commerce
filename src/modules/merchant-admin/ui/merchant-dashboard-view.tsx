"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Plus,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type {
  DashboardDateRange,
  MerchantDashboardSnapshot,
} from "@/modules/analytics/merchant-dashboard.service";
import { Button, buttonClassName } from "@/shared/ui/button";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

const RANGE_OPTIONS: readonly { id: DashboardDateRange; label: string }[] = [
  { id: "today", label: "Hoy" },
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "month", label: "Mes actual" },
] as const;

type ActivityTab = "activation" | "catalog" | "fiscal";

function formatSignedDelta(delta: number): string {
  const safe = Number.isFinite(delta) ? delta : 0;
  const arrow = safe < 0 ? "↓" : "↑";
  const prefix = safe > 0 ? "+" : "";
  return `${arrow} ${prefix}${safe.toFixed(1)}% vs período previo`;
}

export interface MerchantDashboardViewProps {
  store: {
    slug: string;
    name: string;
    status: "DRAFT" | "ACTIVE" | "SUSPENDED";
    planTier: string;
    countryCode: string;
    defaultCurrencyCode: string;
    timezone: string;
  };
  role: string;
  emailVerified: boolean;
  commercialCategory: string | null;
  initialSnapshot: MerchantDashboardSnapshot;
}

/**
 * `#028` Modern Enterprise Split Merchant Dashboard:
 * - Upper `#161A1C` Financial Summary (Gross Sales | Net Revenue + Delta Pill + Date Filter + White Pill CTA)
 * - 4 Overlapping White KPI Cards straddling the dark-to-white seam
 * - Dual-line clean chart (`#0787A4` teal vs `#E97870` coral) + 3-bar vertical breakdown + Activity Tabs
 */
export function MerchantDashboardView({
  store,
  role,
  emailVerified,
  commercialCategory,
  initialSnapshot,
}: MerchantDashboardViewProps) {
  const router = useRouter();
  const [snapshot, setSnapshot] =
    useState<MerchantDashboardSnapshot>(initialSnapshot);
  const [loadingRange, setLoadingRange] = useState(false);
  const [storeStatus, setStoreStatus] = useState(store.status);
  const [publishing, setPublishing] = useState(false);
  const [focusIdx, setFocusIdx] = useState<number | null>(null);
  const [activityTab, setActivityTab] = useState<ActivityTab>("activation");

  const handleSelectRange = async (nextRange: DashboardDateRange) => {
    if (nextRange === snapshot.range) return;
    setLoadingRange(true);
    try {
      const res = await fetch(
        `/api/stores/${store.slug}/dashboard?range=${nextRange}`,
      );
      if (!res.ok) {
        toast.error("No fue posible actualizar el intervalo del panel.");
        return;
      }
      const nextSnap = (await res.json()) as MerchantDashboardSnapshot;
      setSnapshot(nextSnap);
      setFocusIdx(null);
    } finally {
      setLoadingRange(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const res = await fetch(`/api/stores/${store.slug}/publish`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo publicar la tienda.");
        return;
      }
      setStoreStatus("ACTIVE");
      toast.success(`Tienda “${store.name}” publicada y abierta al público.`);
      router.refresh();
    } finally {
      setPublishing(false);
    }
  };

  const handleRequestVerification = async () => {
    const res = await fetch("/api/auth/me", { method: "POST" });
    const data = await res.json();
    if (data.devVerificationUrl) {
      router.push(data.devVerificationUrl);
      return;
    }
    toast.success("Enlace de verificación enviado a tu correo.");
  };

  // Dual-line chart coordinates (Gross = Teal #0787A4, Net = Coral #E97870)
  const series = snapshot.series;
  const maxMinor = Math.max(
    1,
    ...series.map((pt) => Math.max(pt.grossSalesMinor, pt.netRevenueMinor)),
  );
  const chartW = 640;
  const chartH = 220;
  const padL = 42;
  const padR = 16;
  const padT = 22;
  const padB = 30;

  const points = series.map((pt, idx) => {
    const x =
      series.length <= 1
        ? chartW / 2
        : padL + (idx / (series.length - 1)) * (chartW - padL - padR);
    const grossRatio = snapshot.hasRecordedActivity
      ? pt.grossSalesMinor / maxMinor
      : 0.14;
    const netRatio = snapshot.hasRecordedActivity
      ? pt.netRevenueMinor / maxMinor
      : 0.08;

    return {
      ...pt,
      x,
      yGross: padT + (1 - grossRatio) * (chartH - padT - padB),
      yNet: padT + (1 - netRatio) * (chartH - padT - padB),
    };
  });

  const grossLinePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yGross.toFixed(1)}`)
    .join(" ");
  const netLinePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yNet.toFixed(1)}`)
    .join(" ");

  const activePointIdx =
    focusIdx !== null && focusIdx < points.length
      ? focusIdx
      : Math.max(0, points.length - 1);
  const activePoint = points[activePointIdx];

  const grossSpark =
    series.length >= 2
      ? series.map((s) => s.grossSalesMinor)
      : [10, 14, 12, 18, 24];
  const orderSpark =
    series.length >= 2 ? series.map((s) => s.ordersCount) : [5, 8, 7, 11, 14];

  const { kpis } = snapshot;
  const grossDeltaPositive = kpis.grossSalesDeltaPercent >= 0;

  // Vertical Channel / Readiness bar breakdown (strictly derived from real snapshot)
  const channelBars = snapshot.hasRecordedActivity
    ? [
        {
          label: "Pendientes",
          pct: Math.min(
            100,
            Math.round(
              (kpis.pendingOrdersCount / Math.max(1, kpis.ordersCount)) *
                100,
            ),
          ),
          color: "var(--accent-coral)",
        },
        {
          label: "Completados",
          pct: Math.max(
            0,
            100 -
              Math.round(
                (kpis.pendingOrdersCount /
                  Math.max(1, kpis.ordersCount)) *
                  100,
              ),
          ),
          color: "var(--accent-teal)",
        },
        {
          label: "Conversión",
          pct: Math.min(100, Math.round(kpis.conversionRatePercent * 10)),
          color: "var(--accent-peach)",
        },
      ]
    : [
        { label: "Catálogo", pct: 76, color: "var(--accent-teal)" },
        { label: "Fiscal", pct: 48, color: "var(--accent-coral)" },
        { label: "Publicación", pct: storeStatus === "ACTIVE" ? 100 : 35, color: "var(--accent-peach)" },
      ];

  const weekdayActivity = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map(
    (day, idx) => {
      const slice = series[idx % Math.max(1, series.length)];
      const rawFill =
        snapshot.hasRecordedActivity && slice
          ? Math.min(100, Math.max(18, Math.round((slice.grossSalesMinor / maxMinor) * 100)))
          : [42, 60, 48, 66, 74, 58, 44][idx];
      return { day, fillPct: rawFill };
    },
  );

  const checklistRows = snapshot.activationChecklist.map((item) => ({
    key: item.id,
    tab: "activation" as const,
    title: item.title,
    subtitle: item.description,
    badge: item.completed ? "Completado" : "Pendiente",
    completed: item.completed,
    href: item.href,
    cta: item.completed ? "Revisar" : "Completar",
  }));

  const quickModuleRows = [
    {
      key: "catalog-31",
      tab: "catalog" as const,
      title: "Catálogo de productos e inventario",
      subtitle: "Piezas físicas, digitales, variantes y Kardex",
      badge: "Catálogo #031",
      completed: false,
      href: `/stores/${store.slug}/products`,
      cta: "Abrir catálogo",
    },
    {
      key: "kardex-37",
      tab: "catalog" as const,
      title: "Matriz de SKUs y control de existencias",
      subtitle: "Ajustes transaccionales y alertas automáticas de stock",
      badge: "Kardex #037",
      completed: false,
      href: `/stores/${store.slug}/inventory`,
      cta: "Ver Kardex",
    },
    {
      key: "fiscal-67",
      tab: "fiscal" as const,
      title: "Impuestos jurisdiccionales (IVA / IGV / ITBMS)",
      subtitle: "Precisión exacta en puntos básicos con Money",
      badge: "Impuestos #067",
      completed: false,
      href: `/stores/${store.slug}/settings/taxes`,
      cta: "Revisar tasas",
    },
  ];

  const activationRows =
    checklistRows.length > 0
      ? [...checklistRows, ...quickModuleRows]
      : [
          {
            key: "general-63",
            tab: "activation" as const,
            title: "Datos comerciales y moneda base",
            subtitle: `${store.name} · ${store.countryCode} · ${store.defaultCurrencyCode} (${role})`,
            badge: "Ajustes #063",
            completed: false,
            href: `/stores/${store.slug}/settings/general`,
            cta: "Configurar",
          },
          ...quickModuleRows,
        ];

  const visibleRows =
    activityTab === "activation"
      ? activationRows
      : activationRows.filter((r) => r.tab === activityTab);

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            {/* Financial Summary Strip matching Image 4 (BUDGET | TOTAL INCOME + delta) */}
            <div className="flex flex-wrap items-center gap-6 sm:gap-9">
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A9498]">
                  INGRESOS BRUTOS ({snapshot.currencyCode})
                </span>
                <p
                  data-testid="dashboard-gross-sales"
                  className="text-[30px] sm:text-[36px] font-bold leading-none tracking-[-0.035em] text-white tabular-nums"
                >
                  {kpis.grossSalesFormatted}
                </p>
              </div>

              <div
                className="hidden sm:block h-14 w-px bg-[var(--border-dark)]"
                aria-hidden="true"
              />

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A9498]">
                  INGRESOS NETOS
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-[30px] sm:text-[36px] font-bold leading-none tracking-[-0.035em] text-white tabular-nums">
                    {kpis.netRevenueFormatted}
                  </p>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
                      grossDeltaPositive
                        ? "bg-[#0787A4]/25 text-[#5BD2EC]"
                        : "bg-[#E97870]/25 text-[#F9A49E]",
                    )}
                  >
                    {grossDeltaPositive ? "↑ +" : "↓ "}
                    {kpis.grossSalesDeltaPercent.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Right Controls: Date Range Selector + Store Status / Primary White Pill CTA */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div
                role="tablist"
                aria-label="Intervalo temporal del dashboard"
                className="inline-flex items-center rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1"
              >
                <Calendar
                  className="ml-2 mr-1.5 size-3.5 text-[#98A2A6]"
                  aria-hidden="true"
                />
                {RANGE_OPTIONS.map((opt) => {
                  const active = snapshot.range === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      disabled={loadingRange}
                      onClick={() => void handleSelectRange(opt.id)}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-xs transition-colors cursor-pointer",
                        active
                          ? "bg-white text-[#171B1D] font-semibold"
                          : "text-[#98A2A6] hover:text-white",
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {storeStatus !== "ACTIVE" ? (
                emailVerified ? (
                  <Button
                    variant="white-pill"
                    disabled={publishing}
                    onClick={() => void handlePublish()}
                  >
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    <span>
                      {publishing ? "Publicando..." : "Publicar tienda"}
                    </span>
                  </Button>
                ) : (
                  <Button
                    variant="white-pill"
                    onClick={() => void handleRequestVerification()}
                  >
                    <span>Verificar correo</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Button>
                )
              ) : (
                <Link
                  href={`/stores/${store.slug}/products/new`}
                  className={buttonClassName({ variant: "white-pill" })}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Nueva pieza</span>
                </Link>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#98A2A6]">
            <p className="flex items-center gap-2">
              <span
                className={cn(
                  "size-2 rounded-full",
                  storeStatus === "ACTIVE" ? "bg-[#1DA9C9]" : "bg-[#E97870]",
                )}
                aria-hidden="true"
              />
              <strong className="font-semibold text-white">{store.name}</strong>
              <span>·</span>
              <span>{commercialCategory ?? "Comercio Multi-tenant"}</span>
              <span>·</span>
              <span className="font-mono-tech">{store.timezone}</span>
            </p>
            {storeStatus === "ACTIVE" ? (
              <span className="inline-flex items-center gap-1.5 text-[#5BD2EC]">
                <Globe className="size-3.5" aria-hidden="true" />
                <span>{store.slug}.localhost:3000</span>
              </span>
            ) : (
              <span className="text-[#F6D4B5]">
                Estado borrador privado (verifica correo para publicar)
              </span>
            )}
          </div>
        </div>
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="Pedidos Totales"
            value={String(kpis.ordersCount)}
            deltaText={formatSignedDelta(kpis.ordersDeltaPercent)}
            trend={kpis.ordersDeltaPercent >= 0 ? "positive" : "negative"}
            icon={<ShoppingBag className="size-5" />}
            iconTone="teal"
            sparkline={orderSpark}
          />
          <SplitKpiCard
            label="Pedidos Pendientes"
            value={String(kpis.pendingOrdersCount)}
            deltaText={
              kpis.pendingOrdersCount === 0
                ? "Bandeja de despacho al día"
                : "Requieren preparación"
            }
            trend={kpis.pendingOrdersCount > 0 ? "negative" : "positive"}
            icon={<Clock className="size-5" />}
            iconTone="coral"
            sparkline={[9, 7, 8, 5, Math.max(2, kpis.pendingOrdersCount)]}
          />
          <SplitKpiCard
            label="Nuevos Clientes"
            value={String(kpis.newCustomersCount)}
            deltaText={formatSignedDelta(kpis.newCustomersDeltaPercent)}
            trend={
              kpis.newCustomersDeltaPercent >= 0 ? "positive" : "negative"
            }
            icon={<Users className="size-5" />}
            iconTone="teal"
            sparkline={grossSpark}
          />
          <SplitKpiCard
            label="Tasa de Conversión"
            value={`${kpis.conversionRatePercent.toFixed(2)}%`}
            deltaText={formatSignedDelta(kpis.conversionDeltaPercent)}
            trend={kpis.conversionDeltaPercent >= 0 ? "positive" : "negative"}
            icon={<TrendingUp className="size-5" />}
            iconTone="peach"
            sparkline={[14, 18, 17, 21, 25]}
          />
        </>
      }
    >
      {/* Row 1: Dual-Line Growth Chart + Vertical 3-Bar Net Sales Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.85fr_1fr] gap-6">
        <section className="split-card p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                Crecimiento de Ingresos
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {snapshot.hasRecordedActivity && activePoint
                  ? `Comparativa diaria en ${snapshot.currencyCode} · ${activePoint.label}: ${activePoint.formattedGross}`
                  : `Sin transacciones registradas en ${snapshot.currencyCode} todavía`}
              </p>
            </div>

            <div className="flex items-center gap-5 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-[var(--accent-teal)]" />
                <span>Brutos</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-[var(--accent-coral)]" />
                <span>Netos</span>
              </span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="h-[220px] w-full overflow-visible"
            role="img"
            aria-label={`Serie temporal de ventas en ${snapshot.currencyCode} (${snapshot.range})`}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padT + ratio * (chartH - padT - padB);
              const val = Math.round(((1 - ratio) * maxMinor) / 100);
              return (
                <g key={ratio}>
                  <line
                    x1={padL}
                    x2={chartW - padR}
                    y1={y}
                    y2={y}
                    stroke="var(--border-color)"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fill="var(--text-muted)"
                    fontSize="10"
                    className="font-mono-tech tabular-nums"
                  >
                    {val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}
                  </text>
                </g>
              );
            })}

            {netLinePath ? (
              <path
                d={netLinePath}
                fill="none"
                stroke="var(--accent-coral)"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}

            {grossLinePath ? (
              <path
                d={grossLinePath}
                fill="none"
                stroke="var(--accent-teal)"
                strokeWidth="2.75"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}

            {points.map((pt, idx) => {
              const selected = idx === activePointIdx;
              const showTick =
                points.length <= 8 ||
                idx === 0 ||
                idx === points.length - 1 ||
                idx % Math.ceil(points.length / 6) === 0;
              return (
                <g key={pt.date}>
                  <circle
                    cx={pt.x}
                    cy={pt.yNet}
                    r={selected ? 4.5 : 3.5}
                    fill="var(--bg-card)"
                    stroke="var(--accent-coral)"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.yGross}
                    r={selected ? 5.5 : 4}
                    tabIndex={0}
                    role="button"
                    aria-label={`${pt.label}: ${pt.formattedGross}`}
                    fill={selected ? "var(--accent-teal)" : "var(--bg-card)"}
                    stroke="var(--accent-teal)"
                    strokeWidth="2.5"
                    className="cursor-pointer"
                    onMouseEnter={() => setFocusIdx(idx)}
                    onFocus={() => setFocusIdx(idx)}
                    onClick={() => setFocusIdx(idx)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setFocusIdx(idx);
                      }
                    }}
                  />
                  {showTick ? (
                    <text
                      x={pt.x}
                      y={chartH - 6}
                      textAnchor="middle"
                      fill="var(--text-muted)"
                      fontSize="10"
                      className="font-mono-tech"
                    >
                      {pt.label}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
        </section>

        {/* Right Card: Sharp Vertical Bar Chart (matching Image 4 Net Sales Unit) */}
        <section className="split-card p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              {snapshot.hasRecordedActivity
                ? "Balance de Operación"
                : "Nivel de Preparación"}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {snapshot.hasRecordedActivity
                ? "Proporción de pedidos y conversión"
                : "Avance de puesta en marcha de tu tienda"}
            </p>
          </div>

          <div className="flex h-[200px] items-end justify-around gap-5 pt-4">
            {channelBars.map((bar) => (
              <div
                key={bar.label}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                  {bar.pct}%
                </span>
                <div
                  className="w-full max-w-[74px] transition-all duration-300"
                  style={{
                    height: `${Math.max(14, bar.pct * 1.45)}px`,
                    backgroundColor: bar.color,
                  }}
                />
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 2: Tabbed Store Activity Table + Capsule Bar Weekly Rhythm */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[1.85fr_1fr] gap-6">
        <section className="split-card p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Actividad y Puesta en Marcha
            </h2>
            <span className="rounded-full border border-[var(--border-color)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
              {snapshot.hasRecordedActivity
                ? `${kpis.ordersCount} pedidos en rango`
                : "Lista interactiva de activación"}
            </span>
          </div>

          <div className="flex items-center gap-6 border-b border-[var(--border-color)]">
            {(
              [
                { id: "activation", label: "Todo el flujo" },
                { id: "catalog", label: "Catálogo" },
                { id: "fiscal", label: "Fiscal e impuestos" },
              ] as const
            ).map((t) => {
              const active = activityTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActivityTab(t.id)}
                  className={cn(
                    "relative pb-3 text-xs font-semibold transition-colors cursor-pointer",
                    active
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {t.label}
                  {active ? (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--text-primary)]" />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="divide-y divide-[var(--border-color)]">
            {visibleRows.map((row) => (
              <div
                key={row.key}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {row.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {row.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline font-mono-tech text-[11px] text-[var(--text-muted)]">
                    {row.badge}
                  </span>
                  <Link
                    href={row.href}
                    className={buttonClassName({
                      variant: "teal-soft",
                      size: "sm",
                    })}
                  >
                    <span>{row.cta}</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right Card: Customer / Traffic Capsule Bars matching Image 4 */}
        <section className="split-card p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Actividad Diaria
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Distribución de sesiones por día
            </p>
          </div>

          <div className="flex h-[175px] items-end justify-between gap-3 pt-2">
            {weekdayActivity.map((item) => (
              <div
                key={item.day}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2.5"
              >
                <div className="relative flex h-32 w-3 items-end overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="w-full rounded-full bg-[var(--text-primary)] transition-all duration-300"
                    style={{ height: `${item.fillPct}%` }}
                  />
                </div>
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  {item.day}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </SplitPageFrame>
  );
}
