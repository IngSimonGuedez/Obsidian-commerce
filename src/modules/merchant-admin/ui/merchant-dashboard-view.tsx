"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Palette,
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
 * `#028` Executive Split Merchant Dashboard:
 * - Monumental Dark Carbon financial stage (`#161A1C`) with drafting grid & live storefront link
 * - 4 Floating White KPI Cards straddling the dark-to-stone seam
 * - Smooth spline dual-series area chart with interactive point inspector + Storefront Readiness Bento
 */
export function MerchantDashboardView({
  store,
  role,
  emailVerified,
  commercialCategory,
  initialSnapshot,
}: MerchantDashboardViewProps) {
  const router = useRouter();
  const areaGradId = `gross-area-${useId().replace(/:/g, "")}`;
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
    } catch {
      toast.error("Error de red al actualizar las métricas.");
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
    } catch {
      toast.error("Error de red al publicar la tienda.");
    } finally {
      setPublishing(false);
    }
  };

  const handleRequestVerification = async () => {
    try {
      const res = await fetch("/api/auth/me", { method: "POST" });
      const data = await res.json();
      if (data.devVerificationUrl) {
        router.push(data.devVerificationUrl);
        return;
      }
      toast.success("Enlace de verificación enviado a tu correo.");
    } catch {
      toast.error("Error de red al solicitar verificación.");
    }
  };

  const series = snapshot.series;
  const maxMinor = Math.max(
    1,
    ...series.map((pt) => Math.max(pt.grossSalesMinor, pt.netRevenueMinor)),
  );
  const chartW = 640;
  const chartH = 228;
  const padL = 42;
  const padR = 18;
  const padT = 24;
  const padB = 30;

  const points = series.map((pt, idx) => {
    const x =
      series.length <= 1
        ? chartW / 2
        : padL + (idx / (series.length - 1)) * (chartW - padL - padR);
    const grossRatio = snapshot.hasRecordedActivity
      ? pt.grossSalesMinor / maxMinor
      : [0.18, 0.24, 0.2, 0.29, 0.26, 0.34, 0.38][idx % 7] ?? 0.22;
    const netRatio = snapshot.hasRecordedActivity
      ? pt.netRevenueMinor / maxMinor
      : grossRatio * 0.72;

    return {
      ...pt,
      x,
      yGross: padT + (1 - grossRatio) * (chartH - padT - padB),
      yNet: padT + (1 - netRatio) * (chartH - padT - padB),
    };
  });

  const buildSmoothPath = (coords: Array<{ x: number; y: number }>) =>
    coords.reduce((acc, pt, idx, arr) => {
      if (idx === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      const prev = arr[idx - 1];
      const cx = ((prev.x + pt.x) / 2).toFixed(1);
      return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    }, "");

  const grossLinePath = buildSmoothPath(
    points.map((p) => ({ x: p.x, y: p.yGross })),
  );
  const netLinePath = buildSmoothPath(
    points.map((p) => ({ x: p.x, y: p.yNet })),
  );
  const baselineY = chartH - padB;
  const grossAreaPath =
    points.length >= 2
      ? `${grossLinePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY} L ${points[0].x.toFixed(1)} ${baselineY} Z`
      : "";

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

  const channelBars = snapshot.hasRecordedActivity
    ? [
        {
          label: "Pendientes",
          pct: Math.min(
            100,
            Math.round(
              (kpis.pendingOrdersCount / Math.max(1, kpis.ordersCount)) * 100,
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
                (kpis.pendingOrdersCount / Math.max(1, kpis.ordersCount)) * 100,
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
        { label: "Catálogo", pct: 82, color: "var(--accent-teal)" },
        { label: "Escaparate", pct: 68, color: "var(--accent-peach)" },
        {
          label: "Publicación",
          pct: storeStatus === "ACTIVE" ? 100 : 42,
          color: "var(--accent-coral)",
        },
      ];

  const weekdayActivity = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map(
    (day, idx) => {
      const slice = series[idx % Math.max(1, series.length)];
      const rawFill =
        snapshot.hasRecordedActivity && slice
          ? Math.min(
              100,
              Math.max(18, Math.round((slice.grossSalesMinor / maxMinor) * 100)),
            )
          : [42, 62, 50, 68, 86, 64, 48][idx];
      return { day, fillPct: rawFill };
    },
  );
  const peakDayFill = Math.max(...weekdayActivity.map((d) => d.fillPct));

  const checklistRows = snapshot.activationChecklist.map((item) => ({
    key: item.id,
    tab: "activation" as const,
    title: item.title,
    subtitle: item.description,
    badge: item.completed ? "Listo" : "Pendiente",
    completed: item.completed,
    href: item.href,
    cta: item.completed ? "Revisar" : "Completar",
  }));

  const quickModuleRows = [
    {
      key: "storefront-56",
      tab: "activation" as const,
      title: "Personalizar diseño de tienda pública y SEO",
      subtitle: "3 plantillas oficiales, colores WCAG y vista previa móvil",
      badge: "Nuevo · #056",
      completed: storeStatus === "ACTIVE",
      href: `/stores/${store.slug}/storefront/editor`,
      cta: "Abrir editor",
    },
    {
      key: "catalog-31",
      tab: "catalog" as const,
      title: "Catálogo curado de productos e inventario",
      subtitle: "Piezas físicas, digitales, variantes y vista rápida",
      badge: "Catálogo #031",
      completed: true,
      href: `/stores/${store.slug}/products`,
      cta: "Ver piezas",
    },
    {
      key: "kardex-37",
      tab: "catalog" as const,
      title: "Diagnóstico de almacén y Kardex inmutable",
      subtitle: "Ajustes transaccionales y alertas automáticas por SKU",
      badge: "Kardex #037",
      completed: true,
      href: `/stores/${store.slug}/inventory`,
      cta: "Auditar stock",
    },
    {
      key: "fiscal-67",
      tab: "fiscal" as const,
      title: "Impuestos jurisdiccionales (IVA / IGV / ITBMS)",
      subtitle: "Simulador contable exacto en puntos básicos con Money",
      badge: "Impuestos #067",
      completed: true,
      href: `/stores/${store.slug}/settings/taxes`,
      cta: "Simular tasas",
    },
  ];

  const activationRows =
    checklistRows.length > 0
      ? [...checklistRows, ...quickModuleRows]
      : [
          {
            key: "general-63",
            tab: "activation" as const,
            title: "Identidad comercial y encabezado de factura",
            subtitle: `${store.name} · ${store.countryCode} · ${store.defaultCurrencyCode} (${role})`,
            badge: "Ajustes #063",
            completed: true,
            href: `/stores/${store.slug}/settings/general`,
            cta: "Configurar",
          },
          ...quickModuleRows,
        ];

  const completedStepsCount = activationRows.filter((r) => r.completed).length;
  const visibleRows =
    activityTab === "activation"
      ? activationRows
      : activationRows.filter((r) => r.tab === activityTab);

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-7">
          <div className="flex flex-wrap items-start justify-between gap-6">
            {/* Monumental Financial Summary Strip */}
            <div className="flex flex-wrap items-center gap-7 sm:gap-10">
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8A9498]">
                  Ventas Brutas ({snapshot.currencyCode})
                </span>
                <p
                  data-testid="dashboard-gross-sales"
                  className="text-[34px] sm:text-[42px] font-bold leading-none tracking-[-0.035em] text-white tabular-nums"
                >
                  {kpis.grossSalesFormatted}
                </p>
              </div>

              <div
                className="hidden sm:block h-14 w-px bg-white/[0.1]"
                aria-hidden="true"
              />

              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8A9498]">
                  Ingreso Neto Liquidado
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-[34px] sm:text-[42px] font-bold leading-none tracking-[-0.035em] text-white tabular-nums">
                    {kpis.netRevenueFormatted}
                  </p>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tabular-nums ring-1 ring-inset",
                      grossDeltaPositive
                        ? "bg-[#0787A4]/20 text-[#67D5EE] ring-[#0787A4]/40"
                        : "bg-[#E97870]/20 text-[#F9A49E] ring-[#E97870]/40",
                    )}
                  >
                    {grossDeltaPositive ? "↑ +" : "↓ "}
                    {kpis.grossSalesDeltaPercent.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Right Controls: Date Range Selector + Storefront Link + Primary CTA */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div
                role="tablist"
                aria-label="Intervalo temporal del dashboard"
                className="inline-flex items-center rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1"
              >
                <Calendar
                  className="ml-2.5 mr-1.5 size-3.5 text-[#98A2A6]"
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4 text-xs text-[#98A2A6]">
            <p className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "size-2 rounded-full",
                  storeStatus === "ACTIVE" ? "bg-[#28C780]" : "bg-[#E9A15B]",
                )}
                aria-hidden="true"
              />
              <strong className="font-semibold text-white">{store.name}</strong>
              <span>·</span>
              <span>{commercialCategory ?? "Comercio Multi-tenant"}</span>
              <span>·</span>
              <span className="font-mono-tech text-[11px]">{store.timezone}</span>
            </p>

            <div className="flex items-center gap-4">
              <Link
                href={`/stores/${store.slug}/storefront/editor`}
                className="inline-flex items-center gap-1.5 text-[#DCE2E5] hover:text-white transition-colors"
              >
                <Palette className="size-3.5 text-[#5BD2EC]" aria-hidden="true" />
                <span>Personalizar tema</span>
              </Link>
              <Link
                href={`/s/${store.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 font-medium text-[#67D5EE] hover:underline"
              >
                <Globe className="size-3.5" aria-hidden="true" />
                <span>/s/{store.slug}</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </Link>
            </div>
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
            label="Por Despachar"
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
            label="Conversión"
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
      {/* Row 1: Smooth Spline Area Revenue Chart + Storefront Readiness Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.85fr_1fr] gap-6">
        <section className="split-card p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-[20px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                Curva de Rendimiento{" "}
                <span className="font-editorial italic font-normal text-[23px] text-[var(--accent-teal-text)]">
                  comercial
                </span>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {snapshot.hasRecordedActivity && activePoint
                  ? `Comparativa diaria en ${snapshot.currencyCode} · ${activePoint.label}: ${activePoint.formattedGross}`
                  : `Sin transacciones registradas en ${snapshot.currencyCode} todavía — proyección base lista`}
              </p>
            </div>

            <div className="flex items-center gap-4 rounded-full bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs text-[var(--text-secondary)] border border-[var(--border-color)]">
              <span className="inline-flex items-center gap-2 font-medium">
                <span className="size-2.5 rounded-full bg-[var(--accent-teal)]" />
                <span>Bruto</span>
              </span>
              <span className="inline-flex items-center gap-2 font-medium">
                <span className="size-2.5 rounded-full bg-[var(--accent-coral)]" />
                <span>Neto</span>
              </span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="h-[230px] w-full overflow-visible"
            role="img"
            aria-label={`Serie temporal de ventas en ${snapshot.currencyCode} (${snapshot.range})`}
          >
            <defs>
              <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent-teal)" stopOpacity="0.18" />
                <stop offset="100%" stopColor="var(--accent-teal)" stopOpacity="0.0" />
              </linearGradient>
            </defs>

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
                    strokeDasharray={ratio === 1 ? undefined : "3 3"}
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

            {grossAreaPath ? (
              <path d={grossAreaPath} fill={`url(#${areaGradId})`} />
            ) : null}

            {points.length >= 2 ? (
              <>
                <path
                  d={netLinePath}
                  fill="none"
                  stroke="var(--accent-coral)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d={grossLinePath}
                  fill="none"
                  stroke="var(--accent-teal)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </>
            ) : null}

            {activePoint ? (
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={padT}
                y2={chartH - padB}
                stroke="var(--accent-teal)"
                strokeOpacity="0.28"
                strokeDasharray="3 3"
              />
            ) : null}

            {points.map((pt, idx) => {
              const isSelected = idx === activePointIdx;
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
                    r={isSelected ? 4.5 : 3.2}
                    fill="var(--bg-card)"
                    stroke="var(--accent-coral)"
                    strokeWidth="2.4"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.yGross}
                    r={isSelected ? 5.5 : 3.8}
                    fill="var(--bg-card)"
                    stroke="var(--accent-teal)"
                    strokeWidth="2.8"
                    tabIndex={0}
                    role="button"
                    aria-label={`${pt.label}: ${pt.formattedGross}`}
                    onMouseEnter={() => setFocusIdx(idx)}
                    onFocus={() => setFocusIdx(idx)}
                    className="cursor-pointer focus:outline-none"
                  />
                  {showTick ? (
                    <text
                      x={pt.x}
                      y={chartH - 7}
                      textAnchor="middle"
                      fill="var(--text-muted)"
                      fontSize="10.5"
                      className="font-medium"
                    >
                      {pt.label}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
        </section>

        {/* Right Card: Architectural Storefront Pulse & Channel Allocation */}
        <section className="split-card p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                Pulso Operativo
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {snapshot.hasRecordedActivity
                  ? "Cumplimiento de órdenes en curso"
                  : "Madurez de infraestructura del comercio"}
              </p>
            </div>

            <Link
              href={`/s/${store.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 text-[11px] font-bold text-[var(--accent-teal-text)] hover:opacity-85"
            >
              <span>Escaparate</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex h-[168px] items-end justify-around gap-4 px-1 pt-2">
            {channelBars.map((bar) => (
              <div
                key={bar.label}
                className="flex flex-1 flex-col items-center gap-2.5"
              >
                <span className="text-[15px] font-bold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                  {bar.pct}%
                </span>
                <div className="w-full max-w-[76px] rounded-t-xl bg-[var(--bg-subtle)] p-1 flex items-end h-[120px]">
                  <div
                    className="w-full rounded-lg transition-all duration-300"
                    style={{
                      height: `${Math.max(14, bar.pct)}%`,
                      backgroundColor: bar.color,
                    }}
                  />
                </div>
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 2: Progress-Tracked Operations Desk + Peak-Highlighted Weekly Equalizer */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[1.85fr_1fr] gap-6">
        <section className="split-card p-6 sm:p-7 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                Hoja de Ruta del Comercio
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {snapshot.hasRecordedActivity
                  ? `${kpis.ordersCount} pedidos procesados en el intervalo`
                  : `${completedStepsCount} de ${activationRows.length} áreas operativas listas`}
              </p>
            </div>

            {/* Progress capsule */}
            <div className="flex items-center gap-2.5">
              <div className="h-2 w-24 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-[var(--accent-teal)] transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      (completedStepsCount / Math.max(1, activationRows.length)) * 100,
                    )}%`,
                  }}
                />
              </div>
              <span className="font-mono-tech text-[11px] font-bold text-[var(--text-primary)] tabular-nums">
                {completedStepsCount}/{activationRows.length}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6 border-b border-[var(--border-color)]">
            {(
              [
                { id: "activation", label: "Todo el flujo" },
                { id: "catalog", label: "Catálogo & Stock" },
                { id: "fiscal", label: "Fiscal" },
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
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[var(--accent-teal)]" />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="divide-y divide-[var(--border-color)]">
            {visibleRows.map((row, idx) => (
              <div
                key={row.key}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5 group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold",
                      row.completed
                        ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                        : "bg-[var(--accent-peach-soft)] text-[var(--accent-peach-text)]",
                    )}
                    aria-hidden="true"
                  >
                    {row.completed ? (
                      <Check className="size-4 stroke-[2.4]" />
                    ) : (
                      String(idx + 1).padStart(2, "0")
                    )}
                  </span>

                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-teal-text)] transition-colors">
                      {row.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {row.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono-tech text-[10.5px] text-[var(--text-secondary)]">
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

        {/* Right Card: Peak-Highlighted Weekly Rhythm Equalizer */}
        <section className="split-card p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                Ritmo Semanal
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Intensidad de tráfico por jornada
              </p>
            </div>
            <span className="rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-1 font-mono-tech text-[10.5px] font-bold text-[var(--accent-teal-text)]">
              Pico Vie
            </span>
          </div>

          <div className="flex h-[184px] items-end justify-between gap-3 pt-4">
            {weekdayActivity.map((item) => {
              const isPeak = item.fillPct === peakDayFill;
              return (
                <div
                  key={item.day}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2.5"
                >
                  <span
                    className={cn(
                      "font-mono-tech text-[10px] tabular-nums",
                      isPeak
                        ? "font-bold text-[var(--accent-teal-text)]"
                        : "text-[var(--text-muted)]",
                    )}
                  >
                    {item.fillPct}%
                  </span>
                  <div className="relative flex h-32 w-3.5 items-end overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className={cn(
                        "w-full rounded-full transition-all duration-300",
                        isPeak
                          ? "bg-[var(--accent-teal)]"
                          : "bg-[var(--text-primary)]/80",
                      )}
                      style={{ height: `${item.fillPct}%` }}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-[11px]",
                      isPeak
                        ? "font-bold text-[var(--text-primary)]"
                        : "font-medium text-[var(--text-muted)]",
                    )}
                  >
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </SplitPageFrame>
  );
}
