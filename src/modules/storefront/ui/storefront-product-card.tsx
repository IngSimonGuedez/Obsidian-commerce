import React from "react";
import Link from "next/link";
import type { PublicStorefrontProductCard } from "@/modules/storefront/storefront.service";
import type { StorefrontThemeConfig } from "@/modules/storefront/theme-config";
import { HEADING_FONT_CLASSES } from "@/modules/storefront/ui/storefront-shell";
import { cn } from "@/shared/lib/cn";

export function StorefrontProductCard({
  storeSlug,
  product,
  theme,
}: {
  storeSlug: string;
  product: PublicStorefrontProductCard;
  theme: StorefrontThemeConfig;
}) {
  const headingFont = HEADING_FONT_CLASSES[theme.typography.headingFont];
  const isEditorial = theme.templateId === "boutique-editorial";
  const isRetail = theme.templateId === "retail-catalog";

  return (
    <Link
      href={`/s/${storeSlug}/products/${product.slug}`}
      style={{ backgroundColor: theme.palette.cardBg }}
      className={cn(
        "group flex flex-col justify-between overflow-hidden border border-black/10 transition-transform duration-150 hover:-translate-y-0.5",
        isEditorial ? "rounded-none" : "rounded-2xl",
      )}
    >
      <div>
        <div
          className={cn(
            "relative w-full overflow-hidden bg-black/5",
            isEditorial ? "aspect-[4/5]" : "aspect-square",
          )}
        >
          {product.leadImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.leadImageUrl}
              alt={product.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[12px] opacity-50">
              {product.productKind === "DIGITAL" ? "Producto Digital" : "Sin imagen"}
            </div>
          )}

          {!product.inStock ? (
            <span className="absolute left-3 top-3 rounded-full bg-[#161A1C]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-white">
              Agotado
            </span>
          ) : product.formattedCompareAtPrice ? (
            <span
              style={{
                backgroundColor: theme.palette.accent,
                color: theme.palette.accentText,
              }}
              className="absolute left-3 top-3 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.06em]"
            >
              Oferta
            </span>
          ) : null}
        </div>

        <div className="p-4 flex flex-col gap-1">
          {product.categoryName ? (
            <span
              style={{ color: theme.palette.textSecondary }}
              className="text-[11px] font-semibold uppercase tracking-[0.06em]"
            >
              {product.categoryName}
            </span>
          ) : null}
          <h3
            className={cn(
              "text-[15px] font-bold leading-snug line-clamp-2",
              headingFont,
            )}
          >
            {product.title}
          </h3>
          {product.subtitle ? (
            <p
              style={{ color: theme.palette.textSecondary }}
              className="text-[12px] line-clamp-1"
            >
              {product.subtitle}
            </p>
          ) : null}
        </div>
      </div>

      <div className="px-4 pb-4 pt-1 flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span
            style={{ color: isRetail ? theme.palette.accent : theme.palette.textPrimary }}
            className="text-[16px] font-bold tabular-nums"
          >
            {product.formattedMinPrice}
          </span>
          {product.formattedCompareAtPrice ? (
            <span
              style={{ color: theme.palette.textSecondary }}
              className="text-[12px] line-through opacity-65 tabular-nums"
            >
              {product.formattedCompareAtPrice}
            </span>
          ) : null}
        </div>

        {product.variantCount > 1 ? (
          <span
            style={{ color: theme.palette.textSecondary }}
            className="text-[11px] tabular-nums"
          >
            {product.variantCount} opciones
          </span>
        ) : null}
      </div>
    </Link>
  );
}
