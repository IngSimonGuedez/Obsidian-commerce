import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";
import { StorefrontService } from "@/modules/storefront/storefront.service";
import { StorefrontProductCard } from "@/modules/storefront/ui/storefront-product-card";
import {
  HEADING_FONT_CLASSES,
  resolveStorefrontHref,
} from "@/modules/storefront/ui/storefront-shell";
import { cn } from "@/shared/lib/cn";

/**
 * `#094` Public Storefront Home Page (`/s/[storeSlug]`).
 */
export default async function StorefrontHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { storeSlug } = await params;
  const sp = await searchParams;
  const { db, bootstrap } = await loadPublicStorefrontContext({
    storeSlug,
    previewDraft: sp.preview === "draft",
  });

  if (!bootstrap) notFound();

  const products = await new StorefrontService(db).listPublicCatalogProducts({
    storeSlug: bootstrap.store.slug,
    limit: 8,
  });

  const { theme, categories, store } = bootstrap;
  const headingFont = HEADING_FONT_CLASSES[theme.typography.headingFont];
  const isSplit = theme.templateId === "atelier-split";
  const heroSpotlight =
    theme.hero.alignment !== "center" ? products.slice(0, 3) : [];

  return (
    <div className="flex flex-col">
      {/* Dynamic Art-Directed Flagship Hero Section */}
      <section
        style={{
          backgroundColor: isSplit ? theme.palette.headerBg : theme.palette.surfaceBg,
          color: isSplit ? theme.palette.headerText : theme.palette.textPrimary,
        }}
        className={cn(
          "px-5 sm:px-8 py-14 sm:py-20 overflow-hidden",
          !isSplit ? "border-b border-black/10" : "",
        )}
      >
        <div
          className={cn(
            "mx-auto w-full max-w-[1280px]",
            heroSpotlight.length > 0
              ? "grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
              : "flex flex-col gap-5",
            theme.hero.alignment === "center"
              ? "items-center text-center"
              : "items-start text-left",
          )}
        >
          {/* Left Editorial Column */}
          <div
            className={cn(
              "flex flex-col gap-5",
              heroSpotlight.length > 0 ? "lg:col-span-7 items-start" : "",
              theme.hero.alignment === "center" ? "items-center" : "",
            )}
          >
            {theme.hero.eyebrow ? (
              <span
                style={{ color: isSplit ? "#5BD2EC" : theme.palette.accent }}
                className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em]"
              >
                <span
                  aria-hidden="true"
                  className="h-px w-6 bg-current opacity-60"
                />
                {theme.hero.eyebrow}
              </span>
            ) : null}

            <h1
              className={cn(
                "text-[36px] sm:text-[52px] font-bold leading-[1.04] tracking-[-0.035em] max-w-3xl",
                headingFont,
              )}
            >
              {theme.hero.headline}
            </h1>

            {theme.hero.subheadline ? (
              <p className="text-[15px] sm:text-[17px] leading-relaxed opacity-80 max-w-2xl">
                {theme.hero.subheadline}
              </p>
            ) : null}

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Link
                href={resolveStorefrontHref(store.slug, theme.hero.ctaHref)}
                style={{
                  backgroundColor: theme.palette.accent,
                  color: theme.palette.accentText,
                }}
                className="inline-flex h-12 items-center gap-2 rounded-full px-7 text-[14px] font-bold transition-transform active:scale-[0.98] hover:opacity-95"
              >
                <span>{theme.hero.ctaLabel}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href={`/s/${store.slug}/contact`}
                className="inline-flex h-12 items-center rounded-full border border-current/25 px-6 text-[13px] font-semibold opacity-85 hover:opacity-100 transition-opacity"
              >
                Contacto directo
              </Link>
            </div>

            {products.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-current/15 pt-4 text-[12px] opacity-75">
                <span className="font-mono-tech tabular-nums">
                  {products.length}+ piezas publicadas
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tech">
                  Moneda {store.currencyCode}
                </span>
              </div>
            ) : null}
          </div>

          {/* Right Curated 3-Piece Staggered Showcase (when left-aligned & products exist) */}
          {heroSpotlight.length > 0 ? (
            <div className="lg:col-span-5 grid grid-cols-12 gap-3.5 items-stretch">
              {heroSpotlight.map((piece, idx) => {
                const isLead = idx === 0;
                return (
                  <Link
                    key={piece.id}
                    href={`/s/${store.slug}/products/${piece.slug}`}
                    style={{
                      backgroundColor: theme.palette.cardBg,
                      color: theme.palette.textPrimary,
                    }}
                    className={cn(
                      "group relative overflow-hidden rounded-2xl border border-black/10 shadow-sm flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1",
                      isLead || heroSpotlight.length === 1
                        ? "col-span-12 sm:col-span-7 min-h-[250px]"
                        : "col-span-6 sm:col-span-5 min-h-[120px]",
                    )}
                  >
                    {piece.leadImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={piece.leadImageUrl}
                        alt={piece.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 max-h-[260px]"
                      />
                    ) : (
                      <div className="flex h-full min-h-[140px] w-full items-center justify-center p-6 text-center">
                        <span
                          className={cn(
                            "text-[26px] font-bold opacity-25 tracking-tight",
                            headingFont,
                          )}
                        >
                          {piece.title.slice(0, 2).toUpperCase()}
                        </span>
                      </div>
                    )}

                    <div className="absolute inset-x-2.5 bottom-2.5 rounded-xl bg-black/75 backdrop-blur-sm px-3 py-2 text-white flex items-center justify-between gap-2">
                      <span className="truncate text-[11.5px] font-semibold">
                        {piece.title}
                      </span>
                      <span className="shrink-0 font-mono-tech text-[11px] font-bold text-[#7FE0F5] tabular-nums">
                        {piece.formattedMinPrice}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>

      {/* Editorial Numbered Categories Strip */}
      {theme.sections.showCategoriesStrip && categories.length > 0 ? (
        <section className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 pt-12">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <h2 className={cn("text-[20px] font-bold tracking-[-0.02em]", headingFont)}>
              Explora por colección
            </h2>
            <Link
              href={`/s/${store.slug}/catalog`}
              style={{ color: theme.palette.accent }}
              className="text-[13px] font-semibold hover:underline"
            >
              Ver todo el catálogo →
            </Link>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {categories.map((cat, index) => (
              <Link
                key={cat.id}
                href={`/s/${store.slug}/categories/${cat.slug}`}
                style={{ backgroundColor: theme.palette.cardBg }}
                className="inline-flex items-center gap-2.5 rounded-full border border-black/10 px-4 py-2 text-[13px] font-semibold hover:border-black/35 transition-colors"
              >
                <span
                  style={{ color: theme.palette.accent }}
                  className="font-editorial italic text-[14px] font-normal"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{cat.name}</span>
                <span
                  style={{ color: theme.palette.textSecondary }}
                  className="rounded-full bg-black/[0.04] px-2 py-0.5 font-mono-tech text-[11px] tabular-nums"
                >
                  {cat.productCount}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Featured Products Grid */}
      {theme.sections.showFeaturedProducts ? (
        <section className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 py-14 flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                className={cn(
                  "text-[24px] sm:text-[28px] font-bold tracking-[-0.025em]",
                  headingFont,
                )}
              >
                {theme.sections.featuredTitle}
              </h2>
              <p
                style={{ color: theme.palette.textSecondary }}
                className="mt-1 text-[13px]"
              >
                Precios en {store.currencyCode} · disponibilidad sincronizada con inventario.
              </p>
            </div>
            <Link
              href={`/s/${store.slug}/catalog`}
              style={{ color: theme.palette.accent }}
              className="text-[13px] font-bold hover:underline"
            >
              Ver catálogo completo →
            </Link>
          </div>

          {products.length === 0 ? (
            <div
              style={{ backgroundColor: theme.palette.cardBg }}
              className="rounded-2xl border border-black/10 p-12 text-center"
            >
              <p className="text-[15px] font-bold">
                Pronto publicaremos nuevas piezas en esta tienda
              </p>
              <p
                style={{ color: theme.palette.textSecondary }}
                className="mt-1 text-[13px]"
              >
                Aún no hay productos en estado activo en el catálogo público.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {products.map((product) => (
                <StorefrontProductCard
                  key={product.id}
                  storeSlug={store.slug}
                  product={product}
                  theme={theme}
                />
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
