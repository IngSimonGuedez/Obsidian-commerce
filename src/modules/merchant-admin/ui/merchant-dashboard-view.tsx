"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  Globe,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import type {
  DashboardDateRange,
  MerchantDashboardSnapshot,
} from "@/modules/analytics/merchant-dashboard.service";
import { Button, buttonClassName } from "@/shared/ui/button";
import { StatusBadge } from "@/shared/ui/status-badge";
import { TonalMetricMonolith } from "@/shared/ui/tonal-metric-monolith";
import { cn } from "@/shared/lib/cn";

const RANGE_OPTIONS: readonly { id: DashboardDateRange; label: string }[] = [
  { id: "today", label: "Hoy" },
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "month", label: "Mes actual" },
] as const;

function formatSignedDelta(delta: number): string {
  const safe = Number.isFinite(delta) ? delta : 0;
  const prefix = safe > 0 ? "+" : "";
  return `${prefix}${safe.toFixed(1)}% vs período previo`;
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
 * `#028` Executive Merchant Dashboard:
 * - Asymmetrical 5/7 Editorial Split directly on `#181B20` (zero eyebrow kickers)
 * - 3 Matte `TonalMetricMonolith` blocks formatted in real ISO 4217 currency
 * - Comparative SVG horizon curve + Guided Activation Thread when orders = 0
 */
export function MerchantDashboardView({
  store,
  role,
  emailVerified,
  commercialCategory,
  initialSnapshot,
}: MerchantDashboardViewProps) {
  const router = useRouter();
  const gradId = `store-horizon-${useId().replace(/:/g, "")}`;
  const [snapshot, setSnapshot] = useState<MerchantDashboardSnapshot>(initialSnapshot);
  const [loadingRange, setLoadingRange] = useState(false);
  const [storeStatus, setStoreStatus] = useState(store.status);
  const [publishing, setPublishing] = useState(false);
  const [focusIdx, setFocusIdx] = useState<number | null>(null);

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

  const series = snapshot.series;
  const maxMinor = Math.max(
    1,
    ...series.map((pt) => pt.grossSalesMinor),
  );
  const chartW = 640;
  const chartH = 196;
  const padL = 16;
  const padR = 16;
  const padT = 28;
  const padB = 28;

  const coords = series.map((pt, idx) => ({
    ...pt,
    x:
      series.length <= 1
        ? chartW / 2
        : padL + (idx / (series.length - 1)) * (chartW - padL - padR),
    y:
      padT +
      (1 - (snapshot.hasRecordedActivity ? pt.grossSalesMinor / maxMinor : 0.08)) *
        (chartH - padT - padB),
  }));

  const spline = coords.reduce((acc, pt, idx, arr) => {
    if (idx === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = arr[idx - 1];
    const cx = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, "");

  const area =
    coords.length > 0
      ? `${spline} L ${coords[coords.length - 1].x.toFixed(1)} ${chartH - padB} L ${coords[0].x.toFixed(1)} ${chartH - padB} Z`
      : "";

  const activePointIdx =
    focusIdx !== null && focusIdx < coords.length
      ? focusIdx
      : Math.max(0, coords.length - 1);
  const focusedPoint = coords[activePointIdx];

  const completedStepsCount = snapshot.activationChecklist.filter(
    (s) => s.completed,
  ).length;

  return (
    <div className="flex flex-col gap-12">
      {/* Band 1: Asymmetrical 5/7 Split — Naked Editorial Anchor + 3 Matte Monoliths */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-10 items-end">
        <div className="xl:col-span-5 flex flex-col gap-5">
          <h1 className="text-4xl sm:text-[44px] font-light leading-[1.08] tracking-[-0.03em] text-obsidian-smoke text-balance">
            {store.name}
            <span className="block font-editorial italic text-obsidian-amber font-normal mt-1">
              {commercialCategory ?? "pulso comercial en tiempo real."}
            </span>
          </h1>

          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge
              status={storeStatus === "ACTIVE" ? "delivered" : "pending"}
              label={
                storeStatus === "ACTIVE"
                  ? "Escaparate activo"
                  : "Borrador privado"
              }
            />
            <span className="font-mono-tech text-xs text-obsidian-muted tabular-nums">
              {store.countryCode} · {store.defaultCurrencyCode} · {store.timezone} · {role}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {storeStatus !== "ACTIVE" ? (
              emailVerified ? (
                <Button
                  variant="turquoise"
                  size="sm"
                  disabled={publishing}
                  onClick={() => void handlePublish()}
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  <span>{publishing ? "Publicando…" : "Publicar tienda ahora"}</span>
                </Button>
              ) : (
                <Button
                  variant="amber-line"
                  size="sm"
                  onClick={() => void handleRequestVerification()}
                >
                  <span>Verificar correo para publicar</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
              )
            ) : (
              <span className="inline-flex items-center gap-2 text-xs text-obsidian-turquoise">
                <Globe className="size-3.5" aria-hidden="true" />
                <span translate="no">{store.slug}.localhost:3000</span>
              </span>
            )}

            <Link
              href={`/stores/${store.slug}/settings/general`}
              className={buttonClassName({ variant: "architectural", size: "sm" })}
            >
              Ficha fiscal e impuestos
            </Link>
          </div>
        </div>

        <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <TonalMetricMonolith
            title="Ventas brutas"
            value={snapshot.kpis.grossSalesFormatted}
            delta={formatSignedDelta(snapshot.kpis.grossSalesDeltaPercent)}
            tone="turquoise"
            icon={<DollarSign className="size-4 stroke-[1.6]" />}
            points={
              series.length >= 2
                ? series.map((s) => s.grossSalesMinor)
                : [0, snapshot.kpis.grossSalesMinor]
            }
          />
          <TonalMetricMonolith
            title="Ingresos netos"
            value={snapshot.kpis.netRevenueFormatted}
            delta={formatSignedDelta(snapshot.kpis.netRevenueDeltaPercent)}
            tone="turquoise"
            icon={<TrendingUp className="size-4 stroke-[1.6]" />}
            points={
              series.length >= 2
                ? series.map((s) => s.netRevenueMinor)
                : [0, snapshot.kpis.netRevenueMinor]
            }
          />
          <TonalMetricMonolith
            title="Pedidos por despachar"
            value={String(snapshot.kpis.pendingOrdersCount)}
            delta={`${snapshot.kpis.ordersCount} órdenes en el rango`}
            tone="amber"
            icon={<Clock className="size-4 stroke-[1.6]" />}
            points={
              series.length >= 2
                ? series.map((s) => s.ordersCount)
                : [0, snapshot.kpis.ordersCount]
            }
          />
        </div>
      </section>

      {/* Band 2: 8-Col Comparative Horizon Curve + 4-Col Guided Activation & Secondary Ledger */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-8 obsidian-monolith rounded-[16px] p-6 sm:p-7 flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-4">
            <h2 className="text-lg font-light tracking-[-0.02em] text-obsidian-smoke">
              Evolución comparativa{" "}
              <span className="font-editorial italic text-obsidian-amber font-normal">
                en {snapshot.currencyCode}
              </span>
            </h2>

            <div
              role="tablist"
              aria-label="Ventana temporal del dashboard"
              className="flex items-center gap-5"
            >
              {RANGE_OPTIONS.map((opt) => {
                const active = snapshot.range === opt.id;
                return (
                  <button
                    key={opt.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    disabled={loadingRange}
                    onClick={() => void handleSelectRange(opt.id)}
                    className={cn(
                      "relative min-h-8 pb-1.5 text-xs transition-colors cursor-pointer font-mono-tech",
                      active
                        ? "text-obsidian-smoke"
                        : "text-obsidian-muted hover:text-obsidian-secondary",
                    )}
                  >
                    {opt.label}
                    {active ? (
                      <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-obsidian-turquoise" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {!snapshot.hasRecordedActivity ? (
            <div className="flex flex-col justify-between gap-6 border border-[var(--hairline-subtle)] bg-obsidian-deep/55 p-6 sm:flex-row sm:items-center">
              <div className="flex flex-col gap-2 max-w-md">
                <h3 className="text-xl font-light tracking-[-0.02em] text-obsidian-smoke">
                  Sin transacciones registradas{" "}
                  <span className="font-editorial italic text-obsidian-amber font-normal">
                    todavía.
                  </span>
                </h3>
                <p className="text-xs leading-relaxed text-obsidian-secondary">
                  Completa la secuencia de preparación fiscal a la derecha para recibir tus primeros pedidos reales sin errores contables.
                </p>
              </div>
              <div className="shrink-0 font-mono-tech text-xs text-obsidian-muted tabular-nums">
                Conversión base: {snapshot.kpis.conversionRatePercent.toFixed(1)}%
              </div>
            </div>
          ) : null}

          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-[200px] overflow-visible"
            role="img"
            aria-label={`Serie temporal de ventas en ${snapshot.currencyCode} (${snapshot.range})`}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--obsidian-turquoise)" stopOpacity="0.18" />
                <stop offset="100%" stopColor="var(--obsidian-turquoise)" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padT + ratio * (chartH - padT - padB);
              return (
                <line
                  key={ratio}
                  x1={padL}
                  x2={chartW - padR}
                  y1={y}
                  y2={y}
                  stroke="rgba(217, 222, 229, 0.06)"
                />
              );
            })}

            {area ? <path d={area} fill={`url(#${gradId})`} /> : null}
            {spline ? (
              <path
                d={spline}
                fill="none"
                stroke="var(--obsidian-turquoise)"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            ) : null}

            {coords.map((pt, idx) => {
              const selected = idx === activePointIdx;
              const showTick =
                coords.length <= 8 ||
                idx === 0 ||
                idx === coords.length - 1 ||
                idx % Math.ceil(coords.length / 6) === 0;
              return (
                <g key={pt.date}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={selected ? 4.5 : 3}
                    tabIndex={0}
                    role="button"
                    aria-label={`${pt.label}: ${pt.formattedGross}`}
                    fill={selected ? "var(--obsidian-turquoise)" : "var(--obsidian-bg)"}
                    stroke="var(--obsidian-turquoise)"
                    strokeWidth="1.5"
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
                      fill="var(--obsidian-text-muted)"
                      fontSize="9.5"
                      className="font-mono-tech"
                    >
                      {pt.label}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>

          {/* Naked Bottom Ledger Counters (No Nested Boxes) */}
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-t border-[var(--hairline-subtle)] pt-5">
            <div>
              <dt className="text-xs text-obsidian-muted">Órdenes del período</dt>
              <dd className="mt-1 text-xl font-light text-obsidian-smoke tabular-nums">
                {snapshot.kpis.ordersCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-obsidian-muted">Clientes nuevos</dt>
              <dd className="mt-1 text-xl font-light text-obsidian-smoke tabular-nums">
                {snapshot.kpis.newCustomersCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-obsidian-muted">Tasa de conversión</dt>
              <dd className="mt-1 text-xl font-light text-obsidian-smoke tabular-nums">
                {snapshot.kpis.conversionRatePercent.toFixed(1)}%
              </dd>
            </div>
            <div>
              <dt className="text-xs text-obsidian-muted">Punto enfocado</dt>
              <dd className="mt-1 font-mono-tech text-xs text-obsidian-turquoise tabular-nums">
                {focusedPoint
                  ? `${focusedPoint.label} · ${focusedPoint.formattedGross}`
                  : "—"}
              </dd>
            </div>
          </dl>
        </div>

        {/* Right 4-Col Guided Commercial Activation Thread */}
        <aside className="xl:col-span-4 border border-[var(--frame-amber)] bg-obsidian-graphite/80 p-6 flex flex-col gap-6">
          <div className="flex items-baseline justify-between gap-3 border-b border-[var(--hairline-subtle)] pb-4">
            <h2 className="text-lg font-light tracking-[-0.02em] text-obsidian-smoke">
              Preparación{" "}
              <span className="font-editorial italic text-obsidian-amber font-normal">
                operativa
              </span>
            </h2>
            <span className="font-mono-tech text-xs text-obsidian-amber tabular-nums">
              {completedStepsCount} / {snapshot.activationChecklist.length}
            </span>
          </div>

          <ol className="relative ml-2 border-l border-[var(--hairline-strong)] pl-5 flex flex-col gap-5">
            {snapshot.activationChecklist.map((step) => (
              <li key={step.id} className="relative flex flex-col gap-1">
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -left-[23px] top-1.5 size-2 rounded-full",
                    step.completed
                      ? "bg-obsidian-turquoise"
                      : "bg-obsidian-amber",
                  )}
                />
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={step.href}
                    className={cn(
                      "text-xs font-medium transition-colors hover:text-obsidian-turquoise",
                      step.completed
                        ? "text-obsidian-secondary line-through"
                        : "text-obsidian-smoke",
                    )}
                  >
                    {step.title}
                  </Link>
                </div>
                <p className="text-xs leading-relaxed text-obsidian-muted">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </aside>
      </section>
    </div>
  );
}
