"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Minus, ShieldCheck, Sparkles } from "lucide-react";
import {
  SAAS_PLANS_CATALOG,
  formatUsdMinor,
} from "@/modules/billing/plan-entitlements";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialSiteShell } from "@/modules/commercial/ui/commercial-site-shell";
import type { SaasBillingInterval } from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";

interface CommercialPricingViewProps {
  viewer: CommercialViewerSession;
}

const COMPARISON_ROWS: ReadonlyArray<{
  feature: string;
  values: readonly [string, string, string, string];
}> = [
  {
    feature: "Piezas publicadas y en borrador",
    values: ["Hasta 25", "Hasta 250", "Hasta 2,500", "Ilimitadas"],
  },
  {
    feature: "Tiendas independientes por titular",
    values: ["Hasta 2", "Hasta 3", "Hasta 10", "Hasta 50"],
  },
  {
    feature: "Miembros del equipo con acceso",
    values: ["1 titular", "Hasta 3", "Hasta 10", "Hasta 50"],
  },
  {
    feature: "Comisión propia por venta OBSIDIAN",
    values: ["0.00%", "0.00%", "0.00%", "0.00%"],
  },
  {
    feature: "Variantes cartesianas por pieza",
    values: ["Hasta 60 (3 ejes)", "Hasta 60 (3 ejes)", "Hasta 60 (3 ejes)", "Hasta 60 (3 ejes)"],
  },
  {
    feature: "Fotografías por producto",
    values: ["Hasta 8", "Hasta 8", "Hasta 8", "Hasta 8"],
  },
  {
    feature: "Productos físicos y digitales",
    values: ["Incluido", "Incluido", "Incluido", "Incluido"],
  },
  {
    feature: "Libro Kardex de inventario auditable",
    values: ["Incluido", "Incluido", "Incluido", "Incluido"],
  },
  {
    feature: "Pasarelas Stripe, Mercado Pago y Manual",
    values: ["Incluido", "Incluido", "Incluido", "Incluido"],
  },
  {
    feature: "Dominio comercial personalizado",
    values: ["—", "Habilitado", "Habilitado", "Multi-dominio"],
  },
  {
    feature: "Prueba gratuita sin tarjeta",
    values: ["Gratis siempre", "14 días", "14 días", "14 días"],
  },
  {
    feature: "Nivel de soporte y SLA",
    values: [
      "Tickets estándar",
      "Soporte comercial",
      "Prioritario < 12h",
      "Ejecutivo dedicado 99.95%",
    ],
  },
];

export function CommercialPricingView({ viewer }: CommercialPricingViewProps) {
  const [interval, setInterval] = useState<SaasBillingInterval>("MONTHLY");

  return (
    <CommercialSiteShell activeNav="pricing" viewer={viewer}>
      {/* Dark Command Header with Cycle Switcher (`RF-01`) */}
      <section className="split-hero-surface border-b border-[var(--border-dark)] text-[var(--text-inverse)] pt-10 pb-20">
        <div className="motion-hero-lead mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-[30px] sm:text-[44px] font-bold leading-tight tracking-[-0.03em] text-white">
                Precios transparentes en USD, 0% comisión propia por venta
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-header-muted)]">
                Empieza gratis sin vencimiento o prueba cualquiera de nuestros planes comerciales durante 14 días sin ingresar tarjeta de crédito.
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Frecuencia de facturación comercial"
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
                Mensual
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
                  Ahorra 20%
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Overlapping 4-Plan Commercial Cards (`#005`) */}
      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 pb-14">
        <div className="motion-kpi-wave -mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {SAAS_PLANS_CATALOG.map((plan) => {
            const monthlyDisplayMinor =
              interval === "YEARLY"
                ? plan.yearlyMonthlyEquivalentUsdMinor
                : plan.monthlyUsdMinor;

            const intervalSlug = interval === "YEARLY" ? "yearly" : "monthly";
            const planHref = viewer.isAuthenticated
              ? viewer.primaryStoreSlug
                ? `/stores/${viewer.primaryStoreSlug}/billing/plans`
                : "/stores"
              : `/auth/register?plan=${plan.tier.toLowerCase()}&interval=${intervalSlug}`;

            return (
              <article
                key={plan.tier}
                className={cn(
                  "split-card-floating flex flex-col justify-between p-6",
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
                    {plan.recommended ? (
                      <span className="shrink-0 rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-teal-text)]">
                        Más elegido
                      </span>
                    ) : null}
                  </div>

                  <div className="border-y border-[var(--border-color)] py-4">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-[34px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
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
                          ? `Facturado ${formatUsdMinor(plan.yearlyTotalUsdMinor)} al año (20% dto.)`
                          : `Facturación mensual flexible en USD`}
                    </p>
                  </div>

                  <ul className="flex flex-col gap-2.5 text-[12.5px] text-[var(--text-primary)]">
                    {plan.highlights.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-[var(--accent-teal)]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-2">
                  <Link
                    href={planHref}
                    data-testid={`pricing-cta-${plan.tier.toLowerCase()}`}
                    className={cn(
                      "obsidian-pressable inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full px-4 text-[13px] font-semibold",
                      plan.recommended
                        ? "bg-[var(--btn-teal-bg)] text-[var(--btn-teal-text)] hover:brightness-110"
                        : "bg-[var(--text-primary)] text-[var(--bg-card)] hover:opacity-90",
                    )}
                  >
                    <span>
                      {viewer.isAuthenticated
                        ? `Gestionar ${plan.name}`
                        : plan.tier === "FREE"
                          ? "Comenzar gratis"
                          : "Probar 14 días gratis"}
                    </span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {/* Guarantee Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] px-6 py-4 text-[12.5px] text-[var(--text-secondary)]">
          <div className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
            <Sparkles className="size-4 text-[var(--accent-teal)]" />
            <span>
              14 días de prueba gratuita sin tarjeta en Starter, Professional y Enterprise.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-[var(--accent-teal)]" />
            <span>
              Pasarelas compatibles: Stripe Billing (Global USD) y Mercado Pago Suscripciones (LATAM).
            </span>
          </div>
        </div>
      </section>

      {/* Integrated `#006` Detailed Plan Comparison Table */}
      <section
        id="compare"
        aria-label="Comparativa detallada de planes"
        className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 pb-20"
      >
        <div className="mb-5">
          <h2 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
            Comparativa completa de capacidades y límites
          </h2>
          <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
            Todos los planes comparten la misma seguridad criptográfica, velocidad SSR y política de 0% comisión propia.
          </p>
        </div>

        <div className="split-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-subtle)]/70 text-[12.5px] font-bold text-[var(--text-primary)]">
                  <th className="px-6 py-4 w-[32%]">Capacidad operativa</th>
                  <th className="px-4 py-4">Free</th>
                  <th className="px-4 py-4">Starter</th>
                  <th className="px-4 py-4 text-[var(--accent-teal-text)]">
                    Professional
                  </th>
                  <th className="px-6 py-4">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[13px]">
                {COMPARISON_ROWS.map((row) => (
                  <tr
                    key={row.feature}
                    className="hover:bg-[var(--bg-subtle)]/45 transition-colors"
                  >
                    <td className="px-6 py-3.5 font-semibold text-[var(--text-primary)]">
                      {row.feature}
                    </td>
                    {row.values.map((val, idx) => (
                      <td
                        key={`${row.feature}-${idx}`}
                        className={cn(
                          "px-4 py-3.5 tabular-nums",
                          idx === 3 && "px-6",
                          idx === 2
                            ? "font-semibold text-[var(--text-primary)] bg-[var(--accent-teal-soft)]/25"
                            : "text-[var(--text-secondary)]",
                        )}
                      >
                        {val === "—" ? (
                          <Minus
                            className="size-4 text-[var(--text-muted)]"
                            aria-label="No incluido"
                          />
                        ) : (
                          val
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </CommercialSiteShell>
  );
}
