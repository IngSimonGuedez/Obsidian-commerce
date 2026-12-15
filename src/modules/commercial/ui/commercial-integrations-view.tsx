"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Layers, Search, ShieldCheck } from "lucide-react";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialSiteShell } from "@/modules/commercial/ui/commercial-site-shell";
import type { MarketplaceAppView } from "@/modules/tenants/apps-webhooks.service";
import { cn } from "@/shared/lib/cn";

export function CommercialIntegrationsView({
  viewer,
  apps,
}: {
  viewer: CommercialViewerSession;
  apps: readonly MarketplaceAppView[];
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("TODAS");

  const categories = useMemo(() => {
    const unique = Array.from(new Set(apps.map((a) => a.category)));
    return ["TODAS", ...unique];
  }, [apps]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps.filter((app) => {
      const catOk =
        selectedCategory === "TODAS" || app.category === selectedCategory;
      const qOk =
        !q ||
        app.name.toLowerCase().includes(q) ||
        app.summary.toLowerCase().includes(q) ||
        app.developer.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [apps, query, selectedCategory]);

  return (
    <CommercialSiteShell activeNav="integrations" viewer={viewer}>
      <section className="bg-[var(--bg-header)] text-[var(--text-inverse)] pb-24 pt-12">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7FE0F5]">
                Ecosistema de Integraciones · #008
              </p>
              <h1 className="mt-2.5 text-[34px] sm:text-[42px] font-bold tracking-[-0.03em] leading-[1.1] text-white">
                Conecta tu tienda con analítica, mensajería y ERP en un clic
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-header-muted)]">
                Aplicaciones auditadas por OBSIDIAN, webhooks firmados con HMAC-SHA256 y credenciales API aisladas por comercio.
              </p>
            </div>
            <Link
              href={viewer.primaryStoreSlug ? `/stores/${viewer.primaryStoreSlug}/apps` : "/auth/register"}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[13.5px] font-semibold text-[#171B1D] transition-transform active:scale-[0.98]"
            >
              {viewer.primaryStoreSlug ? "Abrir marketplace de tienda" : "Crear tienda gratis"}
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto -mt-12 w-full max-w-[1320px] px-5 pb-16 sm:px-8 lg:px-10">
        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar integración (Meta, GA4, WhatsApp, DIAN)..."
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] pl-10 pr-4 text-[13.5px] text-[var(--text-primary)] outline-none focus:border-[#0787A4]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors",
                    selectedCategory === cat
                      ? "bg-[#161A1C] text-white"
                      : "bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((app) => (
              <article
                key={app.appSlug}
                className="flex flex-col justify-between rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[#0787A4]/50"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex size-10 items-center justify-center rounded-xl bg-[#E5F4F6] text-[#0787A4]">
                      <Layers className="size-5" />
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F4F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#0787A4]">
                      <ShieldCheck className="size-3.5" />
                      Verificada
                    </span>
                  </div>
                  <h2 className="mt-4 text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                    {app.name}
                  </h2>
                  <p className="mt-0.5 text-[12px] font-medium text-[var(--text-muted)]">
                    {app.category} · {app.developer}
                  </p>
                  <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                    {app.summary}
                  </p>
                </div>

                <div className="mt-5 border-t border-[var(--border-subtle)] pt-3.5 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {app.scopes.slice(0, 2).map((scope) => (
                      <span
                        key={scope}
                        className="rounded-md bg-[var(--bg-main)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                      >
                        {scope}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0787A4]">
                    <CheckCircle2 className="size-3.5" />
                    Lista en panel
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </CommercialSiteShell>
  );
}
