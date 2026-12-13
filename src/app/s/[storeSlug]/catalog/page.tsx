import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Search } from "lucide-react";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";
import { StorefrontService } from "@/modules/storefront/storefront.service";
import { StorefrontProductCard } from "@/modules/storefront/ui/storefront-product-card";
import { HEADING_FONT_CLASSES } from "@/modules/storefront/ui/storefront-shell";
import { cn } from "@/shared/lib/cn";

/**
 * `#095` / `#097` Public Catalog & Search Results (`/s/[storeSlug]/catalog`).
 */
export default async function StorefrontCatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ q?: string; category?: string; sort?: string }>;
}) {
  const { storeSlug } = await params;
  const sp = await searchParams;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const sort =
    sp.sort === "price_asc" || sp.sort === "price_desc" ? sp.sort : "newest";

  const products = await new StorefrontService(db).listPublicCatalogProducts({
    storeSlug: bootstrap.store.slug,
    categorySlug: sp.category || null,
    query: sp.q || null,
    sort,
  });

  const { theme, categories, store } = bootstrap;
  const headingFont = HEADING_FONT_CLASSES[theme.typography.headingFont];

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 py-12 flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-black/10 pb-6">
        <div>
          <h1 className={cn("text-[30px] sm:text-[36px] font-bold tracking-[-0.03em]", headingFont)}>
            {sp.q ? `Resultados para “${sp.q}”` : "Catálogo completo"}
          </h1>
          <p style={{ color: theme.palette.textSecondary }} className="mt-1 text-[13px] tabular-nums">
            {products.length} {products.length === 1 ? "producto disponible" : "productos disponibles"} en {store.currencyCode}
          </p>
        </div>

        <form method="GET" className="flex flex-wrap items-center gap-2.5">
          {sp.category ? <input type="hidden" name="category" value={sp.category} /> : null}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 opacity-50"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={sp.q ?? ""}
              placeholder="Buscar producto…"
              style={{ backgroundColor: theme.palette.cardBg }}
              className="h-10 w-52 rounded-full border border-black/15 pl-9 pr-4 text-[13px] focus:outline-none"
            />
          </div>

          <select
            name="sort"
            defaultValue={sort}
            aria-label="Ordenar catálogo"
            style={{ backgroundColor: theme.palette.cardBg }}
            className="h-10 rounded-full border border-black/15 px-4 text-[12px] font-semibold cursor-pointer"
          >
            <option value="newest">Más recientes</option>
            <option value="price_asc">Menor precio</option>
            <option value="price_desc">Mayor precio</option>
          </select>

          <button
            type="submit"
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="h-10 rounded-full px-5 text-[12px] font-bold cursor-pointer"
          >
            Aplicar
          </button>
        </form>
      </div>

      {/* Category Filter Pills */}
      {categories.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/s/${store.slug}/catalog`}
            style={
              !sp.category
                ? {
                    backgroundColor: theme.palette.accent,
                    color: theme.palette.accentText,
                  }
                : { backgroundColor: theme.palette.cardBg }
            }
            className="rounded-full border border-black/10 px-4 py-1.5 text-[12px] font-semibold"
          >
            Todas
          </Link>
          {categories.map((cat) => {
            const active = sp.category === cat.slug;
            return (
              <Link
                key={cat.id}
                href={`/s/${store.slug}/catalog?category=${cat.slug}`}
                style={
                  active
                    ? {
                        backgroundColor: theme.palette.accent,
                        color: theme.palette.accentText,
                      }
                    : { backgroundColor: theme.palette.cardBg }
                }
                className="rounded-full border border-black/10 px-4 py-1.5 text-[12px] font-semibold"
              >
                {cat.name} ({cat.productCount})
              </Link>
            );
          })}
        </div>
      ) : null}

      {products.length === 0 ? (
        <div
          style={{ backgroundColor: theme.palette.cardBg }}
          className="rounded-2xl border border-black/10 p-14 text-center flex flex-col items-center gap-3"
        >
          <p className="text-[17px] font-bold">No encontramos productos con ese filtro</p>
          <p style={{ color: theme.palette.textSecondary }} className="text-[13px]">
            Prueba limpiando la búsqueda o explorando todas las categorías.
          </p>
          <Link
            href={`/s/${store.slug}/catalog`}
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="mt-1 inline-flex h-10 items-center rounded-full px-5 text-[12px] font-bold"
          >
            Ver todo el catálogo
          </Link>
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
    </div>
  );
}
