"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Sparkles,
  Trash2,
  TrendingUp,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import type { AiWorkspaceView } from "@/modules/ai/commerce-ai.service";
import type {
  AiCopyTone,
  AiGenerationKind,
  AiRecommendationStrategy,
  SupportedPanelLocale,
} from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import {
  SplitKpiCard,
  SplitPageFrame,
  type SplitKpiCardProps,
} from "@/shared/ui/split-page-shell";

async function postAiAction(
  storeSlug: string,
  body: Record<string, unknown>,
): Promise<AiWorkspaceView> {
  const res = await fetch(`/api/stores/${storeSlug}/ai`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message ?? "Error en el módulo Commerce AI.");
  }
  return json.workspace;
}

function AiSubNav({
  storeSlug,
  active,
}: {
  storeSlug: string;
  active: "assistant" | "copywriter" | "forecast";
}) {
  const tabs = [
    { id: "assistant", label: "Asistente de Configuración", href: `/stores/${storeSlug}/ai` },
    {
      id: "copywriter",
      label: "Generador de Contenido y Briefs",
      href: `/stores/${storeSlug}/ai/copywriter`,
    },
    {
      id: "forecast",
      label: "Predicción y Recomendaciones",
      href: `/stores/${storeSlug}/ai/forecast`,
    },
  ] as const;

  return (
    <nav
      aria-label="Subnavegación Commerce AI"
      className="mb-5 flex flex-wrap gap-1.5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors",
            active === tab.id
              ? "bg-[#161A1C] text-white"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

function ObsidianAiFrame({
  eyebrow,
  title,
  subtitle,
  storeSlug,
  active,
  kpis,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  storeSlug: string;
  active: "assistant" | "copywriter" | "forecast";
  kpis: readonly SplitKpiCardProps[];
  children: React.ReactNode;
}) {
  return (
    <SplitPageFrame
      headerContent={
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7FE0F5]">
            {eyebrow}
          </p>
          <h1 className="mt-1.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] text-white">
            {title}
          </h1>
          <p className="mt-1.5 text-[14px] text-[var(--text-header-muted)]">
            {subtitle}
          </p>
        </div>
      }
      kpiCards={kpis.map((k) => (
        <SplitKpiCard key={k.label} {...k} />
      ))}
    >
      <AiSubNav storeSlug={storeSlug} active={active} />
      {children}
    </SplitPageFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* AI-01: Asistente Inteligente de Configuración (/ai)                        */
/* -------------------------------------------------------------------------- */
export function StoreAiAssistantView({
  initialData,
}: {
  initialData: AiWorkspaceView;
}) {
  const criticalCount = initialData.forecasts.filter(
    (f) => f.stockoutRisk === "CRITICAL",
  ).length;

  return (
    <ObsidianAiFrame
      eyebrow="Fase 3 · Inteligencia Comercial"
      title="Asistente inteligente de configuración"
      subtitle="Diagnóstico en tiempo real sobre madurez operativa, inventario, impuestos, envíos y automatización IA."
      storeSlug={initialData.store.slug}
      active="assistant"
      kpis={[
        {
          label: "Madurez de tienda",
          value: `${initialData.readiness.score}%`,
          icon: <Compass className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Hitos completados",
          value: `${initialData.readiness.completedCount}/${initialData.readiness.totalCount}`,
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Cuota IA mensual",
          value: `${initialData.quota.usedThisMonth}/${initialData.quota.monthlyQuota}`,
          icon: <Sparkles className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "SKUs en riesgo crítico",
          value: String(criticalCount),
          icon: <AlertTriangle className="size-4" />,
          iconTone: criticalCount > 0 ? "coral" : "teal",
        },
      ]}
    >
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 divide-y divide-[var(--border-subtle)]">
        {initialData.readiness.steps.map((step) => (
          <div
            key={step.key}
            className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
                  step.completed
                    ? "bg-[#E5F4F6] text-[#0787A4]"
                    : "bg-[#FDF3E7] text-[#9E6124]",
                )}
              >
                <CheckCircle2 className="size-4" />
              </span>
              <div>
                <p className="text-[14.5px] font-bold text-[var(--text-primary)]">
                  {step.title}
                </p>
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  {step.hint}
                </p>
              </div>
            </div>

            <Link
              href={step.href}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-semibold",
                step.completed
                  ? "bg-[var(--bg-main)] text-[var(--text-secondary)]"
                  : "bg-[#161A1C] text-white",
              )}
            >
              {step.completed ? "Revisar" : "Completar ahora"}
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        ))}
      </div>
    </ObsidianAiFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* AI-02: Generador de Contenido y Briefs Visuales (/ai/copywriter)           */
/* -------------------------------------------------------------------------- */
export function StoreAiCopywriterView({
  initialData,
}: {
  initialData: AiWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [productId, setProductId] = useState(data.products[0]?.id ?? "");
  const [customTitle, setCustomTitle] = useState("");
  const [categoryHint, setCategoryHint] = useState("Moda & Diseño");
  const [kind, setKind] = useState<AiGenerationKind>("PRODUCT_COPY");
  const [tone, setTone] = useState<AiCopyTone>("EDITORIAL");
  const [locale, setLocale] = useState<SupportedPanelLocale>("es-419");
  const [busy, setBusy] = useState(false);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = await postAiAction(data.store.slug, {
        action: "GENERATE_CONTENT",
        productId: productId || null,
        productTitle: productId ? undefined : customTitle,
        categoryHint,
        kind,
        tone,
        locale,
      });
      setData(next);
      toast.success("Descripción y brief visual generados.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al generar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleApply(generationId: string) {
    setBusy(true);
    try {
      const next = await postAiAction(data.store.slug, {
        action: "APPLY_GENERATION",
        generationId,
      });
      setData(next);
      toast.success("Descripción aplicada al producto del catálogo.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al aplicar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianAiFrame
      eyebrow="Estudio Editorial IA · Copy & Visual"
      title="Generador de descripciones y briefs visuales"
      subtitle="Produce descripciones persuasivas, bullets clave y dirección de arte fotográfica en 1 clic."
      storeSlug={data.store.slug}
      active="copywriter"
      kpis={[
        {
          label: "Generaciones usadas",
          value: String(data.quota.usedThisMonth),
          icon: <Wand2 className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Disponibles este mes",
          value: String(data.quota.remaining),
          icon: <Sparkles className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Plan actual",
          value: data.store.planTier,
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Historial guardado",
          value: String(data.generations.length),
          icon: <TrendingUp className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-6">
        <form
          onSubmit={handleGenerate}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
        >
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="lg:col-span-2 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          >
            <option value="">Producto libre (sin vincular)</option>
            {data.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.status})
              </option>
            ))}
          </select>
          {!productId && (
            <input
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Nombre de la pieza"
              required
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            />
          )}
          <input
            value={categoryHint}
            onChange={(e) => setCategoryHint(e.target.value)}
            placeholder="Categoría / estilo"
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          />
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as AiCopyTone)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          >
            <option value="EDITORIAL">EDITORIAL</option>
            <option value="CONVERSATIONAL">CONVERSATIONAL</option>
            <option value="TECHNICAL">TECHNICAL</option>
            <option value="LUXURY">LUXURY</option>
          </select>
          <select
            value={locale}
            onChange={(e) => setLocale(e.target.value as SupportedPanelLocale)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
          >
            <option value="es-419">es-419</option>
            <option value="es-ES">es-ES</option>
            <option value="pt-BR">pt-BR</option>
            <option value="en-US">en-US</option>
          </select>
          <button
            type="submit"
            disabled={busy}
            onClick={() => setKind("PRODUCT_COPY")}
            className="h-10 rounded-xl bg-[#161A1C] px-4 text-[13px] font-semibold text-white"
          >
            Generar con IA
          </button>
        </form>

        <div className="space-y-4">
          {data.generations.length === 0 ? (
            <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-[13.5px] text-[var(--text-muted)]">
              Genera tu primera ficha de producto o brief de fotografía de estudio.
            </div>
          ) : (
            data.generations.map((g) => (
              <article
                key={g.id}
                className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[15.5px] font-bold text-[var(--text-primary)]">
                      {g.generatedTitle}
                    </p>
                    <p className="font-mono text-[11.5px] text-[var(--text-muted)]">
                      {g.tone} · {g.locale}{" "}
                      {g.appliedAt ? "· APLICADO AL CATÁLOGO" : ""}
                    </p>
                  </div>
                  {g.productId && !g.appliedAt && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleApply(g.id)}
                      className="rounded-xl bg-[#0787A4] px-4 py-1.5 text-[12.5px] font-semibold text-white"
                    >
                      Aplicar al catálogo
                    </button>
                  )}
                </div>
                <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  {g.generatedDescription}
                </p>
                <div className="rounded-xl bg-[var(--bg-main)] p-3 text-[12px] text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">
                    Brief visual de estudio:
                  </strong>{" "}
                  {g.generatedVisualPrompt}
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </ObsidianAiFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* AI-03: Análisis Predictivo y Recomendaciones (/ai/forecast)                */
/* -------------------------------------------------------------------------- */
export function StoreAiForecastView({
  initialData,
}: {
  initialData: AiWorkspaceView;
}) {
  const [data, setData] = useState(initialData);
  const [sourceProductId, setSourceProductId] = useState(
    data.products[0]?.id ?? "",
  );
  const [targetProductId, setTargetProductId] = useState(
    data.products[1]?.id ?? "",
  );
  const [strategy, setStrategy] =
    useState<AiRecommendationStrategy>("CROSS_SELL");
  const [busy, setBusy] = useState(false);

  async function handleSaveRule(e: React.FormEvent) {
    e.preventDefault();
    if (!sourceProductId || !targetProductId) return;
    setBusy(true);
    try {
      const next = await postAiAction(data.store.slug, {
        action: "UPSERT_RECOMMENDATION",
        sourceProductId,
        targetProductId,
        strategy,
      });
      setData(next);
      toast.success("Regla de recomendación guardada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar regla.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ObsidianAiFrame
      eyebrow="Analítica Predictiva & Merchandising · IA"
      title="Predicción de demanda y recomendaciones"
      subtitle="Anticipa quiebres de inventario en aritmética entera y define reglas de venta cruzada."
      storeSlug={data.store.slug}
      active="forecast"
      kpis={[
        {
          label: "SKUs monitoreados",
          value: String(data.forecasts.length),
          icon: <TrendingUp className="size-4" />,
          iconTone: "teal",
        },
        {
          label: "Riesgo crítico",
          value: String(
            data.forecasts.filter((f) => f.stockoutRisk === "CRITICAL").length,
          ),
          icon: <AlertTriangle className="size-4" />,
          iconTone: "coral",
        },
        {
          label: "Reglas activas",
          value: String(data.recommendations.length),
          icon: <Sparkles className="size-4" />,
          iconTone: "peach",
        },
        {
          label: "Moneda proyección",
          value: data.store.currencyCode,
          icon: <CheckCircle2 className="size-4" />,
          iconTone: "teal",
        },
      ]}
    >
      <div className="space-y-6">
        {/* Tabla predictiva */}
        <section className="overflow-x-auto rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="mb-3 text-[15.5px] font-bold text-[var(--text-primary)]">
            Pronóstico de demanda por SKU (30 días)
          </h2>
          <table className="w-full min-w-[680px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                <th className="py-2 pr-3">SKU / Variante</th>
                <th className="py-2 px-3">Stock</th>
                <th className="py-2 px-3">Vendidas 30d</th>
                <th className="py-2 px-3">Vel./día</th>
                <th className="py-2 px-3">Cobertura</th>
                <th className="py-2 px-3">Reposición</th>
                <th className="py-2 pl-3">Riesgo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
              {data.forecasts.map((f) => (
                <tr key={f.variantId}>
                  <td className="py-2.5 pr-3 font-medium text-[var(--text-primary)]">
                    {f.label}{" "}
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      ({f.sku})
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono">{f.stockOnHand}</td>
                  <td className="py-2.5 px-3 font-mono">{f.unitsSold30d}</td>
                  <td className="py-2.5 px-3 font-mono">
                    {f.dailyVelocityDisplay}
                  </td>
                  <td className="py-2.5 px-3 font-mono">{f.daysOfCover} d</td>
                  <td className="py-2.5 px-3 font-mono font-bold">
                    +{f.recommendedReorderQty}
                  </td>
                  <td className="py-2.5 pl-3">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold",
                        f.stockoutRisk === "CRITICAL"
                          ? "bg-[#FCECEB] text-[#E97870]"
                          : f.stockoutRisk === "WARNING"
                            ? "bg-[#FDF3E7] text-[#9E6124]"
                            : "bg-[#E5F4F6] text-[#0787A4]",
                      )}
                    >
                      {f.stockoutRisk}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Reglas de recomendación */}
        <section className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-[15.5px] font-bold text-[var(--text-primary)]">
            Reglas de recomendación inteligente
          </h2>
          <form
            onSubmit={handleSaveRule}
            className="grid grid-cols-1 gap-3 sm:grid-cols-4"
          >
            <select
              value={sourceProductId}
              onChange={(e) => setSourceProductId(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              {data.products.map((p) => (
                <option key={p.id} value={p.id}>
                  Si ve: {p.title}
                </option>
              ))}
            </select>
            <select
              value={targetProductId}
              onChange={(e) => setTargetProductId(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              {data.products.map((p) => (
                <option key={p.id} value={p.id}>
                  Recomendar: {p.title}
                </option>
              ))}
            </select>
            <select
              value={strategy}
              onChange={(e) =>
                setStrategy(e.target.value as AiRecommendationStrategy)
              }
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 text-[13px]"
            >
              <option value="CROSS_SELL">CROSS_SELL</option>
              <option value="UPSELL">UPSELL</option>
              <option value="COMPLEMENTARY">COMPLEMENTARY</option>
            </select>
            <button
              type="submit"
              disabled={busy || data.products.length < 2}
              className="h-10 rounded-xl bg-[#161A1C] px-4 text-[13px] font-semibold text-white"
            >
              Guardar regla
            </button>
          </form>

          <div className="divide-y divide-[var(--border-subtle)]">
            {data.recommendations.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between py-2.5 text-[13px]"
              >
                <span>
                  <strong>{r.sourceTitle}</strong> →{" "}
                  <strong>{r.targetTitle}</strong>{" "}
                  <span className="font-mono text-[11.5px] text-[#0787A4]">
                    ({r.strategy})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const next = await postAiAction(data.store.slug, {
                      action: "DELETE_RECOMMENDATION",
                      ruleId: r.id,
                    });
                    setData(next);
                  }}
                  aria-label="Eliminar regla"
                  className="inline-flex size-8 items-center justify-center rounded-lg bg-[#FCECEB] text-[#E97870]"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ObsidianAiFrame>
  );
}
