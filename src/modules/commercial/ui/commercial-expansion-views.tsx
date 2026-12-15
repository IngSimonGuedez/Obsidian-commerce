"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  formatUsdMinor,
  SAAS_PLANS_CATALOG,
} from "@/modules/billing/plan-entitlements";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialSiteShell } from "@/modules/commercial/ui/commercial-site-shell";
import type { GlobalThemeCatalogItem } from "@/modules/superadmin/global-themes-providers.service";
import type { SaasPlanTier } from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";

/**
 * `#004` Public Storefront Templates Gallery (`/templates`), synced live with `#127` Superadmin Themes.
 */
export function CommercialTemplatesGalleryView({
  viewer,
  themes,
}: {
  viewer: CommercialViewerSession;
  themes: readonly GlobalThemeCatalogItem[];
}) {
  const [tierFilter, setTierFilter] = useState<"ALL" | SaasPlanTier>("ALL");

  const visible =
    tierFilter === "ALL"
      ? themes
      : themes.filter((t) => t.minPlanTier === tierFilter);

  return (
    <CommercialSiteShell activeNav="templates" viewer={viewer}>
      <section className="split-hero-surface text-white px-5 sm:px-8 lg:px-10 py-14">
        <div className="mx-auto w-full max-w-[1320px] flex flex-col gap-5">
          <div className="max-w-3xl">
            <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.03em] text-white">
              Arquitecturas editoriales listas para vender desde el primer día
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-header-muted)]">
              Cada plantilla de OBSIDIAN cumple contraste WCAG AA, carga instantánea móvil y personalización sin código en vivo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "ALL", label: "Todas las plantillas" },
                { key: "FREE", label: "Incluidas desde Free" },
                { key: "STARTER", label: "Nivel Starter+" },
                { key: "PROFESSIONAL", label: "Nivel Professional+" },
              ] as const
            ).map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => setTierFilter(btn.key)}
                className={cn(
                  "obsidian-pressable rounded-full px-4 py-1.5 text-[12.5px] cursor-pointer",
                  tierFilter === btn.key
                    ? "bg-white text-[#171B1D] font-semibold"
                    : "border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] text-[var(--text-header-muted)] hover:text-white",
                )}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 py-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((tpl) => (
            <article
              key={tpl.templateId}
              className="split-card overflow-hidden flex flex-col justify-between"
            >
              <div>
                <img
                  src={tpl.previewImageUrl}
                  alt={tpl.name}
                  className="h-52 w-full object-cover"
                />
                <div className="p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--accent-teal-soft)] px-3 py-0.5 font-mono-tech text-[11px] font-semibold text-[var(--accent-teal-text)]">
                      Desde plan {tpl.minPlanTier}
                    </span>
                    <span
                      className="size-4 rounded-full border border-[var(--border-subtle)]"
                      style={{ backgroundColor: tpl.accentHex }}
                      title={`Acento ${tpl.accentHex}`}
                    />
                  </div>
                  <h2 className="mt-3 text-[20px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                    {tpl.name}
                  </h2>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                    {tpl.tagline}
                  </p>
                  <p className="mt-3 text-[12px] font-medium text-[var(--text-muted)]">
                    Ideal para: {tpl.idealFor}
                  </p>
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)] px-6 py-4 flex items-center justify-between">
                <Link
                  href={
                    viewer.isAuthenticated
                      ? "/onboarding"
                      : `/auth/register?plan=${tpl.minPlanTier.toLowerCase()}&interval=monthly`
                  }
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--accent-teal-text)]"
                >
                  <span>Usar esta arquitectura</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </CommercialSiteShell>
  );
}

/**
 * `#006` Dedicated Detailed Plan Comparison Matrix (`/pricing/compare`).
 */
export function CommercialPlanCompareView({
  viewer,
}: {
  viewer: CommercialViewerSession;
}) {
  const [annual, setAnnual] = useState(true);

  const rows: ReadonlyArray<{
    readonly feature: string;
    readonly values: Record<SaasPlanTier, string>;
  }> = [
    {
      feature: "Productos publicados en catálogo",
      values: {
        FREE: "Hasta 25",
        STARTER: "Hasta 250",
        PROFESSIONAL: "Hasta 2,500",
        ENTERPRISE: "Ilimitados",
      },
    },
    {
      feature: "Comisión propia del SaaS por venta",
      values: {
        FREE: "0.00%",
        STARTER: "0.00%",
        PROFESSIONAL: "0.00%",
        ENTERPRISE: "0.00%",
      },
    },
    {
      feature: "Tiendas independientes por titular",
      values: {
        FREE: "Hasta 2",
        STARTER: "Hasta 3",
        PROFESSIONAL: "Hasta 10",
        ENTERPRISE: "Hasta 50",
      },
    },
    {
      feature: "Miembros de equipo con acceso",
      values: {
        FREE: "1 titular",
        STARTER: "Hasta 3",
        PROFESSIONAL: "Hasta 10",
        ENTERPRISE: "Hasta 50",
      },
    },
    {
      feature: "Dominio propio con certificado SSL (#070)",
      values: {
        FREE: "Subdominio gratis",
        STARTER: "Incluido",
        PROFESSIONAL: "Incluido",
        ENTERPRISE: "Multi-dominio SSL",
      },
    },
    {
      feature: "Multimoneda ISO 4217 e idiomas (#068–#069)",
      values: {
        FREE: "Moneda base",
        STARTER: "Multimoneda activa",
        PROFESSIONAL: "Multimoneda + glosario",
        ENTERPRISE: "Global completo",
      },
    },
    {
      feature: "Importador CSV ACID y libro Kardex (#037–#038)",
      values: {
        FREE: "Incluido",
        STARTER: "Incluido",
        PROFESSIONAL: "Incluido",
        ENTERPRISE: "Incluido",
      },
    },
    {
      feature: "Analítica, embudo y detección Dead Stock (#071–#075)",
      values: {
        FREE: "Resumen base",
        STARTER: "Suite completa",
        PROFESSIONAL: "Suite + exportación CSV",
        ENTERPRISE: "Suite + SLA dedicado",
      },
    },
  ];

  return (
    <CommercialSiteShell activeNav="pricing" viewer={viewer}>
      <section className="split-hero-surface text-white px-5 sm:px-8 lg:px-10 py-14">
        <div className="mx-auto w-full max-w-[1320px] flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="text-[32px] sm:text-[40px] font-bold leading-[1.12] tracking-[-0.03em] text-white">
              Comparativa técnica y comercial de planes
            </h1>
            <p className="mt-3 text-[15px] text-[var(--text-header-muted)]">
              Todos los niveles operan con aislamiento multi-tenant estricto y 0% de comisión propia de plataforma.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1 text-[12.5px]">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={cn(
                "rounded-full px-4 py-1.5 cursor-pointer",
                !annual ? "bg-white text-[#171B1D] font-semibold" : "text-white",
              )}
            >
              Mensual
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={cn(
                "rounded-full px-4 py-1.5 cursor-pointer",
                annual ? "bg-white text-[#171B1D] font-semibold" : "text-white",
              )}
            >
              Anual (-20%)
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 py-12">
        <div className="split-card overflow-x-auto p-6">
          <table className="w-full min-w-[720px] text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-[var(--border-subtle)]">
                <th className="pb-4 pr-4 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                  Capacidad / Límite
                </th>
                {SAAS_PLANS_CATALOG.map((plan) => {
                  const priceMinor = annual
                    ? plan.yearlyMonthlyEquivalentUsdMinor
                    : plan.monthlyUsdMinor;
                  return (
                    <th key={plan.tier} className="pb-4 px-3">
                      <p className="text-[16px] font-bold text-[var(--text-primary)]">
                        {plan.name}
                      </p>
                      <p className="font-mono-tech text-[13px] font-semibold text-[var(--accent-teal-text)] tabular-nums">
                        {formatUsdMinor(priceMinor)}/mes
                      </p>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map((r) => (
                <tr key={r.feature}>
                  <td className="py-3.5 pr-4 font-semibold text-[var(--text-primary)]">
                    {r.feature}
                  </td>
                  {SAAS_PLANS_CATALOG.map((plan) => (
                    <td
                      key={plan.tier}
                      className="py-3.5 px-3 text-[var(--text-secondary)] tabular-nums"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="size-3.5 text-[var(--accent-teal)]" />
                        {r.values[plan.tier]}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </CommercialSiteShell>
  );
}

/**
 * `#012` Executive Commercial Demo & Migration Request (`/demo`).
 */
export function CommercialDemoRequestView({
  viewer,
}: {
  viewer: CommercialViewerSession;
}) {
  const [fullName, setFullName] = useState("");
  const [workEmail, setWorkEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [countryCode, setCountryCode] = useState("CO");
  const [message, setMessage] = useState(
    "Deseamos evaluar migración de catálogo, dominios propios y pasarelas locales.",
  );
  const [referenceCode, setReferenceCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmitDemo(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/commercial/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          workEmail,
          companyName,
          countryCode,
          monthlyVolumeBand: "SCALING_10K_100K",
          topic: "ENTERPRISE_MIGRATION",
          message,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo agendar la demostración.",
        );
      }
      setReferenceCode(payload.lead?.referenceCode ?? "DEMO-2026-OK");
      toast.success("Solicitud de demostración registrada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al enviar solicitud.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <CommercialSiteShell activeNav="demo" viewer={viewer}>
      <section className="split-hero-surface text-white px-5 sm:px-8 lg:px-10 py-14">
        <div className="mx-auto w-full max-w-[1320px] max-w-3xl">
          <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.03em] text-white">
            Agenda una sesión técnica de arquitectura y migración guiada
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-header-muted)]">
            Recorre en vivo el aislamiento multi-tenant, la importación CSV de tu catálogo actual, configuración fiscal LATAM y dominios con SSL.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 py-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="split-card p-6 flex flex-col gap-3">
            <Sparkles className="size-5 text-[var(--accent-teal)]" />
            <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
              Qué revisaremos en 30 minutos
            </h2>
            <ul className="mt-2 flex flex-col gap-2.5 text-[13.5px] text-[var(--text-secondary)]">
              <li>1. Simulación de precios e impuestos en tu moneda local ISO 4217.</li>
              <li>2. Migración sin caída de catálogo por CSV y redirecciones 301.</li>
              <li>3. Conexión de Stripe, Mercado Pago y transferencias verificables.</li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-7">
          {referenceCode ? (
            <div className="split-card p-8 flex flex-col gap-4">
              <CheckCircle2 className="size-8 text-[var(--accent-teal)]" />
              <h2 className="text-[22px] font-bold text-[var(--text-primary)]">
                Solicitud de demostración confirmada
              </h2>
              <p className="text-[14px] text-[var(--text-secondary)]">
                Código de referencia:{" "}
                <strong className="font-mono-tech text-[var(--text-primary)]">
                  {referenceCode}
                </strong>
                . Nuestro equipo de ingeniería comercial te contactará con horarios disponibles.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitDemo}
              className="split-card p-7 flex flex-col gap-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
                  <span>Nombre completo</span>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Valeria Mendoza"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
                  <span>Correo corporativo</span>
                  <input
                    required
                    type="email"
                    value={workEmail}
                    onChange={(e) => setWorkEmail(e.target.value)}
                    placeholder="valeria@marca.co"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[13px]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="sm:col-span-2 flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
                  <span>Empresa o marca</span>
                  <input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Atelier Norte SAS"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
                  <span>País ISO</span>
                  <input
                    required
                    maxLength={2}
                    value={countryCode}
                    onChange={(e) =>
                      setCountryCode(e.target.value.toUpperCase())
                    }
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 font-mono-tech text-[13px]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
                <span>Objetivos de tu operación</span>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-[13px]"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="obsidian-pressable inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--btn-teal-bg)] px-6 text-[13.5px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
              >
                {submitting ? "Registrando solicitud..." : "Solicitar demostración guiada"}
              </button>
            </form>
          )}
        </div>
      </section>
    </CommercialSiteShell>
  );
}
