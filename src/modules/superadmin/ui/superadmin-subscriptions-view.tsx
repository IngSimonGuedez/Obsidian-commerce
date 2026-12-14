"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CreditCard, DollarSign, ShieldAlert, Sparkles } from "lucide-react";
import type { SuperadminSubscriptionRow } from "@/modules/superadmin/superadmin.service";
import type { SaasSubscriptionStatus } from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";

interface SuperadminSubscriptionsViewProps {
  subscriptions: ReadonlyArray<SuperadminSubscriptionRow>;
  summary: {
    readonly mrrUsdFormatted: string;
    readonly activePaidCount: number;
    readonly trialingCount: number;
    readonly pastDueCount: number;
  };
}

export function SuperadminSubscriptionsView({
  subscriptions,
  summary,
}: SuperadminSubscriptionsViewProps) {
  const [filter, setFilter] = useState<"ALL" | SaasSubscriptionStatus>("ALL");

  const filtered = useMemo(() => {
    if (filter === "ALL") return subscriptions;
    return subscriptions.filter((s) => s.status === filter);
  }, [subscriptions, filter]);

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Suscripciones SaaS del ecosistema ({subscriptions.length})
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Control consolidado de contratos activos, pruebas gratuitas de 14 días, ventanas de gracia por mora y bajas programadas.
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1">
            {(
              [
                { id: "ALL", label: "Todas" },
                { id: "ACTIVE", label: "Activas" },
                { id: "TRIALING", label: "Trial 14d" },
                { id: "PAST_DUE", label: "En gracia" },
                { id: "CANCELED", label: "Canceladas" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "obsidian-pressable rounded-full px-3.5 py-1 text-[12px] cursor-pointer transition-colors",
                  filter === tab.id
                    ? "bg-white text-[#171B1D] font-semibold"
                    : "text-[var(--text-header-muted)] hover:text-white",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="MRR consolidado"
            value={summary.mrrUsdFormatted}
            deltaText="Normalizado mensual USD"
            trend="positive"
            icon={<DollarSign className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="Suscripciones pagas activas"
            value={String(summary.activePaidCount)}
            deltaText="Starter · Pro · Enterprise"
            trend="positive"
            icon={<CreditCard className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="En prueba 14 días"
            value={String(summary.trialingCount)}
            deltaText="Sin tarjeta requerida"
            trend="neutral"
            icon={<Sparkles className="size-5" />}
            iconTone="peach"
          />
          <SplitKpiCard
            label="Ventana de gracia (7d)"
            value={String(summary.pastDueCount)}
            deltaText={
              summary.pastDueCount > 0 ? "Cobros por regularizar" : "0 en mora"
            }
            trend={summary.pastDueCount > 0 ? "negative" : "positive"}
            icon={<ShieldAlert className="size-5" />}
            iconTone={summary.pastDueCount > 0 ? "coral" : "teal"}
          />
        </>
      }
    >
      <section className="split-card overflow-hidden">
        {filtered.length === 0 ? (
          <p className="px-6 py-12 text-center text-[13.5px] text-[var(--text-secondary)]">
            No existen suscripciones en este estado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                  <th className="px-6 py-3.5">Comercio</th>
                  <th className="px-4 py-3.5">Plan / Ciclo</th>
                  <th className="px-4 py-3.5">Importe USD</th>
                  <th className="px-4 py-3.5">Estado</th>
                  <th className="px-4 py-3.5">Vencimiento</th>
                  <th className="px-6 py-3.5 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {filtered.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-[var(--bg-subtle)]/60 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <p className="font-bold text-[var(--text-primary)]">
                        {s.storeName}
                      </p>
                      <p className="text-[11.5px] text-[var(--text-secondary)]">
                        {s.ownerEmail}
                      </p>
                    </td>
                    <td className="px-4 py-4 font-mono-tech text-[12px]">
                      <span className="font-bold text-[var(--text-primary)]">
                        {s.planTier}
                      </span>{" "}
                      · {s.billingInterval}
                    </td>
                    <td className="px-4 py-4 font-bold tabular-nums">
                      {s.priceUsdFormatted}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                          s.status === "PAST_DUE"
                            ? "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)]"
                            : s.status === "TRIALING"
                              ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                              : s.status === "ACTIVE"
                                ? "bg-[var(--accent-green-soft)] text-[var(--accent-green-text)]"
                                : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                        )}
                      >
                        {s.status}
                        {s.cancelAtPeriodEnd ? " · Baja fin ciclo" : ""}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-[12px] text-[var(--text-secondary)] tabular-nums">
                      {new Date(s.currentPeriodEnd).toLocaleDateString("es-419")}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/stores/${s.storeId}`}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-teal-text)] hover:underline"
                      >
                        <span>Comercio</span>
                        <ArrowUpRight className="size-3.5" />
                      </Link>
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
