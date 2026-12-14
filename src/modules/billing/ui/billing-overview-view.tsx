"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Layers,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import type { SubscriptionWorkspacePayload } from "@/modules/billing/billing-saas.service";
import { BillingSubnav } from "@/modules/billing/ui/billing-subnav";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

interface BillingOverviewViewProps {
  initialData: SubscriptionWorkspacePayload;
}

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

function daysUntil(iso: string | null): number {
  if (!iso) return 0;
  const diff = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
}

function providerLabel(provider: string): string {
  return provider === "MERCADO_PAGO_SUBSCRIPTIONS"
    ? "Mercado Pago Suscripciones"
    : "Stripe Billing";
}

function statusMeta(status: SubscriptionWorkspacePayload["subscription"]["status"]) {
  switch (status) {
    case "TRIALING":
      return {
        label: "En prueba gratuita (14 días)",
        pillClass:
          "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border border-[var(--accent-teal)]/25",
      };
    case "PAST_DUE":
      return {
        label: "Pago pendiente · Gracia 7 días",
        pillClass:
          "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)] border border-[var(--accent-coral)]/35",
      };
    case "CANCELED":
      return {
        label: "Suscripción cancelada",
        pillClass:
          "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-strong)]",
      };
    default:
      return {
        label: "Suscripción activa",
        pillClass:
          "bg-[var(--accent-green-soft)] text-[var(--accent-green-text)] border border-[var(--accent-green)]/25",
      };
  }
}

export function BillingOverviewView({ initialData }: BillingOverviewViewProps) {
  const router = useRouter();
  const [data, setData] = useState<SubscriptionWorkspacePayload>(initialData);
  const [busyAction, setBusyAction] = useState<"cancel" | "retry" | null>(null);

  const isOwner = data.role === "OWNER";
  const sub = data.subscription;
  const usage = data.usage;
  const badge = statusMeta(sub.status);
  const defaultMethod =
    data.paymentMethods.find((m) => m.isDefault) ?? data.paymentMethods[0] ?? null;
  const latestInvoice = data.invoices[0] ?? null;
  const pastDueInvoice =
    data.invoices.find((inv) => inv.status === "PAST_DUE") ?? null;

  async function handleToggleCancelAtPeriodEnd(nextCancel: boolean) {
    if (!isOwner || busyAction) return;
    setBusyAction("cancel");
    try {
      const res = await fetch(
        `/api/stores/${data.store.slug}/billing/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cancelAtPeriodEnd: nextCancel }),
        },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo actualizar la renovación.",
        );
      }
      setData(payload);
      toast.success(
        nextCancel
          ? "Cancelación programada al cierre del período actual"
          : "Renovación automática reactivada",
        {
          description: nextCancel
            ? `Conservarás todos los beneficios del plan ${sub.planName} hasta el ${formatShortDate(sub.currentPeriodEnd)}.`
            : "Tu tienda continuará operando sin interrupciones al finalizar el ciclo.",
        },
      );
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Error al actualizar la suscripción.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRetryPastDue() {
    if (!isOwner || !pastDueInvoice || busyAction) return;
    setBusyAction("retry");
    try {
      const res = await fetch(
        `/api/stores/${data.store.slug}/billing/invoices/${pastDueInvoice.id}/pay`,
        { method: "POST" },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo procesar el cobro pendiente.",
        );
      }
      setData(payload);
      toast.success("Pago regularizado y suscripción restaurada", {
        description: `Factura ${pastDueInvoice.invoiceNumber} liquidada correctamente.`,
      });
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Fallo al regularizar la factura.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  const quotaRows = [
    {
      id: "products",
      title: "Piezas de catálogo activas y en borrador",
      subtitle:
        usage.maxProducts === null
          ? "Capacidad abierta sin tope comercial"
          : "Las piezas archivadas no consumen cupo del plan",
      used: usage.activeOrDraftProducts,
      limit: usage.maxProducts,
      exceeded: usage.exceedsProductCap,
    },
    {
      id: "team",
      title: "Miembros del equipo con acceso operativo",
      subtitle: "Titular, administradores, editores de catálogo y soporte",
      used: usage.teamMembersCount,
      limit: usage.maxTeamMembers,
      exceeded: usage.teamMembersCount > usage.maxTeamMembers,
    },
    {
      id: "stores",
      title: "Comercios independientes bajo tu titularidad",
      subtitle: "Aislamiento multi-tenant estricto por tienda",
      used: usage.ownedStoresCount,
      limit: usage.maxStoresOwned,
      exceeded: usage.ownedStoresCount > usage.maxStoresOwned,
    },
  ] as const;

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <BillingSubnav storeSlug={data.store.slug} active="overview" />
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3 py-1 text-[12px] font-medium text-[var(--text-header-muted)]">
              <span>0% comisión propia SaaS</span>
            </span>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
                Suscripción y cuotas operativas
              </h1>
              <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
                Control en tiempo real del nivel contratado, consumo de catálogo y ciclo de renovación de{" "}
                <strong className="font-semibold text-white">
                  {data.store.name}
                </strong>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/stores/${data.store.slug}/billing/plans`}
                className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-[#171B1D] hover:bg-[#F2F4F5]"
              >
                <Layers className="size-4 text-[#0787A4]" />
                <span>Cambiar de plan</span>
              </Link>
            </div>
          </div>
        </div>
      }
      overlapContent={
        <section
          aria-label="Resumen del contrato SaaS"
          className="split-card-floating overflow-hidden"
        >
          <div className="grid grid-cols-1 divide-y divide-[var(--border-color)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            {/* Left: Active Plan & Tariff */}
            <div className="p-6 lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold",
                    badge.pillClass,
                  )}
                >
                  {sub.status === "PAST_DUE" ? (
                    <ShieldAlert className="size-3.5 shrink-0" />
                  ) : sub.status === "TRIALING" ? (
                    <Sparkles className="size-3.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="size-3.5 shrink-0" />
                  )}
                  <span>{badge.label}</span>
                </span>
                <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                  {sub.billingInterval === "YEARLY"
                    ? "Ciclo Anual · -20%"
                    : "Ciclo Mensual"}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <h2 className="text-[26px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
                    Plan {sub.planName}
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                    Pasarela activa: {providerLabel(sub.billingProvider)}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-[28px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
                    {sub.priceUsdFormatted}
                  </p>
                  <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
                    {sub.planTier === "FREE"
                      ? "sin cargo recurrente"
                      : sub.billingInterval === "YEARLY"
                        ? "por año (USD)"
                        : "por mes (USD)"}
                  </p>
                </div>
              </div>
            </div>

            {/* Middle: Cycle Dates / Trial / Grace */}
            <div className="p-6 lg:col-span-4 flex flex-col justify-between gap-3">
              <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--text-secondary)]">
                <CalendarClock className="size-4 text-[var(--accent-teal)]" />
                <span>
                  {sub.status === "TRIALING"
                    ? "Vencimiento de prueba gratuita"
                    : sub.status === "PAST_DUE"
                      ? "Límite de ventana de gracia"
                      : sub.cancelAtPeriodEnd
                        ? "Baja programada al finalizar ciclo"
                        : "Próximo corte de facturación"}
                </span>
              </div>

              <div>
                <p className="text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                  {sub.status === "TRIALING"
                    ? formatShortDate(sub.trialEndsAt ?? sub.currentPeriodEnd)
                    : sub.status === "PAST_DUE"
                      ? formatShortDate(
                          sub.gracePeriodEndsAt ?? sub.currentPeriodEnd,
                        )
                      : sub.planTier === "FREE"
                        ? "Vigencia continua"
                        : formatShortDate(sub.currentPeriodEnd)}
                </p>
                <p className="mt-1 text-[12.5px] text-[var(--text-secondary)] tabular-nums">
                  {sub.status === "TRIALING"
                    ? `Restan ${daysUntil(sub.trialEndsAt ?? sub.currentPeriodEnd)} días de prueba sin tarjeta.`
                    : sub.status === "PAST_DUE"
                      ? `Tu tienda sigue vendiendo durante ${daysUntil(sub.gracePeriodEndsAt)} días de gracia.`
                      : sub.planTier === "FREE"
                        ? "Disponible para escalar a Starter o Professional en cualquier momento."
                        : `Período iniciado el ${formatShortDate(sub.currentPeriodStart)}.`}
                </p>
              </div>
            </div>

            {/* Right: Renewal & Cancellation Control (`CB-02`) */}
            <div className="p-6 lg:col-span-3 flex flex-col justify-between gap-4 bg-[var(--bg-subtle)]/55">
              <div>
                <p className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                  {sub.planTier === "FREE"
                    ? "Prueba 14 días gratis"
                    : sub.cancelAtPeriodEnd
                      ? "Renovación pausada"
                      : "Renovación automática"}
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                  {sub.planTier === "FREE"
                    ? sub.trialUsed
                      ? "Escala límites de catálogo e integrantes cuando lo requieras."
                      : "Activa Starter o Professional con 14 días sin tarjeta."
                    : sub.cancelAtPeriodEnd
                      ? "Al vencer el período pasarás a Free sin perder productos."
                      : "Puedes programar la baja a fin de ciclo conservando tus días pagados."}
                </p>
              </div>

              {sub.planTier === "FREE" ? (
                <Link
                  href={`/stores/${data.store.slug}/billing/plans`}
                  className="obsidian-pressable inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--btn-teal-bg)] px-4 text-[12.5px] font-semibold text-[var(--btn-teal-text)] hover:brightness-110"
                >
                  <span>Explorar planes</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              ) : sub.cancelAtPeriodEnd ? (
                <button
                  type="button"
                  disabled={!isOwner || busyAction === "cancel"}
                  onClick={() => handleToggleCancelAtPeriodEnd(false)}
                  className="obsidian-pressable inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--btn-teal-bg)] px-4 text-[12.5px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw
                    className={cn(
                      "size-3.5",
                      busyAction === "cancel" && "animate-spin",
                    )}
                  />
                  <span>Reactivar renovación</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!isOwner || busyAction === "cancel"}
                  onClick={() => handleToggleCancelAtPeriodEnd(true)}
                  className="obsidian-pressable inline-flex min-h-9 w-full items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 text-[12.5px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral-text)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>Cancelar a fin de ciclo</span>
                </button>
              )}
            </div>
          </div>
        </section>
      }
    >
      <div className="flex flex-col gap-6">
        {/* RF-02: PAST_DUE 7-Day Grace Alert (Full perimeter border, zero one-sided bar) */}
        {sub.status === "PAST_DUE" ? (
          <div
            role="alert"
            className="flex flex-col gap-4 rounded-2xl border border-[var(--accent-coral)]/40 bg-[var(--accent-coral-soft)] p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-card)] text-[var(--accent-coral-text)]">
                <ShieldAlert className="size-5" />
              </div>
              <div>
                <h2 className="text-[14px] font-bold text-[var(--text-primary)]">
                  Cobro recurrente rechazado — Ventana de gracia activa (7 días)
                </h2>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                  Tu tienda pública sigue operando y recibiendo pedidos con normalidad hasta el{" "}
                  <strong className="font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatShortDate(sub.gracePeriodEndsAt)}
                  </strong>
                  . Actualiza tu medio de pago o reintenta la factura pendiente para evitar pasar al plan Free.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {pastDueInvoice && isOwner ? (
                <button
                  type="button"
                  disabled={busyAction === "retry"}
                  onClick={handleRetryPastDue}
                  className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 text-[12.5px] font-semibold text-[var(--bg-card)] cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={cn(
                      "size-3.5",
                      busyAction === "retry" && "animate-spin",
                    )}
                  />
                  <span>Regularizar pago ahora</span>
                </button>
              ) : null}
              <Link
                href={`/stores/${data.store.slug}/billing/payment-methods`}
                className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 text-[12.5px] font-semibold text-[var(--text-primary)]"
              >
                <span>Actualizar tarjeta</span>
              </Link>
            </div>
          </div>
        ) : null}

        {/* CB-03: Non-Destructive Downgrade Excess Warning */}
        {usage.exceedsProductCap ? (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-2xl border border-[var(--accent-peach-text)]/30 bg-[var(--accent-peach-soft)] p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-card)] text-[var(--accent-peach-text)]">
                <AlertTriangle className="size-5" />
              </div>
              <div>
                <h2 className="text-[14px] font-bold text-[var(--text-primary)]">
                  Catálogo por encima del cupo actual ({usage.activeOrDraftProducts} / {usage.maxProducts} piezas)
                </h2>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                  Tus{" "}
                  <strong className="font-semibold text-[var(--text-primary)] tabular-nums">
                    {usage.excessProductsCount} piezas excedentes
                  </strong>{" "}
                  permanecen intactas y seguras (cero pérdida de datos), pero el alta de nuevas piezas queda pausada hasta archivar ítems o subir de plan.
                </p>
              </div>
            </div>

            <Link
              href={`/stores/${data.store.slug}/billing/plans`}
              className="obsidian-pressable inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--btn-teal-bg)] px-4 text-[12.5px] font-semibold text-[var(--btn-teal-text)]"
            >
              <span>Ampliar cupo</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        ) : null}

        {/* Main Asymmetric 8 / 4 Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Col 8: Live Entitlements & Quota Consumption Ledger */}
          <section className="split-card lg:col-span-8 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] px-6 py-5">
              <div>
                <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  Consumo de capacidades del plan
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                  Métricas calculadas en vivo contra las tablas operativas de tu comercio.
                </p>
              </div>
              {!isOwner ? (
                <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-[11.5px] font-medium text-[var(--text-secondary)]">
                  Vista de lectura ({data.role})
                </span>
              ) : null}
            </div>

            <div className="divide-y divide-[var(--border-color)]">
              {quotaRows.map((row) => {
                const ratio =
                  row.limit === null
                    ? 18
                    : Math.min(100, Math.round((row.used / Math.max(1, row.limit)) * 100));

                return (
                  <div
                    key={row.id}
                    className="flex flex-col gap-3 px-6 py-5"
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <div>
                        <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                          {row.title}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                          {row.subtitle}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={cn(
                            "font-mono-tech text-[16px] font-bold tabular-nums",
                            row.exceeded
                              ? "text-[var(--accent-coral-text)]"
                              : "text-[var(--text-primary)]",
                          )}
                        >
                          {row.used.toLocaleString("es-419")}
                        </span>
                        <span className="font-mono-tech text-[13px] text-[var(--text-muted)] tabular-nums">
                          {" "}
                          /{" "}
                          {row.limit === null
                            ? "Ilimitado"
                            : row.limit.toLocaleString("es-419")}
                        </span>
                      </div>
                    </div>

                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
                      role="progressbar"
                      aria-label={row.title}
                      aria-valuenow={row.used}
                      aria-valuemin={0}
                      aria-valuemax={row.limit ?? Math.max(100, row.used)}
                    >
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-300 ease-out",
                          row.exceeded
                            ? "bg-[var(--accent-coral)]"
                            : ratio >= 85 && row.limit !== null
                              ? "bg-[var(--accent-peach-text)]"
                              : "bg-[var(--accent-teal)]",
                        )}
                        style={{ width: `${Math.max(4, ratio)}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {/* Commission Zero Row */}
              <div className="flex items-center justify-between gap-4 bg-[var(--bg-subtle)]/45 px-6 py-4">
                <div>
                  <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                    Comisión por transacción propia de OBSIDIAN
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Solo aplican las tarifas estándar directas de Stripe, Mercado Pago o tu banco receptor.
                  </p>
                </div>
                <span className="rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 font-mono-tech text-[12.5px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                  0.00%
                </span>
              </div>
            </div>
          </section>

          {/* Col 4: Linked Instrument & Latest Invoice Rail */}
          <aside className="split-card lg:col-span-4 divide-y divide-[var(--border-color)] overflow-hidden flex flex-col justify-between">
            <div className="p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Medio de pago principal
                </h2>
                <CreditCard className="size-4 text-[var(--accent-teal)]" />
              </div>

              {defaultMethod ? (
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/60 px-4 py-3.5">
                  <div>
                    <p className="text-[13.5px] font-bold text-[var(--text-primary)] tabular-nums">
                      {defaultMethod.brand} •••• {defaultMethod.last4}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-[var(--text-secondary)] tabular-nums">
                      Vence {String(defaultMethod.expMonth).padStart(2, "0")}/
                      {defaultMethod.expYear} · {defaultMethod.holderName}
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--accent-teal-text)]">
                    Principal
                  </span>
                </div>
              ) : (
                <p className="text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                  Aún no has vinculado una tarjeta o cuenta tokenizada para renovaciones automáticas.
                </p>
              )}

              <Link
                href={`/stores/${data.store.slug}/billing/payment-methods`}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--accent-teal-text)] hover:underline w-fit"
              >
                <span>Gestionar bóveda de pagos</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            <div className="p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
                  Último comprobante SaaS
                </h2>
                <FileSpreadsheet className="size-4 text-[var(--text-muted)]" />
              </div>

              {latestInvoice ? (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono-tech text-[12.5px] font-semibold text-[var(--text-primary)] tabular-nums">
                      {latestInvoice.invoiceNumber}
                    </span>
                    <span className="text-[14px] font-bold text-[var(--text-primary)] tabular-nums">
                      {latestInvoice.amountFormatted}
                    </span>
                  </div>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    {latestInvoice.description}
                  </p>
                  <p className="text-[11.5px] text-[var(--text-muted)] tabular-nums">
                    Emitido el {formatShortDate(latestInvoice.createdAt)}
                  </p>
                </div>
              ) : (
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  Sin facturas emitidas todavía en este comercio.
                </p>
              )}

              <Link
                href={`/stores/${data.store.slug}/billing/invoices`}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--accent-teal-text)] hover:underline w-fit"
              >
                <span>Ver historial completo ({data.invoices.length})</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </SplitPageFrame>
  );
}
