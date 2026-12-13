import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";
import { StorefrontService } from "@/modules/storefront/storefront.service";
import { StorefrontNotFoundCard } from "@/modules/storefront/ui/storefront-not-found-card";
import { StorefrontProductCard } from "@/modules/storefront/ui/storefront-product-card";
import { HEADING_FONT_CLASSES } from "@/modules/storefront/ui/storefront-shell";
import { cn } from "@/shared/lib/cn";

/**
 * `#096` Public Category Collection Page (`/s/[storeSlug]/categories/[categorySlug]`).
 */
export default async function StorefrontCategoryPage({
  params,
}: {
  params: Promise<{ storeSlug: string; categorySlug: string }>;
}) {
  const { storeSlug, categorySlug } = await params;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const category = bootstrap.categories.find(
    (c) => c.slug.toLowerCase() === categorySlug.toLowerCase(),
  );

  if (!category) {
    return (
      <StorefrontNotFoundCard
        storeSlug={bootstrap.store.slug}
        theme={bootstrap.theme}
        title="Categoría no encontrada"
        description="Esta colección no existe o fue reorganizada recientemente."
      />
    );
  }

  const products = await new StorefrontService(db).listPublicCatalogProducts({
    storeSlug: bootstrap.store.slug,
    categorySlug: category.slug,
  });

  const headingFont = HEADING_FONT_CLASSES[bootstrap.theme.typography.headingFont];

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 py-12 flex flex-col gap-8">
      <div className="flex flex-col gap-2 border-b border-black/10 pb-6">
        <Link
          href={`/s/${bootstrap.store.slug}/catalog`}
          style={{ color: bootstrap.theme.palette.textSecondary }}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Todos los productos</span>
        </Link>
        <h1 className={cn("text-[32px] font-bold tracking-[-0.03em]", headingFont)}>
          {category.name}
        </h1>
        <p style={{ color: bootstrap.theme.palette.textSecondary }} className="text-[13px] tabular-nums">
          {products.length} {products.length === 1 ? "pieza publicada" : "piezas publicadas"}
        </p>
      </div>

      {products.length === 0 ? (
        <div
          style={{ backgroundColor: bootstrap.theme.palette.cardBg }}
          className="rounded-2xl border border-black/10 p-12 text-center"
        >
          <p className="text-[15px] font-bold">
            Todavía no hay productos activos en {category.name}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product) => (
            <StorefrontProductCard
              key={product.id}
              storeSlug={bootstrap.store.slug}
              product={product}
              theme={bootstrap.theme}
            />
          ))}
        </div>
      )}
    </div>
  );
}
