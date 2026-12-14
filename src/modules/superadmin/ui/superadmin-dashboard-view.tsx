"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  DollarSign,
  Headphones,
  ShieldCheck,
  Store,
  TrendingUp,
} from "lucide-react";
import type { SuperadminGlobalDashboardPayload } from "@/modules/superadmin/superadmin.service";
import { cn } from "@/shared/lib/cn";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";

interface SuperadminDashboardViewProps {
  data: SuperadminGlobalDashboardPayload;
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("es-419", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function SuperadminDashboardView({
  data,
}: SuperadminDashboardViewProps) {
  const { kpis } = data;

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[36px] font-bold leading-tight tracking-[-0.03em] text-white">
              Panorama global de la plataforma SaaS
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Ingresos recurrentes en USD, estado operativo de comercios, tickets de soporte y bitácora de auditoría en tiempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/stores"
              className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-[#171B1D]"
            >
              <Store className="size-4 text-[#0787A4]" />
              <span>Supervisar comercios ({kpis.totalStoresCount})</span>
            </Link>
          </div>
        </div>
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="MRR Recurrente (USD)"
            value={kpis.mrrUsdFormatted}
            deltaText={`Facturado total: ${kpis.collectedBillingUsdFormatted}`}
            trend="positive"
            icon={<DollarSign className="size-5" />}
            iconTone="teal"
            sparkline={[19, 38, 68, 98, Math.max(49, Math.round(kpis.mrrUsdMinor / 100))]}
          />
          <SplitKpiCard
            label="ARR Anualizado (USD)"
            value={kpis.arrUsdFormatted}
            deltaText={`${kpis.commercialLeadsCount} prospectos comerciales`}
            trend="positive"
            icon={<TrendingUp className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="Comercios activos"
            value={`${kpis.activeStoresCount} / ${kpis.totalStoresCount}`}
            deltaText={
              kpis.suspendedStoresCount > 0
                ? `${kpis.suspendedStoresCount} suspendidos · ${kpis.draftStoresCount} borrador`
                : `${kpis.totalUsersCount} usuarios registrados`
            }
            trend={kpis.suspendedStoresCount > 0 ? "negative" : "positive"}
            icon={<Store className="size-5" />}
            iconTone={kpis.suspendedStoresCount > 0 ? "coral" : "teal"}
          />
          <SplitKpiCard
            label="Tickets de soporte abiertos"
            value={String(kpis.openTicketsCount)}
            deltaText={
              kpis.urgentTicketsCount > 0
                ? `${kpis.urgentTicketsCount} prioridad urgente`
                : `${kpis.paidOrdersGlobalCount} pedidos pagados en tiendas`
            }
            trend={kpis.urgentTicketsCount > 0 ? "negative" : "neutral"}
            icon={<Headphones className="size-5" />}
            iconTone={kpis.urgentTicketsCount > 0 ? "coral" : "peach"}
          />
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Col 7: Plan Distribution + Recent Registered Stores */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <section className="split-card p-6">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4">
              <div>
                <h2 className="text-[16.5px] font-bold text-[var(--text-primary)]">
                  Distribución de tiendas por plan comercial
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                  Adopción actual entre niveles Free, Starter, Professional y Enterprise.
                </p>
              </div>
              <Link
                href="/admin/plans"
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--accent-teal-text)] hover:underline"
              >
                <span>Editar planes</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {data.planDistribution.map((row) => (
                <div
                  key={row.tier}
                  className="flex flex-col gap-2 border-r last:border-r-0 border-[var(--border-color)] pr-3"
                >
                  <span className="font-mono-tech text-[11px] font-bold uppercase text-[var(--text-secondary)]">
                    {row.tier}
                  </span>
                  <span className="text-[24px] font-bold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                    {row.storesCount}
                  </span>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-teal)]"
                      style={{ width: `${Math.max(6, row.percentage)}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {row.percentage}% del parque
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="split-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-4">
              <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                Comercios recientes
              </h2>
              <Link
                href="/admin/stores"
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--accent-teal-text)] hover:underline"
              >
                <span>Ver todos</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                    <th className="px-6 py-3">Comercio</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">País / Divisa</th>
                    <th className="px-6 py-3 text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {data.recentStores.map((s) => (
                    <tr
                      key={s.id}
                      className="hover:bg-[var(--bg-subtle)]/60 transition-colors"
                    >
                      <td className="px-6 py-3.5">
                        <Link
                          href={`/admin/stores/${s.id}`}
                          className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-teal-text)]"
                        >
                          {s.name}
                        </Link>
                        <p className="text-[11.5px] text-[var(--text-secondary)]">
                          {s.ownerEmail}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono-tech text-[12px] font-semibold">
                        {s.planTier}
                      </td>
                      <td className="px-4 py-3.5 font-mono-tech text-[12px] text-[var(--text-secondary)]">
                        {s.countryCode} · {s.currencyCode}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                            s.status === "SUSPENDED"
                              ? "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)]"
                              : s.status === "ACTIVE"
                                ? "bg-[var(--accent-green-soft)] text-[var(--accent-green-text)]"
                                : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                          )}
                        >
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Col 5: Global Audit Log Stream */}
        <aside className="split-card lg:col-span-5 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-[var(--accent-teal)]" />
                <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                  Trazabilidad global de auditoría
                </h2>
              </div>
            </div>

            <ul className="divide-y divide-[var(--border-color)]">
              {data.recentAuditLogs.map((log) => (
                <li key={log.id} className="px-6 py-3.5 flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono-tech text-[12px] font-bold text-[var(--text-primary)]">
                      {log.action}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                      {formatShortDate(log.createdAt)}
                    </span>
                  </div>
                  <p className="font-mono-tech text-[11px] text-[var(--text-secondary)] truncate">
                    {log.entityType} · {log.entityId}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[var(--border-color)] bg-[var(--bg-subtle)]/55 px-6 py-4 text-[12px] text-[var(--text-secondary)]">
            100% de acciones de gobierno y seguridad se registran de forma inmutable en{" "}
            <code className="font-mono-tech">audit_logs</code>.
          </div>
        </aside>
      </div>
    </SplitPageFrame>
  );
}
