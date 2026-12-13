import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";
import { StorefrontService } from "@/modules/storefront/storefront.service";
import { StorefrontNotFoundCard } from "@/modules/storefront/ui/storefront-not-found-card";
import { StorefrontProductDetailView } from "@/modules/storefront/ui/storefront-product-detail";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeSlug: string; productSlug: string }>;
}): Promise<Metadata> {
  const { storeSlug, productSlug } = await params;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) return { title: "Producto no encontrado" };

  const product = await new StorefrontService(db).getPublicProductDetail({
    storeSlug: bootstrap.store.slug,
    productSlug,
  });

  if (!product) {
    return {
      title: `No disponible | ${bootstrap.store.name}`,
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${product.title} | ${bootstrap.store.name}`,
    description:
      product.subtitle ||
      product.description.slice(0, 160) ||
      `Compra ${product.title} en ${bootstrap.store.name}.`,
    openGraph: {
      title: product.title,
      description: product.subtitle || product.description.slice(0, 160),
      images: product.images[0] ? [{ url: product.images[0].url }] : undefined,
    },
  };
}

/**
 * `#098` Public Product Detail Page (`/s/[storeSlug]/products/[productSlug]`)
 * with schema.org `Product` JSON-LD and store-themed 404 fallback (`CB-01`).
 */
export default async function StorefrontProductPage({
  params,
}: {
  params: Promise<{ storeSlug: string; productSlug: string }>;
}) {
  const { storeSlug, productSlug } = await params;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const product = await new StorefrontService(db).getPublicProductDetail({
    storeSlug: bootstrap.store.slug,
    productSlug,
  });

  if (!product) {
    return (
      <StorefrontNotFoundCard
        storeSlug={bootstrap.store.slug}
        theme={bootstrap.theme}
      />
    );
  }

  const leadVariant = product.variants[0];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description || product.subtitle || product.title,
    sku: leadVariant?.sku,
    image: product.images.map((i) => i.url),
    brand: product.brandName
      ? { "@type": "Brand", name: product.brandName }
      : undefined,
    offers: leadVariant
      ? {
          "@type": "Offer",
          priceCurrency: bootstrap.store.currencyCode,
          price: (leadVariant.priceMinor / 100).toFixed(2),
          availability: leadVariant.available
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
        }
      : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <StorefrontProductDetailView
        storeSlug={bootstrap.store.slug}
        product={product}
        theme={bootstrap.theme}
      />
    </>
  );
}
