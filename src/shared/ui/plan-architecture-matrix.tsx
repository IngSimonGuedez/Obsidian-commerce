"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/cn";

export type BillingCycle = "monthly" | "yearly";

interface SaasPlanTier {
  id: string;
  code: string;
  name: string;
  editorialTag: string;
  monthlyUsd: number;
  yearlyUsd: number;
  featured?: boolean;
  specs: string[];
}

const SAAS_TIERS: SaasPlanTier[] = [
  {
    id: "free",
    code: "01",
    name: "Free",
    editorialTag: "Validación inicial",
    monthlyUsd: 0,
    yearlyUsd: 0,
    specs: ["Hasta 25 productos", "Subdominio gratuito", "1 administrador", "Pagos manuales y Stripe"],
  },
  {
    id: "starter",
    code: "02",
    name: "Starter",
    editorialTag: "Operación directa",
    monthlyUsd: 29,
    yearlyUsd: 23,
    specs: ["Hasta 500 productos", "Mercado Pago + Stripe", "3 miembros de equipo", "Reportes básicos de ventas"],
  },
  {
    id: "professional",
    code: "03",
    name: "Professional",
    editorialTag: "Escala regional y marca",
    monthlyUsd: 79,
    yearlyUsd: 63,
    featured: true,
    specs: ["Catálogo ilimitado", "Dominio personalizado SSL", "Multimoneda LATAM + USD", "Automatización y webhooks"],
  },
  {
    id: "enterprise",
    code: "04",
    name: "Enterprise",
    editorialTag: "Arquitectura internacional",
    monthlyUsd: 249,
    yearlyUsd: 199,
    specs: ["Multi-storefront y B2B", "POS multisucursal", "SLA dedicado 99.95%", "API pública sin límites"],
  },
];

/**
 * Asymmetrical Architectural Pricing Ledger (`#005` / `#086`).
 * Breaks the cliché 3-equal-card pricing template by laying standard tiers directly
 * on the background separated by 1px mineral hairlines, stepping ONLY the focal tier
 * forward inside a 1px warm amber elevated slab.
 */
export function PlanArchitectureMatrix() {
  const [cycle, setCycle] = useState<BillingCycle>("yearly");
  const [selectedPlan, setSelectedPlan] = useState<string>("professional");

  return (
    <div className="flex flex-col gap-8">
      {/* Minimalist Underline Billing Switch */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-4">
        <div>
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-obsidian-muted">
            Estructura Comercial Multi-tenant
          </span>
          <h3 className="mt-1 text-2xl font-light tracking-[-0.025em] text-obsidian-smoke">
            Planes escalables{" "}
            <span className="font-editorial italic text-obsidian-amber">sin fricción</span>
          </h3>
        </div>

        <div role="tablist" aria-label="Ciclo de facturación" className="flex items-center gap-6">
          {(
            [
              { id: "monthly", label: "Facturación mensual" },
              { id: "yearly", label: "Facturación anual (20% menos)" },
            ] as const
          ).map((item) => {
            const active = cycle === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setCycle(item.id)}
                className={cn(
                  "relative min-h-9 pb-1 text-xs tracking-wide transition-colors cursor-pointer",
                  active ? "text-obsidian-smoke" : "text-obsidian-muted hover:text-obsidian-secondary",
                )}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-obsidian-turquoise" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Architectural Columns (Only Featured Tier Stepped Forward in 1px Bronze Frame) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-0 border-t border-b border-[var(--hairline-subtle)]">
        {SAAS_TIERS.map((tier, idx) => {
          const price = cycle === "yearly" ? tier.yearlyUsd : tier.monthlyUsd;
          const isCurrent = selectedPlan === tier.id;

          return (
            <article
              key={tier.id}
              data-plan-tier={tier.id}
              className={cn(
                "flex flex-col justify-between gap-8 p-7 transition-colors",
                tier.featured
                  ? "obsidian-elevated-slab border border-[var(--frame-amber)] xl:-my-3 z-10"
                  : cn(
                      "bg-transparent",
                      idx > 0 && "md:border-l border-[var(--hairline-subtle)]",
                    ),
              )}
            >
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-xs text-obsidian-muted">
                    {tier.code}
                  </span>
                  {tier.featured && (
                    <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-obsidian-amber">
                      Recomendado
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="text-xl font-medium text-obsidian-smoke">{tier.name}</h4>
                  <p className="font-editorial italic text-base text-obsidian-amber mt-0.5">
                    {tier.editorialTag}
                  </p>
                </div>

                <div className="flex items-baseline gap-1.5 border-b border-[var(--hairline-subtle)] pb-5">
                  <span
                    data-testid={`plan-price-${tier.id}`}
                    className="text-4xl font-light tracking-[-0.03em] text-obsidian-smoke tabular-nums"
                  >
                    ${price}
                  </span>
                  <span className="text-xs text-obsidian-muted">
                    USD / mes{cycle === "yearly" && price > 0 ? " (anual)" : ""}
                  </span>
                </div>

                <ul className="flex flex-col gap-2.5 text-xs text-obsidian-secondary">
                  {tier.specs.map((spec) => (
                    <li key={spec} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-1.5 h-[1px] w-3 shrink-0",
                          tier.featured ? "bg-obsidian-turquoise" : "bg-obsidian-mid",
                        )}
                      />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                variant={tier.featured ? "turquoise" : "architectural"}
                className="w-full"
                onClick={() => {
                  setSelectedPlan(tier.id);
                  toast.success(`Plan ${tier.name} (${cycle === "yearly" ? "Anual" : "Mensual"}) seleccionado`);
                }}
              >
                <span>{isCurrent ? "Plan activo" : `Elegir ${tier.name}`}</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
