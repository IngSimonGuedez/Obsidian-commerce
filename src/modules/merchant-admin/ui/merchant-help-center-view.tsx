"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Headphones,
  Search,
} from "lucide-react";
import {
  filterHelpCenterArticles,
  HELP_CENTER_TOPICS,
  type HelpCenterTopicKey,
} from "@/modules/platform-ops/help-center-catalog";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

/**
 * `#089` Embedded Merchant Help Center & Operational Guides (`/stores/[storeSlug]/support`).
 */
export function MerchantHelpCenterView({
  storeSlug,
  storeName,
}: {
  storeSlug: string;
  storeName: string;
}) {
  const [topic, setTopic] = useState<HelpCenterTopicKey>("ALL");
  const [query, setQuery] = useState("");
  const articles = useMemo(
    () => filterHelpCenterArticles({ topic, query }),
    [topic, query],
  );
  const [selectedId, setSelectedId] = useState<string>("hc-01");

  const activeArticle =
    articles.find((a) => a.id === selectedId) ?? articles[0] ?? null;

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
                Centro de ayuda y documentación operativa
              </h1>
              <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
                Guías paso a paso para operar catálogo, pagos regionales, impuestos y diseño en {storeName}.
              </p>
            </div>

            <Link
              href={`/stores/${storeSlug}/support/tickets`}
              className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-[12.5px] font-semibold text-[#171B1D]"
            >
              <Headphones className="size-4 text-[#0787A4]" />
              <span>Mis tickets de soporte</span>
            </Link>
          </div>

          <div className="relative max-w-2xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[var(--text-header-muted)]" />
            <input
              type="search"
              aria-label="Buscar en el centro de ayuda"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar guía por tema: CSV, SKU, IVA, Mercado Pago, Stripe, WCAG..."
              className="w-full rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] py-3 pl-11 pr-5 text-[13.5px] text-white placeholder:text-[var(--text-header-muted)] focus:border-[#0787A4] focus:outline-none"
            />
          </div>
        </div>
      }
      overlapContent={
        <div className="split-card-floating flex flex-wrap items-center gap-2 px-4 py-3">
          {HELP_CENTER_TOPICS.map((item) => {
            const active = item.key === topic;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTopic(item.key)}
                className={cn(
                  "obsidian-pressable rounded-full px-3.5 py-1.5 text-[12.5px] transition-colors cursor-pointer",
                  active
                    ? "bg-[#0787A4] text-white font-semibold"
                    : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="split-card p-4 lg:col-span-5 flex flex-col gap-2">
          {articles.length === 0 ? (
            <p className="p-4 text-[13px] text-[var(--text-secondary)]">
              No encontramos guías para "{query}". Puedes abrir un ticket directo con el equipo de soporte.
            </p>
          ) : (
            articles.map((art) => {
              const selected = activeArticle?.id === art.id;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setSelectedId(art.id)}
                  className={cn(
                    "rounded-xl border p-4 text-left transition-colors cursor-pointer",
                    selected
                      ? "border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]"
                      : "border-transparent hover:bg-[var(--bg-subtle)]",
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--accent-teal-text)]">
                    <span>{art.topicLabel}</span>
                    <span className="font-mono-tech tabular-nums">
                      {art.readingMinutes} min lectura
                    </span>
                  </div>
                  <p className="mt-1 text-[14px] font-bold text-[var(--text-primary)]">
                    {art.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[12.5px] text-[var(--text-secondary)]">
                    {art.summary}
                  </p>
                </button>
              );
            })
          )}
        </aside>

        <section className="split-card p-6 sm:p-8 lg:col-span-7 flex flex-col justify-between gap-6">
          {activeArticle ? (
            <>
              <div>
                <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--accent-teal-text)]">
                  <BookOpen className="size-4" />
                  <span>{activeArticle.topicLabel}</span>
                  <span>·</span>
                  <span className="font-mono-tech tabular-nums">
                    {activeArticle.readingMinutes} min
                  </span>
                </div>

                <h2 className="mt-2 text-[22px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                  {activeArticle.title}
                </h2>
                <p className="mt-2 text-[14px] leading-relaxed text-[var(--text-secondary)]">
                  {activeArticle.summary}
                </p>

                <ol className="mt-6 flex flex-col gap-3.5">
                  {activeArticle.steps.map((step, index) => (
                    <li
                      key={step}
                      className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-[13.5px] text-[var(--text-primary)]"
                    >
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#161A1C] font-mono-tech text-[11px] font-bold text-white tabular-nums">
                        {index + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>

                <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--accent-peach-soft)] p-4 text-[13px] text-[var(--text-primary)]">
                  <strong>Recomendación práctica:</strong> {activeArticle.tip}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
                <Link
                  href={`/stores/${storeSlug}${activeArticle.relatedRelativePath}`}
                  className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)]"
                >
                  <span>{activeArticle.relatedActionLabel}</span>
                  <ArrowRight className="size-4" />
                </Link>

                <Link
                  href={`/stores/${storeSlug}/support/tickets`}
                  className="text-[12.5px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  ¿Necesitas asistencia personalizada? Abrir ticket →
                </Link>
              </div>
            </>
          ) : (
            <p className="text-[13.5px] text-[var(--text-secondary)]">
              Selecciona un artículo para consultar sus pasos operativos.
            </p>
          )}
        </section>
      </div>
    </SplitPageFrame>
  );
}
