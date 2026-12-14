"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Heart,
  Minus,
  PackageCheck,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { useStoreWishlist } from "@/modules/marketing/wishlist-store";
import { addVariantToStoredCart } from "@/modules/orders-checkout/cart-store";
import type { PublicStorefrontProductDetail } from "@/modules/storefront/storefront.service";
import type { StorefrontThemeConfig } from "@/modules/storefront/theme-config";
import { HEADING_FONT_CLASSES } from "@/modules/storefront/ui/storefront-shell";
import { cn } from "@/shared/lib/cn";

export interface StorefrontProductDetailViewProps {
  storeSlug: string;
  product: PublicStorefrontProductDetail;
  theme: StorefrontThemeConfig;
}

/**
 * `#098` Public Product Detail View:
 * - Interactive image gallery
 * - Live variant selector updating exact `Money` price, SKU, and availability (`RF-02` / `CB-04`)
 */
export function StorefrontProductDetailView({
  storeSlug,
  product,
  theme,
}: StorefrontProductDetailViewProps) {
  const router = useRouter();
  const { isSaved, toggle: toggleWishlist } = useStoreWishlist(storeSlug);
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? "",
  );
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];
  const headingFont = HEADING_FONT_CLASSES[theme.typography.headingFont];

  const activeImage = product.images[activeImageIdx] ?? product.images[0] ?? null;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 py-10 flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-2 text-[12px]">
        <Link
          href={`/s/${storeSlug}/catalog`}
          style={{ color: theme.palette.textSecondary }}
          className="inline-flex items-center gap-1.5 font-medium hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Volver al catálogo</span>
        </Link>
        {product.categoryName && product.categorySlug ? (
          <>
            <span style={{ color: theme.palette.textSecondary }}>/</span>
            <Link
              href={`/s/${storeSlug}/categories/${product.categorySlug}`}
              style={{ color: theme.palette.accent }}
              className="font-semibold hover:underline"
            >
              {product.categoryName}
            </Link>
          </>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left 7-Col Image Gallery */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div
            style={{ backgroundColor: theme.palette.cardBg }}
            className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-black/10 flex items-center justify-center"
          >
            {activeImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeImage.url}
                alt={activeImage.altText}
                className="h-full w-full object-cover"
              />
            ) : (
              <span style={{ color: theme.palette.textSecondary }} className="text-[13px]">
                Sin fotografía cargada
              </span>
            )}
          </div>

          {product.images.length > 1 ? (
            <div className="grid grid-cols-5 gap-2.5">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  aria-label={`Ver imagen ${idx + 1}`}
                  onClick={() => setActiveImageIdx(idx)}
                  className={cn(
                    "aspect-square overflow-hidden rounded-xl border-2 transition-opacity cursor-pointer",
                    idx === activeImageIdx
                      ? "opacity-100"
                      : "opacity-65 hover:opacity-100 border-transparent",
                  )}
                  style={{
                    borderColor:
                      idx === activeImageIdx ? theme.palette.accent : "transparent",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.altText}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Right 5-Col Product Info & Variant Selector */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            {product.brandName ? (
              <span
                style={{ color: theme.palette.accent }}
                className="text-[11px] font-bold uppercase tracking-[0.12em]"
              >
                {product.brandName}
              </span>
            ) : null}
            <h1
              className={cn(
                "text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em]",
                headingFont,
              )}
            >
              {product.title}
            </h1>
            {product.subtitle ? (
              <p
                style={{ color: theme.palette.textSecondary }}
                className="text-[14px]"
              >
                {product.subtitle}
              </p>
            ) : null}
          </div>

          {/* Live Price & Availability */}
          {selectedVariant ? (
            <div className="flex flex-col gap-2 border-y border-black/10 py-4">
              <div className="flex items-baseline gap-3">
                <span
                  data-testid="pdp-active-price"
                  className="text-[28px] font-bold tabular-nums"
                >
                  {selectedVariant.formattedPrice}
                </span>
                {selectedVariant.formattedCompareAtPrice ? (
                  <span
                    style={{ color: theme.palette.textSecondary }}
                    className="text-[15px] line-through opacity-70 tabular-nums"
                  >
                    {selectedVariant.formattedCompareAtPrice}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[12px]">
                <span
                  data-testid="pdp-active-sku"
                  style={{ color: theme.palette.textSecondary }}
                  className="font-mono-tech"
                >
                  SKU: {selectedVariant.sku}
                </span>
                <span>·</span>
                <span
                  data-testid="pdp-availability"
                  style={{
                    color: selectedVariant.available
                      ? theme.palette.accent
                      : "#C9473E",
                  }}
                  className="inline-flex items-center gap-1 font-semibold"
                >
                  {selectedVariant.available ? (
                    <>
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      <span>
                        {product.productKind === "DIGITAL"
                          ? "Entrega digital inmediata"
                          : product.trackInventory
                            ? `Disponible (${selectedVariant.stockOnHand} uds.)`
                            : "Disponible"}
                      </span>
                    </>
                  ) : (
                    <span>Agotado</span>
                  )}
                </span>
              </div>
            </div>
          ) : null}

          {/* Variant Pills Selector */}
          {product.variants.length > 1 ? (
            <div className="flex flex-col gap-2.5">
              <span className="text-[12px] font-bold uppercase tracking-[0.06em]">
                Selecciona una opción
              </span>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const selected = variant.id === selectedVariant?.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedVariantId(variant.id)}
                      style={
                        selected
                          ? {
                              backgroundColor: theme.palette.accent,
                              color: theme.palette.accentText,
                              borderColor: theme.palette.accent,
                            }
                          : {
                              backgroundColor: theme.palette.cardBg,
                              color: theme.palette.textPrimary,
                            }
                      }
                      className={cn(
                        "rounded-full border border-black/15 px-4 py-2 text-[12px] font-semibold transition-colors cursor-pointer",
                        !variant.available ? "opacity-55 line-through" : "",
                      )}
                    >
                      {variant.title}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Quantity Stepper + Real Cart & Instant Checkout Actions (Epic 007) */}
          <div className="flex flex-col gap-3">
            {selectedVariant?.available ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12px] font-bold uppercase tracking-[0.06em]">
                  Cantidad
                </span>
                <div
                  style={{ backgroundColor: theme.palette.cardBg }}
                  className="inline-flex items-center rounded-full border border-black/15 p-1"
                >
                  <button
                    type="button"
                    aria-label="Reducir cantidad"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex size-8 items-center justify-center rounded-full hover:bg-black/5 cursor-pointer"
                  >
                    <Minus className="size-3.5" />
                  </button>
                  <span className="w-10 text-center text-[13px] font-bold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    onClick={() => {
                      const maxCap =
                        product.trackInventory && selectedVariant.stockOnHand > 0
                          ? selectedVariant.stockOnHand
                          : 99;
                      setQuantity((q) => Math.min(maxCap, q + 1));
                    }}
                    className="flex size-8 items-center justify-center rounded-full hover:bg-black/5 cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!selectedVariant?.available}
                onClick={() => {
                  if (!selectedVariant) return;
                  addVariantToStoredCart(
                    storeSlug,
                    selectedVariant.id,
                    quantity,
                    product.trackInventory
                      ? selectedVariant.stockOnHand
                      : undefined,
                  );
                  toast.success(
                    `${quantity} × "${product.title}" añadido al carrito.`,
                  );
                }}
                style={{
                  backgroundColor: selectedVariant?.available
                    ? theme.palette.accent
                    : "#9CA3AF",
                  color: theme.palette.accentText,
                }}
                className="h-12 w-full rounded-full px-5 text-[13.5px] font-bold inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:cursor-not-allowed cursor-pointer"
              >
                <ShoppingBag className="size-4" aria-hidden="true" />
                <span>
                  {selectedVariant?.available ? "Añadir al carrito" : "Agotado"}
                </span>
              </button>

              {selectedVariant?.available ? (
                <button
                  type="button"
                  onClick={() => {
                    addVariantToStoredCart(
                      storeSlug,
                      selectedVariant.id,
                      quantity,
                      product.trackInventory
                        ? selectedVariant.stockOnHand
                        : undefined,
                    );
                    router.push(`/s/${storeSlug}/checkout`);
                  }}
                  style={{
                    backgroundColor: theme.palette.headerBg,
                    color: theme.palette.headerText,
                  }}
                  className="h-12 w-full rounded-full px-5 text-[13.5px] font-bold inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <span>Comprar ahora</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {selectedVariant ? (
              <button
                type="button"
                onClick={() => {
                  const res = toggleWishlist({
                    productId: product.id,
                    productSlug: product.slug,
                    variantId: selectedVariant.id,
                    title: product.title,
                    variantTitle: selectedVariant.title,
                    priceFormatted: selectedVariant.formattedPrice,
                    priceMinor: selectedVariant.priceMinor,
                    imageUrl: product.images[0]?.url ?? null,
                  });
                  toast.success(
                    res.added
                      ? `"${product.title}" guardado en tus favoritos.`
                      : `"${product.title}" removido de favoritos.`,
                  );
                }}
                style={{
                  backgroundColor: theme.palette.cardBg,
                  color: theme.palette.textPrimary,
                }}
                className="obsidian-pressable inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-black/15 px-4 text-[12.5px] font-semibold cursor-pointer"
              >
                <Heart
                  className={cn(
                    "size-4",
                    isSaved(product.id) ? "fill-current text-[#E97870]" : "",
                  )}
                />
                <span>
                  {isSaved(product.id)
                    ? "En tus favoritos"
                    : "Guardar en favoritos"}
                </span>
              </button>
            ) : null}
          </div>

          {product.description ? (
            <div className="flex flex-col gap-2 pt-2">
              <h2 className="text-[13px] font-bold uppercase tracking-[0.06em]">
                Descripción y detalles
              </h2>
              <p
                style={{ color: theme.palette.textSecondary }}
                className="text-[14px] leading-relaxed whitespace-pre-line"
              >
                {product.description}
              </p>
            </div>
          ) : null}

          <div
            style={{ backgroundColor: theme.palette.cardBg }}
            className="rounded-xl border border-black/10 p-4 flex items-center gap-3 text-[12px]"
          >
            <PackageCheck
              style={{ color: theme.palette.accent }}
              className="size-5 shrink-0"
              aria-hidden="true"
            />
            <span style={{ color: theme.palette.textSecondary }}>
              {product.productKind === "DIGITAL"
                ? "Descarga segura inmediata tras confirmar tu compra."
                : "Despacho garantizado con seguimiento. Consulta nuestra política de envíos en el pie de página."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
