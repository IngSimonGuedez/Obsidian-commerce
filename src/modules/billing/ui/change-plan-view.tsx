"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import type { SubscriptionWorkspacePayload } from "@/modules/billing/billing-saas.service";
import {
  evaluatePlanDowngradeImpact,
  formatUsdMinor,
} from "@/modules/billing/plan-entitlements";
import { BillingSubnav } from "@/modules/billing/ui/billing-subnav";
import type {
  SaasBillingInterval,
  SaasBillingProvider,
  SaasPlanTier,
} from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

interface ChangePlanViewProps {
  initialData: SubscriptionWorkspacePayload;
}

export function ChangePlanView({ initialData }: ChangePlanViewProps) {
  const router = useRouter();
  const [data, setData] = useState<SubscriptionWorkspacePayload>(initialData);
  const [interval, setInterval] = useState<SaasBillingInterval>(
    initialData.subscription.billingInterval,
  );
  const [provider, setProvider] = useState<SaasBillingProvider>(
    initialData.subscription.billingProvider,
  );
  const [useFreeTrial, setUseFreeTrial] = useState<boolean>(
    !initialData.subscription.trialUsed &&
      initialData.subscription.planTier === "FREE",
  );
  const [pendingTier, setPendingTier] = useState<SaasPlanTier | null>(null);
  // CB-01: Persistent intent nonce regenerated only after a completed mutation
  const [intentNonce, setIntentNonce] = useState<string>(() =>
    `chg_${Date.now().toString(36)}`,
  );

  const isOwner = data.role === "OWNER";
  const trialEligible = !data.subscription.trialUsed;

  const downgradeWarnings = useMemo(() => {
    const map = new Map<SaasPlanTier, number>();
    for (const plan of data.plansCatalog) {
      const impact = evaluatePlanDowngradeImpact({
        targetTier: plan.tier,
        currentActiveOrDraftProducts: data.usage.activeOrDraftProducts,
      });
      if (impact.exceedsProductCap) {
        map.set(plan.tier, impact.excessProductsCount);
      }
    }
    return map;
  }, [data.plansCatalog, data.usage.activeOrDraftProducts]);

  async function handleSelectPlan(targetTier: SaasPlanTier) {
    if (!isOwner || pendingTier) return;
    setPendingTier(targetTier);

    const activateTrial =
      trialEligible && useFreeTrial && targetTier !== "FREE";
    const idempotencyKey = `${intentNonce}_${targetTier}_${interval}_${activateTrial ? "trial" : "paid"}`;

    try {
      const res = await fetch(
        `/api/stores/${data.store.slug}/billing/change-plan`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idempotencyKey,
            targetTier,
            billingInterval: interval,
            billingProvider: provider,
            startTrial: activateTrial,
          }),
        },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo actualizar el plan comercial.",
        );
      }

      setData(payload);
      setIntentNonce(`chg_${Date.now().toString(36)}`);
      if (activateTrial) {
        setUseFreeTrial(false);
      }

      toast.success(
        activateTrial
          ? `Prueba gratuita de 14 días activada en ${payload.subscription.planName}`
          : `Plan actualizado a ${payload.subscription.planName}`,
        {
          description: activateTrial
            ? "Sin cargo hoy. Tus nuevos límites ya están habilitados en catálogo y equipo."
            : `Ciclo ${interval === "YEARLY" ? "anual (-20%)" : "mensual"} confirmado sin pérdida de datos.`,
        },
      );
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al cambiar de plan.",
      );
    } finally {
      setPendingTier(null);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <BillingSubnav storeSlug={data.store.slug} active="plans" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3 py-1 text-[12px] font-medium text-[var(--text-header-muted)]">
              <ShieldCheck className="size-3.5 text-[#5CE0A8]" />
              <span>Precios en USD · 0% comisión propia</span>
            </span>
          </div>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
                Arquitectura de planes comerciales
              </h1>
              <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
                Escala o ajusta el nivel de{" "}
                <strong className="font-semibold text-white">
                  {data.store.name}
                </strong>{" "}
                en segundos. Los cambios de nivel jamás eliminan productos ni historial transaccional.
              </p>
            </div>

            {/* Monthly vs Annual (-20%) Cycle Toggle */}
            <div
              role="radiogroup"
              aria-label="Frecuencia de facturación"
              className="inline-flex items-center rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1 self-start lg:self-auto"
            >
              <button
                type="button"
                role="radio"
                aria-checked={interval === "MONTHLY"}
                onClick={() => setInterval("MONTHLY")}
                className={cn(
                  "obsidian-pressable rounded-full px-4 py-1.5 text-[12.5px] cursor-pointer transition-colors",
                  interval === "MONTHLY"
                    ? "bg-white text-[#171B1D] font-semibold"
                    : "text-[var(--text-header-muted)] hover:text-white font-medium",
                )}
              >
                Facturación mensual
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={interval === "YEARLY"}
                onClick={() => setInterval("YEARLY")}
                className={cn(
                  "obsidian-pressable inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] cursor-pointer transition-colors",
                  interval === "YEARLY"
                    ? "bg-white text-[#171B1D] font-semibold"
                    : "text-[var(--text-header-muted)] hover:text-white font-medium",
                )}
              >
                <span>Anual</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums",
                    interval === "YEARLY"
                      ? "bg-[#E5F4F6] text-[#056C84]"
                      : "bg-white/10 text-[#7FE0F5]",
                  )}
                >
                  -20%
                </span>
              </button>
            </div>
          </div>
        </div>
      }
      overlapContent={
        <section
          aria-label="Condiciones de contratación y pasarela"
          className="split-card-floating px-6 py-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
        >
          {/* Gateway Selector (`A2`: Stripe Billing vs Mercado Pago Suscripciones) */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--text-secondary)]">
              <CreditCard className="size-4 text-[var(--accent-teal)]" />
              <span>Pasarela de suscripción:</span>
            </span>

            <div className="inline-flex rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                aria-pressed={provider === "STRIPE_BILLING"}
                onClick={() => setProvider("STRIPE_BILLING")}
                className={cn(
                  "obsidian-pressable rounded-full px-3.5 py-1 text-[12px] cursor-pointer transition-colors",
                  provider === "STRIPE_BILLING"
                    ? "bg-[var(--bg-card)] text-[var(--text-primary)] font-semibold shadow-2xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                Stripe Billing (Global USD)
              </button>
              <button
                type="button"
                aria-pressed={provider === "MERCADO_PAGO_SUBSCRIPTIONS"}
                onClick={() => setProvider("MERCADO_PAGO_SUBSCRIPTIONS")}
                className={cn(
                  "obsidian-pressable rounded-full px-3.5 py-1 text-[12px] cursor-pointer transition-colors",
                  provider === "MERCADO_PAGO_SUBSCRIPTIONS"
                    ? "bg-[var(--bg-card)] text-[var(--text-primary)] font-semibold shadow-2xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                Mercado Pago Suscripciones
              </button>
            </div>
          </div>

          {/* 14-day Free Trial Toggle without card (`A5`) */}
          {trialEligible ? (
            <label className="inline-flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={useFreeTrial}
                onChange={(e) => setUseFreeTrial(e.target.checked)}
                className="size-4 rounded accent-[var(--accent-teal)] cursor-pointer"
              />
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--text-primary)]">
                <Sparkles className="size-4 text-[var(--accent-teal)]" />
                <span>
                  Iniciar con 14 días de prueba gratis sin tarjeta (US$ 0.00 hoy)
                </span>
              </span>
            </label>
          ) : (
            <span className="text-[12px] font-medium text-[var(--text-secondary)]">
              Piezas actuales en catálogo:{" "}
              <strong className="font-semibold text-[var(--text-primary)] tabular-nums">
                {data.usage.activeOrDraftProducts}
              </strong>
            </span>
          )}
        </section>
      }
    >
      <div className="flex flex-col gap-6">
        {!isOwner ? (
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-5 py-4 text-[13px] text-[var(--text-secondary)]">
            Estás visualizando los planes con rol{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              {data.role}
            </strong>
            . Únicamente el propietario titular (OWNER) puede confirmar cambios de suscripción.
          </div>
        ) : null}

        {/* 4-Column Architectural Commercial Matrix */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {data.plansCatalog.map((plan) => {
            const isCurrentTier = data.subscription.planTier === plan.tier;
            const isCurrentExact =
              isCurrentTier &&
              (plan.tier === "FREE" ||
                data.subscription.billingInterval === interval);

            const monthlyDisplayMinor =
              interval === "YEARLY"
                ? plan.yearlyMonthlyEquivalentUsdMinor
                : plan.monthlyUsdMinor;

            const excessCount = downgradeWarnings.get(plan.tier) ?? 0;
            const isLoading = pendingTier === plan.tier;

            return (
              <article
                key={plan.tier}
                className={cn(
                  "split-card flex flex-col justify-between p-6 transition-colors",
                  plan.recommended
                    ? "border-2 border-[var(--accent-teal)]"
                    : "border border-[var(--border-color)]",
                )}
              >
                <div className="flex flex-col gap-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                        {plan.name}
                      </h2>
                      <p className="mt-1 text-[12.5px] leading-snug text-[var(--text-secondary)]">
                        {plan.tagline}
                      </p>
                    </div>

                    {isCurrentTier ? (
                      <span className="shrink-0 rounded-full bg-[var(--accent-green-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-green-text)]">
                        Actual
                      </span>
                    ) : plan.recommended ? (
                      <span className="shrink-0 rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-teal-text)]">
                        Recomendado
                      </span>
                    ) : null}
                  </div>

                  {/* Price Block */}
                  <div className="border-y border-[var(--border-color)] py-4">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-[32px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
                        {formatUsdMinor(monthlyDisplayMinor)}
                      </span>
                      <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">
                        / mes
                      </span>
                    </div>

                    <p className="mt-1.5 text-[11.5px] text-[var(--text-secondary)] tabular-nums">
                      {plan.tier === "FREE"
                        ? "US$ 0.00 permanente · Sin tarjeta"
                        : interval === "YEARLY"
                          ? `Facturado anualmente (${formatUsdMinor(plan.yearlyTotalUsdMinor)}/año · ahorras 20%)`
                          : `Facturación mensual (${formatUsdMinor(plan.monthlyUsdMinor)}/mes)`}
                    </p>
                  </div>

                  {/* Specs & Highlights */}
                  <ul className="flex flex-col gap-2.5 text-[12.5px] text-[var(--text-primary)]">
                    {plan.highlights.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-[var(--accent-teal)]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  {/* CB-03 Non-Destructive Downgrade Notice */}
                  {excessCount > 0 && !isCurrentTier ? (
                    <div className="rounded-xl border border-[var(--accent-peach-text)]/30 bg-[var(--accent-peach-soft)] p-3 text-[11.5px] leading-relaxed text-[var(--text-primary)]">
                      <div className="flex items-center gap-1.5 font-bold text-[var(--accent-peach-text)]">
                        <AlertTriangle className="size-3.5 shrink-0" />
                        <span>Bajada sin pérdida de datos</span>
                      </div>
                      <p className="mt-1 text-[var(--text-secondary)]">
                        Tienes{" "}
                        <strong className="font-semibold text-[var(--text-primary)] tabular-nums">
                          {data.usage.activeOrDraftProducts} piezas
                        </strong>{" "}
                        (supera el tope de {plan.limits.maxProducts} en {excessCount}). Ninguna pieza se borrará; solo se pausará crear nuevas.
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="mt-6 pt-2">
                  <button
                    type="button"
                    disabled={!isOwner || isCurrentExact || Boolean(pendingTier)}
                    onClick={() => handleSelectPlan(plan.tier)}
                    className={cn(
                      "obsidian-pressable inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full px-4 text-[13px] font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
                      isCurrentExact
                        ? "border border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                        : plan.recommended
                          ? "bg-[var(--btn-teal-bg)] text-[var(--btn-teal-text)] hover:brightness-110"
                          : "bg-[var(--text-primary)] text-[var(--bg-card)] hover:opacity-90",
                    )}
                  >
                    {isCurrentExact ? (
                      <span>Plan activo en este ciclo</span>
                    ) : isLoading ? (
                      <span>Procesando cambio...</span>
                    ) : trialEligible && useFreeTrial && plan.tier !== "FREE" ? (
                      <>
                        <Zap className="size-3.5" />
                        <span>Probar 14 días gratis</span>
                      </>
                    ) : isCurrentTier ? (
                      <span>
                        Cambiar a ciclo {interval === "YEARLY" ? "anual" : "mensual"}
                      </span>
                    ) : (
                      <span>Activar {plan.name}</span>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </SplitPageFrame>
  );
}
