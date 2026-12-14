"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock, Globe2 } from "lucide-react";
import type { SaasCmsEntryView } from "@/modules/commercial/cms.service";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialSiteShell } from "@/modules/commercial/ui/commercial-site-shell";
import { cn } from "@/shared/lib/cn";

/**
 * `#007` Public Commercial Case Studies (`/customers`), powered live by `#132` Superadmin CMS (`RF-04`, `CB-04`).
 */
export function CommercialCaseStudiesView({
  viewer,
  caseStudies,
}: {
  viewer: CommercialViewerSession;
  caseStudies: readonly SaasCmsEntryView[];
}) {
  const featured = caseStudies[0] ?? null;
  const secondary = caseStudies.slice(1);

  return (
    <CommercialSiteShell activeNav="customers" viewer={viewer}>
      {/* Split Dark Hero */}
      <section className="split-hero-surface text-white px-5 sm:px-8 lg:px-10 py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1320px] grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.03em] text-white">
              Marcas reales que operan su comercio directo sobre OBSIDIAN
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[var(--text-header-muted)]">
              Estudios de diseño, manufactura independiente y marcas D2C en Latinoamérica que reemplazaron plantillas lentas y comisiones abusivas por infraestructura multi-tenant propia.
            </p>
          </div>

          <div className="lg:col-span-4 flex lg:justify-end">
            <Link
              href={
                viewer.isAuthenticated
                  ? "/stores"
                  : "/auth/register?plan=starter&interval=monthly"
              }
              className="obsidian-pressable inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 text-[13.5px] font-semibold text-[#171B1D]"
            >
              <span>
                {viewer.isAuthenticated
                  ? "Abrir mi portafolio"
                  : "Iniciar prueba de 14 días"}
              </span>
              <ArrowRight className="size-4 text-[#0787A4]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Main Workspace */}
      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 py-12 flex flex-col gap-10">
        {featured ? (
          <article className="split-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 bg-[#161A1C] p-6 sm:p-8 flex flex-col justify-between gap-6 text-white">
              {featured.coverImageUrl ? (
                <img
                  src={featured.coverImageUrl}
                  alt={featured.companyName ?? featured.title}
                  className="h-56 w-full rounded-xl object-cover"
                />
              ) : null}

              <div>
                <p className="font-mono-tech text-[11.5px] text-[#7FE0F5] tabular-nums">
                  {featured.companyName ?? "Comercio verificado"} ·{" "}
                  {featured.countryCode ?? "LATAM"} · {featured.category}
                </p>
                {featured.headlineMetric ? (
                  <p className="mt-2 text-[30px] font-bold tracking-[-0.03em] text-white tabular-nums">
                    {featured.headlineMetric}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between gap-6">
              <div>
                <h2 className="text-[24px] sm:text-[28px] font-bold leading-snug tracking-[-0.025em] text-[var(--text-primary)]">
                  {featured.title}
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
                  {featured.excerpt}
                </p>
                <p className="mt-4 text-[14px] leading-relaxed text-[var(--text-primary)]">
                  {featured.bodyMarkdown}
                </p>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[13.5px] font-bold text-[var(--text-primary)]">
                    {featured.authorName}
                  </p>
                  {featured.quoteAuthorRole ? (
                    <p className="text-[12px] text-[var(--text-secondary)]">
                      {featured.quoteAuthorRole}
                    </p>
                  ) : null}
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11.5px] text-[var(--accent-teal-text)]">
                  <Globe2 className="size-3.5" />
                  Caso verificado
                </span>
              </div>
            </div>
          </article>
        ) : (
          <div className="split-card p-8 text-[14px] text-[var(--text-secondary)]">
            Aún no hay casos de éxito publicados.
          </div>
        )}

        {secondary.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {secondary.map((cs) => (
              <article
                key={cs.id}
                className="split-card p-6 sm:p-7 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono-tech text-[11.5px] font-semibold text-[var(--accent-teal-text)]">
                      {cs.companyName ?? cs.category} · {cs.countryCode ?? "LATAM"}
                    </span>
                    {cs.headlineMetric ? (
                      <span className="rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 font-mono-tech text-[11.5px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                        {cs.headlineMetric}
                      </span>
                    ) : null}
                  </div>

                  <h3 className="mt-3 text-[20px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                    {cs.title}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                    {cs.excerpt}
                  </p>
                  <p className="mt-3 text-[13px] leading-relaxed text-[var(--text-primary)]">
                    {cs.bodyMarkdown}
                  </p>
                </div>

                <div className="border-t border-[var(--border-subtle)] pt-3.5 text-[12.5px]">
                  <span className="font-bold text-[var(--text-primary)]">
                    {cs.authorName}
                  </span>
                  {cs.quoteAuthorRole ? (
                    <span className="text-[var(--text-secondary)]">
                      {" "}
                      — {cs.quoteAuthorRole}
                    </span>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>
    </CommercialSiteShell>
  );
}

/**
 * `#009` Public Commercial Blog & Technical Resources Index (`/blog`).
 */
export function CommercialBlogIndexView({
  viewer,
  posts,
}: {
  viewer: CommercialViewerSession;
  posts: readonly SaasCmsEntryView[];
}) {
  const categories = useMemo(() => {
    const unique = Array.from(new Set(posts.map((p) => p.category)));
    return ["Todos", ...unique];
  }, [posts]);

  const [selectedCategory, setSelectedCategory] = useState("Todos");

  const filtered = useMemo(
    () =>
      selectedCategory === "Todos"
        ? posts
        : posts.filter((p) => p.category === selectedCategory),
    [posts, selectedCategory],
  );

  return (
    <CommercialSiteShell activeNav="blog" viewer={viewer}>
      <section className="split-hero-surface text-white px-5 sm:px-8 lg:px-10 py-14">
        <div className="mx-auto w-full max-w-[1320px] flex flex-col gap-5">
          <div className="max-w-3xl">
            <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.03em] text-white">
              Recursos de ingeniería comercial, fiscalidad y operación D2C
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-header-muted)]">
              Guías técnicas escritas por nuestro equipo de producto sobre precios ISO 4217, pasarelas en Latinoamérica, prevención de sobreventas e impuestos regionales.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {categories.map((cat) => {
              const active = cat === selectedCategory;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "obsidian-pressable rounded-full px-4 py-1.5 text-[12.5px] transition-colors cursor-pointer",
                    active
                      ? "bg-white text-[#171B1D] font-semibold"
                      : "border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] text-[var(--text-header-muted)] hover:text-white",
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-10 py-12">
        {filtered.length === 0 ? (
          <div className="split-card p-8 text-[14px] text-[var(--text-secondary)]">
            No hay artículos publicados en esta categoría todavía.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((post) => (
              <article
                key={post.id}
                className="split-card overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {post.coverImageUrl ? (
                    <img
                      src={post.coverImageUrl}
                      alt={post.title}
                      className="h-44 w-full object-cover"
                    />
                  ) : null}

                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold text-[var(--accent-teal-text)]">
                      <span>{post.category}</span>
                      <span className="inline-flex items-center gap-1 font-mono-tech tabular-nums text-[var(--text-muted)]">
                        <Clock className="size-3" />
                        {post.readingMinutes} min
                      </span>
                    </div>

                    <h2 className="mt-2.5 text-[19px] font-bold leading-snug tracking-[-0.02em] text-[var(--text-primary)]">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="hover:text-[var(--accent-teal-text)] transition-colors"
                      >
                        {post.title}
                      </Link>
                    </h2>

                    <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                      {post.excerpt}
                    </p>
                  </div>
                </div>

                <div className="border-t border-[var(--border-subtle)] px-6 py-4 flex items-center justify-between text-[12.5px]">
                  <span className="text-[var(--text-secondary)]">
                    {post.authorName}
                  </span>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--accent-teal-text)]"
                  >
                    <span>Leer guía</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </CommercialSiteShell>
  );
}

/**
 * `#009` Editorial Blog Article Reader (`/blog/[slug]`).
 */
export function CommercialBlogArticleView({
  viewer,
  post,
}: {
  viewer: CommercialViewerSession;
  post: SaasCmsEntryView;
}) {
  const blocks = post.bodyMarkdown
    .split("\n\n")
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <CommercialSiteShell activeNav="blog" viewer={viewer}>
      <header className="split-hero-surface text-white px-5 sm:px-8 lg:px-10 py-14">
        <div className="mx-auto w-full max-w-3xl">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-header-muted)] hover:text-white"
          >
            <ArrowLeft className="size-3.5" />
            <span>Volver a recursos y blog</span>
          </Link>

          <div className="mt-5 flex items-center gap-3 text-[12px] font-mono-tech text-[#7FE0F5] tabular-nums">
            <span>{post.category}</span>
            <span>·</span>
            <span>{post.readingMinutes} min de lectura</span>
          </div>

          <h1 className="mt-3 text-[30px] sm:text-[40px] font-bold leading-[1.15] tracking-[-0.03em] text-white">
            {post.title}
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-[var(--text-header-muted)]">
            {post.excerpt}
          </p>
          <p className="mt-4 text-[12.5px] text-[var(--text-header-muted)]">
            Por <strong className="text-white">{post.authorName}</strong>
          </p>
        </div>
      </header>

      <article className="mx-auto w-full max-w-3xl px-5 sm:px-8 py-12">
        <div className="split-card p-7 sm:p-10 flex flex-col gap-5 text-[15px] leading-[1.7] text-[var(--text-primary)]">
          {blocks.map((block, idx) => {
            if (block.startsWith("## ")) {
              return (
                <h2
                  key={idx}
                  className="mt-3 text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)]"
                >
                  {block.slice(3)}
                </h2>
              );
            }
            if (block.startsWith("### ")) {
              return (
                <h3
                  key={idx}
                  className="mt-2 text-[17px] font-bold tracking-[-0.015em] text-[var(--text-primary)]"
                >
                  {block.slice(4)}
                </h3>
              );
            }
            return (
              <p
                key={idx}
                className="whitespace-pre-line text-[var(--text-secondary)]"
              >
                {block}
              </p>
            );
          })}
        </div>
      </article>
    </CommercialSiteShell>
  );
}
