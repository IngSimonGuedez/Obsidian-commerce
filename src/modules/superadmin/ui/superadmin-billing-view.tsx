"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  DollarSign,
  FileSpreadsheet,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import type { SuperadminGlobalInvoiceRow } from "@/modules/superadmin/superadmin.service";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";

interface SuperadminBillingViewProps {
  invoices: ReadonlyArray<SuperadminGlobalInvoiceRow>;
  summary: {
    readonly mrrUsdFormatted: string;
    readonly collectedUsdFormatted: string;
    readonly pastDueUsdFormatted: string;
    readonly pastDueCount: number;
  };
}

export function SuperadminBillingView({
  invoices,
  summary,
}: SuperadminBillingViewProps) {
  return (
    <SplitPageFrame
      headerContent={
        <div className="max-w-2xl">
          <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
            Facturación global del SaaS (`#122`)
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
            Libro mayor consolidado de ingresos recurrentes cobrados en USD y comprobantes emitidos a comercios.
          </p>
        </div>
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="Ingresos recaudados (USD)"
            value={summary.collectedUsdFormatted}
            deltaText="Facturas SaaS liquidadas"
            trend="positive"
            icon={<DollarSign className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="MRR Recurrente activo"
            value={summary.mrrUsdFormatted}
            deltaText="Base mensual recurrente"
            trend="positive"
            icon={<TrendingUp className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="Cuentas por cobrar en mora"
            value={summary.pastDueUsdFormatted}
            deltaText={`${summary.pastDueCount} facturas pendientes`}
            trend={summary.pastDueCount > 0 ? "negative" : "neutral"}
            icon={<ShieldAlert className="size-5" />}
            iconTone={summary.pastDueCount > 0 ? "coral" : "peach"}
          />
          <SplitKpiCard
            label="Comprobantes emitidos"
            value={String(invoices.length)}
            deltaText="Serie global SAAS-YYYY"
            trend="positive"
            icon={<CheckCircle2 className="size-5" />}
            iconTone="teal"
          />
        </>
      }
    >
      <section className="split-card overflow-hidden">
        {invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
            <FileSpreadsheet className="size-8 text-[var(--text-muted)]" />
            <p className="text-[14px] font-semibold text-[var(--text-primary)]">
              Sin facturas SaaS emitidas todavía
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                  <th className="px-6 py-3.5">Factura</th>
                  <th className="px-4 py-3.5">Comercio</th>
                  <th className="px-4 py-3.5">Concepto</th>
                  <th className="px-4 py-3.5">Pasarela / Instrumento</th>
                  <th className="px-4 py-3.5">Importe</th>
                  <th className="px-6 py-3.5 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className="hover:bg-[var(--bg-subtle)]/60 transition-colors"
                  >
                    <td className="px-6 py-4 font-mono-tech text-[12.5px] font-bold tabular-nums">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        href={`/admin/stores/${inv.storeId}`}
                        className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-teal-text)]"
                      >
                        {inv.storeName}
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-[var(--text-secondary)]">
                      {inv.description}
                    </td>
                    <td className="px-4 py-4 text-[12px] text-[var(--text-secondary)]">
                      {inv.paymentMethodLabel}
                    </td>
                    <td className="px-4 py-4 font-bold tabular-nums">
                      {inv.amountFormatted}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span
                        className={
                          inv.status === "PAST_DUE"
                            ? "rounded-full bg-[var(--accent-coral-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-coral-text)]"
                            : "rounded-full bg-[var(--accent-green-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-green-text)]"
                        }
                      >
                        {inv.status}
                      </span>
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
