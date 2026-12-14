"use client";

import React from "react";
import Link from "next/link";
import { FileText, Printer } from "lucide-react";
import {
  COMMERCIAL_LEGAL_LIST,
  type LegalDocumentSpec,
} from "@/modules/commercial/legal-documents";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialSiteShell } from "@/modules/commercial/ui/commercial-site-shell";
import { cn } from "@/shared/lib/cn";

interface LegalDocumentViewProps {
  document: LegalDocumentSpec;
  viewer: CommercialViewerSession;
}

/**
 * Reusable Editorial Legal Architecture (`impeccable` `Read` Mode · `#013`, `#014`, `#015`, `#017`).
 * Optimal 68ch reading measure, lateral document switcher, and clean print output.
 */
export function LegalDocumentView({
  document: doc,
  viewer,
}: LegalDocumentViewProps) {
  return (
    <CommercialSiteShell activeNav="legal" viewer={viewer}>
      {/* Dark Command Header */}
      <section className="split-hero-surface border-b border-[var(--border-dark)] text-[var(--text-inverse)] pt-10 pb-14">
        <div className="motion-hero-lead mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <h1 className="text-[28px] sm:text-[38px] font-bold leading-tight tracking-[-0.03em] text-white">
                {doc.title}
              </h1>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--text-header-muted)]">
                {doc.summary}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3.5 py-1.5 font-mono-tech text-[11.5px] text-[var(--text-header-muted)] tabular-nums">
                {doc.version} · Vigente {doc.effectiveDate}
              </span>
              <button
                type="button"
                onClick={() => window.print()}
                className="obsidian-pressable inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-[12px] font-semibold text-[#171B1D] cursor-pointer"
              >
                <Printer className="size-3.5 text-[#0787A4]" />
                <span>Imprimir</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Read-Mode Two-Column Architecture */}
      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 pb-20">
        <div className="-mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Col 4: Legal Framework Switcher & Section TOC */}
          <aside className="split-card-floating lg:col-span-4 divide-y divide-[var(--border-color)] h-fit">
            <div className="p-5">
              <h2 className="text-[13.5px] font-bold text-[var(--text-primary)]">
                Documentos del marco legal
              </h2>
              <nav
                aria-label="Documentos legales de OBSIDIAN"
                className="mt-3 flex flex-col gap-1"
              >
                {COMMERCIAL_LEGAL_LIST.map((item) => {
                  const isCurrent = item.slug === doc.slug;
                  return (
                    <Link
                      key={item.slug}
                      href={`/legal/${item.slug}`}
                      aria-current={isCurrent ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] transition-colors",
                        isCurrent
                          ? "bg-[var(--accent-teal)] text-white font-semibold"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
                      )}
                    >
                      <FileText className="size-3.5 shrink-0" />
                      <span>{item.title}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="p-5">
              <h3 className="text-[13px] font-bold text-[var(--text-primary)]">
                Cláusulas en este documento
              </h3>
              <ul className="mt-2.5 flex flex-col gap-2 text-[12.5px]">
                {doc.sections.map((sec) => (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      className="text-[var(--text-secondary)] hover:text-[var(--accent-teal-text)] hover:underline"
                    >
                      {sec.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Col 8: Optimal 68ch Reading Surface */}
          <article className="split-card-floating lg:col-span-8 p-7 sm:p-10">
            <div className="max-w-[68ch] flex flex-col gap-8">
              {doc.sections.map((sec) => (
                <section
                  key={sec.id}
                  id={sec.id}
                  className="flex flex-col gap-3 border-b border-[var(--border-color)] pb-7 last:border-b-0 last:pb-0"
                >
                  <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                    {sec.heading}
                  </h2>
                  {sec.paragraphs.map((p, idx) => (
                    <p
                      key={`${sec.id}-p-${idx}`}
                      className="text-[14.5px] leading-[1.7] text-[var(--text-secondary)]"
                    >
                      {p}
                    </p>
                  ))}
                  {sec.bullets ? (
                    <ul className="mt-1 list-disc space-y-2 pl-5 text-[14px] leading-[1.65] text-[var(--text-primary)]">
                      {sec.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))}
            </div>
          </article>
        </div>
      </section>
    </CommercialSiteShell>
  );
}
