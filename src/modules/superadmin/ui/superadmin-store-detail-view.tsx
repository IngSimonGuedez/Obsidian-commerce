"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import type { SuperadminStoreGovernanceDetail } from "@/modules/superadmin/superadmin.service";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

interface SuperadminStoreDetailViewProps {
  initialDetail: SuperadminStoreGovernanceDetail;
}

export function SuperadminStoreDetailView({
  initialDetail,
}: SuperadminStoreDetailViewProps) {
  const router = useRouter();
  const [detail, setDetail] =
    useState<SuperadminStoreGovernanceDetail>(initialDetail);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { store, financials, subscription } = detail;
  const isSuspended = store.status === "SUSPENDED";

  async function handleStatusMutation(action: "SUSPEND" | "REACTIVATE") {
    if (submitting) return;
    if (reason.trim().length < 8) {
      toast.error(
        "Ingresa un motivo explícito de al menos 8 caracteres para registrar en auditoría.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/stores/${store.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason: reason.trim() }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo actualizar el comercio.",
        );
      }
      setDetail(payload);
      setReason("");
      toast.success(
        action === "SUSPEND"
          ? `Comercio ${store.name} suspendido y storefront bloqueado`
          : `Comercio ${store.name} reactivado`,
      );
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al ejecutar acción.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-4">
          <Link
            href="/admin/stores"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-header-muted)] hover:text-white w-fit"
          >
            <ArrowLeft className="size-3.5" />
            <span>Volver al listado de comercios</span>
          </Link>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-[28px] sm:text-[36px] font-bold leading-tight tracking-[-0.03em] text-white">
                {store.name}
              </h1>
              <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
                Titular: {store.ownerFullName} ({store.ownerEmail}) · Ruta pública{" "}
                <code className="font-mono-tech text-white">/s/{store.slug}</code>
              </p>
            </div>

            <Link
              href={`/s/${store.slug}`}
              target="_blank"
              className="obsidian-pressable inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-5 text-[13px] font-semibold text-[#171B1D] w-fit"
            >
              <span>Abrir escaparate público</span>
              <ArrowUpRight className="size-4 text-[#0787A4]" />
            </Link>
          </div>
        </div>
      }
      overlapContent={
        <section className="split-card-floating overflow-hidden">
          <div className="grid grid-cols-1 divide-y divide-[var(--border-color)] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div className="p-5">
              <p className="text-[11.5px] font-semibold text-[var(--text-secondary)]">
                Estado operativo
              </p>
              <p
                className={cn(
                  "mt-1.5 text-[20px] font-bold",
                  isSuspended
                    ? "text-[var(--accent-coral-text)]"
                    : "text-[var(--accent-green-text)]",
                )}
              >
                {store.status}
              </p>
              <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                {store.countryCode} · Moneda {store.currencyCode}
              </p>
            </div>

            <div className="p-5">
              <p className="text-[11.5px] font-semibold text-[var(--text-secondary)]">
                Suscripción SaaS
              </p>
              <p className="mt-1.5 text-[20px] font-bold text-[var(--text-primary)]">
                {subscription.planTier}
              </p>
              <p className="mt-1 text-[12px] text-[var(--text-secondary)] tabular-nums">
                {subscription.priceUsdFormatted} ({subscription.status})
              </p>
            </div>

            <div className="p-5">
              <p className="text-[11.5px] font-semibold text-[var(--text-secondary)]">
                Volumen bruto liquidado
              </p>
              <p className="mt-1.5 text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                {financials.grossPaidVolumeFormatted}
              </p>
              <p className="mt-1 text-[12px] text-[var(--text-secondary)] tabular-nums">
                {financials.totalOrdersCount} pedidos totales
              </p>
            </div>

            <div className="p-5">
              <p className="text-[11.5px] font-semibold text-[var(--text-secondary)]">
                Catálogo activo
              </p>
              <p className="mt-1.5 text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                {store.productsCount} piezas
              </p>
              <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                Aislamiento multi-tenant verificado
              </p>
            </div>
          </div>
        </section>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Col 5: Audited Store Suspension / Reactivation Control (`RF-01`) */}
        <section className="split-card lg:col-span-5 p-6 flex flex-col gap-5 h-fit">
          <div className="flex items-start gap-3 border-b border-[var(--border-color)] pb-4">
            {isSuspended ? (
              <ShieldAlert className="mt-0.5 size-5 shrink-0 text-[var(--accent-coral-text)]" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[var(--accent-teal)]" />
            )}
            <div>
              <h2 className="text-[16.5px] font-bold text-[var(--text-primary)]">
                Control de estado y cumplimiento (`RF-01`)
              </h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                Toda suspensión bloquea de inmediato la tienda pública y el checkout, dejando constancia firmada en auditoría.
              </p>
            </div>
          </div>

          {isSuspended && store.suspensionReason ? (
            <div className="rounded-xl border border-[var(--accent-coral)]/40 bg-[var(--accent-coral-soft)] p-4 text-[12.5px]">
              <p className="font-bold text-[var(--accent-coral-text)]">
                Motivo vigente de suspensión:
              </p>
              <p className="mt-1 text-[var(--text-primary)]">
                {store.suspensionReason}
              </p>
            </div>
          ) : null}

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="gov-reason"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Motivo explícito para auditoría (mín. 8 caracteres) *
            </label>
            <textarea
              id="gov-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                isSuspended
                  ? "Ej. Verificación documental aprobada por cumplimiento..."
                  : "Ej. Suspensión preventiva por reporte verificable de fraude (#017)..."
              }
              className="studio-control w-full rounded-xl px-3.5 py-2.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          {isSuspended ? (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleStatusMutation("REACTIVATE")}
              className="obsidian-pressable min-h-10 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? "Reactivando..."
                : "Reactivar comercio y restaurar storefront"}
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleStatusMutation("SUSPEND")}
              className="obsidian-pressable min-h-10 rounded-full border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] px-5 text-[13px] font-semibold text-[var(--accent-coral-text)] cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? "Aplicando suspensión..."
                : "Suspender preventivamente este comercio"}
            </button>
          )}
        </section>

        {/* Col 7: Store Audit Trail & Support Tickets */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <section className="split-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-[var(--accent-teal)]" />
                <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                  Bitácora de auditoría del comercio
                </h2>
              </div>
            </div>

            {detail.recentAudit.length === 0 ? (
              <p className="px-6 py-8 text-[13px] text-[var(--text-secondary)]">
                Sin eventos registrados para este comercio.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-color)] text-[12.5px]">
                {detail.recentAudit.map((a) => (
                  <li key={a.id} className="px-6 py-3.5 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech font-bold text-[var(--text-primary)]">
                        {a.action}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {new Date(a.createdAt).toLocaleString("es-419")}
                      </span>
                    </div>
                    <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {JSON.stringify(a.metadata)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="split-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-4">
              <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                Tickets de soporte del comercio ({detail.recentTickets.length})
              </h2>
              <Link
                href="/admin/support"
                className="text-[12.5px] font-semibold text-[var(--accent-teal-text)] hover:underline"
              >
                Abrir bandeja global
              </Link>
            </div>

            {detail.recentTickets.length === 0 ? (
              <p className="px-6 py-8 text-[13px] text-[var(--text-secondary)]">
                Este comercio no tiene solicitudes de soporte abiertas.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-color)] text-[13px]">
                {detail.recentTickets.map((t) => (
                  <li
                    key={t.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {t.subject}
                      </p>
                      <p className="font-mono-tech text-[11.5px] text-[var(--text-secondary)]">
                        {t.ticketNumber} · Prioridad {t.priority}
                      </p>
                    </div>
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-secondary)]">
                      {t.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </SplitPageFrame>
  );
}
