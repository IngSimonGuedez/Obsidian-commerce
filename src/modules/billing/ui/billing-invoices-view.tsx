"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  DollarSign,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import type { SubscriptionWorkspacePayload } from "@/modules/billing/billing-saas.service";
import { formatUsdMinor } from "@/modules/billing/plan-entitlements";
import { BillingSubnav } from "@/modules/billing/ui/billing-subnav";
import { cn } from "@/shared/lib/cn";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";

interface BillingInvoicesViewProps {
  initialData: SubscriptionWorkspacePayload;
}

type InvoiceFilter = "ALL" | "PAID" | "PAST_DUE";

function formatShortDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("es-419", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function BillingInvoicesView({ initialData }: BillingInvoicesViewProps) {
  const router = useRouter();
  const [data, setData] = useState<SubscriptionWorkspacePayload>(initialData);
  const [filter, setFilter] = useState<InvoiceFilter>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialData.invoices[0]?.id ?? null,
  );
  const [payingId, setPayingId] = useState<string | null>(null);

  const isOwner = data.role === "OWNER";

  const filteredInvoices = useMemo(() => {
    if (filter === "ALL") return data.invoices;
    return data.invoices.filter((inv) => inv.status === filter);
  }, [data.invoices, filter]);

  const selectedInvoice = useMemo(() => {
    return (
      data.invoices.find((inv) => inv.id === selectedId) ??
      filteredInvoices[0] ??
      null
    );
  }, [data.invoices, filteredInvoices, selectedId]);

  const totalPaidMinor = useMemo(
    () =>
      data.invoices
        .filter((i) => i.status === "PAID")
        .reduce((acc, i) => acc + i.amountMinor, 0),
    [data.invoices],
  );
  const paidCount = useMemo(
    () => data.invoices.filter((i) => i.status === "PAID").length,
    [data.invoices],
  );
  const pastDueCount = useMemo(
    () => data.invoices.filter((i) => i.status === "PAST_DUE").length,
    [data.invoices],
  );

  async function handlePayPastDue(invoiceId: string, invoiceNumber: string) {
    if (!isOwner || payingId) return;
    setPayingId(invoiceId);
    try {
      const res = await fetch(
        `/api/stores/${data.store.slug}/billing/invoices/${invoiceId}/pay`,
        { method: "POST" },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo liquidar la factura.",
        );
      }
      setData(payload);
      setSelectedId(invoiceId);
      toast.success(`Factura ${invoiceNumber} pagada correctamente`, {
        description: "Tu suscripción ha vuelto a estado Activa.",
      });
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al procesar el pago.",
      );
    } finally {
      setPayingId(null);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <BillingSubnav storeSlug={data.store.slug} active="invoices" />
            <div className="inline-flex items-center rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1">
              {(
                [
                  { id: "ALL", label: "Todas" },
                  { id: "PAID", label: "Pagadas" },
                  { id: "PAST_DUE", label: "Pago pendiente" },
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
                      : "text-[var(--text-header-muted)] hover:text-white font-medium",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Libro de facturas y recibos SaaS
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Comprobantes emitidos por tu suscripción a OBSIDIAN para{" "}
              <strong className="font-semibold text-white">
                {data.store.name}
              </strong>
              , listos para descarga o impresión contable.
            </p>
          </div>
        </div>
      }
      kpiCards={
        <>
          <SplitKpiCard
            label="Facturado acumulado"
            value={formatUsdMinor(totalPaidMinor)}
            deltaText="Liquidado en USD"
            trend="positive"
            icon={<DollarSign className="size-5" />}
            iconTone="teal"
            sparkline={[15, 19, 19, 49, 49]}
          />
          <SplitKpiCard
            label="Comprobantes pagados"
            value={String(paidCount)}
            deltaText="Recibos emitidos"
            trend="positive"
            icon={<CheckCircle2 className="size-5" />}
            iconTone="teal"
          />
          <SplitKpiCard
            label="Facturas en mora"
            value={String(pastDueCount)}
            deltaText={
              pastDueCount > 0 ? "Requiere regularización" : "Sin deuda vencida"
            }
            trend={pastDueCount > 0 ? "negative" : "neutral"}
            icon={<ShieldAlert className="size-5" />}
            iconTone={pastDueCount > 0 ? "coral" : "peach"}
          />
          <SplitKpiCard
            label="Tarifa actual de ciclo"
            value={data.subscription.priceUsdFormatted}
            deltaText={`Plan ${data.subscription.planName}`}
            trend="neutral"
            icon={<Wallet className="size-5" />}
            iconTone="peach"
          />
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Col 7: SaaS Invoices Ledger */}
        <section className="split-card lg:col-span-7 overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-4">
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Movimientos de suscripción ({filteredInvoices.length})
            </h2>
          </div>

          {filteredInvoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
              <FileSpreadsheet className="size-8 text-[var(--text-muted)]" />
              <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                No hay facturas para este filtro
              </p>
              <p className="max-w-sm text-[12.5px] text-[var(--text-secondary)]">
                Cuando actives un plan comercial o prueba gratuita aparecerán aquí tus comprobantes numerados.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                    <th className="px-5 py-3.5">Comprobante</th>
                    <th className="px-4 py-3.5">Concepto</th>
                    <th className="px-4 py-3.5">Importe</th>
                    <th className="px-4 py-3.5">Estado</th>
                    <th className="px-5 py-3.5 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] text-[13px]">
                  {filteredInvoices.map((inv) => {
                    const isSelected = selectedInvoice?.id === inv.id;
                    return (
                      <tr
                        key={inv.id}
                        onClick={() => setSelectedId(inv.id)}
                        className={cn(
                          "cursor-pointer transition-colors",
                          isSelected
                            ? "bg-[var(--accent-teal-soft)]/45"
                            : "hover:bg-[var(--bg-subtle)]/70",
                        )}
                      >
                        <td className="px-5 py-4">
                          <p className="font-mono-tech text-[12.5px] font-bold text-[var(--text-primary)] tabular-nums">
                            {inv.invoiceNumber}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[var(--text-secondary)] tabular-nums">
                            {formatShortDate(inv.createdAt)}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="font-semibold text-[var(--text-primary)]">
                            {inv.description}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[var(--text-secondary)]">
                            {inv.paymentMethodLabel}
                          </p>
                        </td>

                        <td className="px-4 py-4 font-bold text-[var(--text-primary)] tabular-nums">
                          {inv.amountFormatted}
                        </td>

                        <td className="px-4 py-4">
                          {inv.status === "PAST_DUE" ? (
                            <span className="inline-flex items-center rounded-full bg-[var(--accent-coral-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-coral-text)]">
                              Pago pendiente
                            </span>
                          ) : inv.status === "VOID" ? (
                            <span className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                              Anulada
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-[var(--accent-green-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-green-text)]">
                              Pagada
                            </span>
                          )}
                        </td>

                        <td
                          className="px-5 py-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {inv.status === "PAST_DUE" && isOwner ? (
                            <button
                              type="button"
                              disabled={payingId === inv.id}
                              onClick={() =>
                                handlePayPastDue(inv.id, inv.invoiceNumber)
                              }
                              className="obsidian-pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-3.5 py-1.5 text-[11.5px] font-semibold text-[var(--bg-card)] cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw
                                className={cn(
                                  "size-3",
                                  payingId === inv.id && "animate-spin",
                                )}
                              />
                              <span>Regularizar</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedId(inv.id)}
                              className="rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-1 text-[11.5px] font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                            >
                              Ver recibo
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Col 5: Printable SaaS Receipt Sheet */}
        <aside className="split-card lg:col-span-5 p-6 flex flex-col justify-between gap-6">
          {selectedInvoice ? (
            <>
              <div className="flex flex-col gap-5">
                <div className="flex items-start justify-between gap-3 border-b border-[var(--border-color)] pb-4">
                  <div>
                    <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
                      Comprobante fiscal SaaS
                    </h2>
                    <p className="mt-0.5 font-mono-tech text-[12px] text-[var(--text-secondary)] tabular-nums">
                      {selectedInvoice.invoiceNumber}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="obsidian-pressable inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    <Printer className="size-3.5 text-[var(--accent-teal)]" />
                    <span>Imprimir / PDF</span>
                  </button>
                </div>

                <dl className="grid grid-cols-2 gap-4 text-[12.5px]">
                  <div>
                    <dt className="text-[var(--text-secondary)]">Emisor</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                      OBSIDIAN Commerce SaaS
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-secondary)]">Comercio</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                      {data.store.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-secondary)]">
                      Período cubierto
                    </dt>
                    <dd className="mt-0.5 font-medium text-[var(--text-primary)] tabular-nums">
                      {formatShortDate(selectedInvoice.periodStart)} —{" "}
                      {formatShortDate(selectedInvoice.periodEnd)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-secondary)]">
                      Instrumento / Pasarela
                    </dt>
                    <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                      {selectedInvoice.paymentMethodLabel}
                    </dd>
                  </div>
                </dl>

                <div className="border-y border-[var(--border-color)] py-4 flex flex-col gap-2.5 text-[13px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[var(--text-primary)] font-medium">
                      {selectedInvoice.description}
                    </span>
                    <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                      {selectedInvoice.amountFormatted}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 text-[12px] text-[var(--text-secondary)]">
                    <span>Comisión propia de plataforma (0%)</span>
                    <span className="tabular-nums">US$ 0.00</span>
                  </div>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-[14px] font-bold text-[var(--text-primary)]">
                    Total facturado (USD)
                  </span>
                  <span className="text-[24px] font-bold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                    {selectedInvoice.amountFormatted}
                  </span>
                </div>
              </div>

              <p className="text-[11.5px] leading-relaxed text-[var(--text-muted)]">
                Documento válido como soporte interno de suscripción tecnológica SaaS. Liquidado el{" "}
                <span className="tabular-nums">
                  {formatShortDate(
                    selectedInvoice.paidAt ?? selectedInvoice.createdAt,
                  )}
                </span>
                .
              </p>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <FileSpreadsheet className="size-7 text-[var(--text-muted)]" />
              <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Selecciona una factura para previsualizar el recibo
              </p>
            </div>
          )}
        </aside>
      </div>
    </SplitPageFrame>
  );
}
