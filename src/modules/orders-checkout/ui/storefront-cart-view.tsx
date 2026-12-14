"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { useStoreCart } from "@/modules/orders-checkout/cart-store";
import type { PublicCartQuoteResult } from "@/modules/orders-checkout/orders-checkout.service";
import type { StorefrontThemeConfig } from "@/modules/storefront/theme-config";
import { HEADING_FONT_CLASSES } from "@/modules/storefront/ui/storefront-shell";
import { Money } from "@/shared/domain/money";
import { cn } from "@/shared/lib/cn";

/**
 * `#100` Public Buyer Shopping Cart View (`/s/[storeSlug]/cart`).
 */
export function StorefrontCartView({
  storeSlug,
  theme,
}: {
  storeSlug: string;
  theme: StorefrontThemeConfig;
}) {
  const { lines: storedLines, hydrated, setQuantity, removeItem } =
    useStoreCart(storeSlug);
  const [quote, setQuote] = useState<PublicCartQuoteResult | null>(null);
  const [loading, setLoading] = useState(false);

  const headingFont = HEADING_FONT_CLASSES[theme.typography.headingFont];

  useEffect(() => {
    if (!hydrated) return;
    if (storedLines.length === 0) {
      setQuote(null);
      return;
    }

    let active = true;
    setLoading(true);
    fetch(`/api/s/${storeSlug}/checkout/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: storedLines }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: PublicCartQuoteResult | null) => {
        if (active && data) setQuote(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hydrated, storeSlug, storedLines]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-16 text-center text-[13px] opacity-70">
        Cargando tu bolsa de compras…
      </div>
    );
  }

  if (storedLines.length === 0) {
    return (
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-16">
        <div
          style={{ backgroundColor: theme.palette.cardBg }}
          className="mx-auto max-w-xl rounded-2xl border border-black/10 p-12 text-center flex flex-col items-center gap-4"
        >
          <span
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="flex size-12 items-center justify-center rounded-2xl"
          >
            <ShoppingBag className="size-6" aria-hidden="true" />
          </span>
          <h1 className={cn("text-[24px] font-bold tracking-[-0.025em]", headingFont)}>
            Tu carrito está vacío
          </h1>
          <p
            style={{ color: theme.palette.textSecondary }}
            className="text-[13.5px] leading-relaxed"
          >
            Explora el catálogo oficial para seleccionar tus piezas y calcular entrega e impuestos en tiempo real.
          </p>
          <Link
            href={`/s/${storeSlug}/catalog`}
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="mt-1 inline-flex h-11 items-center gap-2 rounded-full px-6 text-[13px] font-bold"
          >
            <span>Explorar catálogo</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  const totals = quote?.totals ?? null;
  const remainingFreeFormatted =
    totals &&
    totals.remainingForFreeShippingMinor !== null &&
    totals.remainingForFreeShippingMinor > 0
      ? Money.fromMinor(
          totals.remainingForFreeShippingMinor,
          totals.currencyCode,
        ).format("es-419")
      : null;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 py-10 flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/10 pb-5">
        <div>
          <Link
            href={`/s/${storeSlug}/catalog`}
            style={{ color: theme.palette.textSecondary }}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium hover:underline"
          >
            <ArrowLeft className="size-3.5" />
            <span>Seguir explorando catálogo</span>
          </Link>
          <h1 className={cn("mt-1.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em]", headingFont)}>
            Tu bolsa de compras
          </h1>
        </div>
        {loading ? (
          <span className="text-[12px] opacity-65">
            Actualizando disponibilidad…
          </span>
        ) : null}
      </div>

      {quote?.unavailableItems && quote.unavailableItems.length > 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-[#E97870]/45 bg-[#FCECEB] p-4 text-[#8C2D27] text-[13px] flex flex-col gap-1.5"
        >
          <p className="inline-flex items-center gap-2 font-bold">
            <AlertTriangle className="size-4" />
            <span>Ajuste automático de disponibilidad (CB-01)</span>
          </p>
          {quote.unavailableItems.map((u) => (
            <div
              key={u.variantId}
              className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]"
            >
              <span>
                <strong>{u.title}:</strong> {u.reason}
              </span>
              <button
                type="button"
                onClick={() =>
                  u.availableStock > 0
                    ? setQuantity(u.variantId, u.availableStock)
                    : removeItem(u.variantId)
                }
                className="underline font-semibold cursor-pointer"
              >
                {u.availableStock > 0
                  ? `Ajustar a ${u.availableStock}`
                  : "Quitar de la bolsa"}
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 8 Cols: Hydrated Cart Lines */}
        <section
          style={{ backgroundColor: theme.palette.cardBg }}
          className="lg:col-span-8 rounded-2xl border border-black/10 divide-y divide-black/10"
        >
          {(quote?.lines ?? []).map((line) => (
            <div
              key={line.variantId}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5"
            >
              <div className="flex items-center gap-4 min-w-0">
                <Link
                  href={`/s/${storeSlug}/products/${line.productSlug}`}
                  className="size-20 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-black/5"
                >
                  {line.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={line.imageUrl}
                      alt={line.productTitle}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </Link>
                <div className="min-w-0">
                  <Link
                    href={`/s/${storeSlug}/products/${line.productSlug}`}
                    className="text-[15px] font-bold hover:underline block truncate"
                  >
                    {line.productTitle}
                  </Link>
                  <p
                    style={{ color: theme.palette.textSecondary }}
                    className="mt-0.5 text-[12.5px]"
                  >
                    {line.variantTitle} ·{" "}
                    <span className="font-mono-tech">{line.sku}</span>
                  </p>
                  <p className="mt-1 text-[13px] font-semibold tabular-nums">
                    {line.unitPriceFormatted} c/u
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <div className="inline-flex items-center rounded-full border border-black/15 p-0.5">
                  <button
                    type="button"
                    aria-label={`Disminuir ${line.productTitle}`}
                    onClick={() => setQuantity(line.variantId, line.quantity - 1)}
                    className="flex size-8 items-center justify-center rounded-full hover:bg-black/5 cursor-pointer"
                  >
                    <Minus className="size-3.5" />
                  </button>
                  <span className="w-9 text-center text-[13px] font-bold tabular-nums">
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Aumentar ${line.productTitle}`}
                    onClick={() => {
                      const cap =
                        line.trackInventory && !line.allowBackorder
                          ? line.stockOnHand
                          : 99;
                      if (line.quantity < cap) {
                        setQuantity(line.variantId, line.quantity + 1);
                      }
                    }}
                    className="flex size-8 items-center justify-center rounded-full hover:bg-black/5 cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>

                <span className="min-w-[90px] text-right text-[15px] font-bold tabular-nums">
                  {line.lineTotalFormatted}
                </span>

                <button
                  type="button"
                  aria-label={`Quitar ${line.productTitle}`}
                  onClick={() => removeItem(line.variantId)}
                  className="p-2 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Right 4 Cols: Totals & Free Shipping Bar */}
        <aside
          style={{ backgroundColor: theme.palette.cardBg }}
          className="lg:col-span-4 rounded-2xl border border-black/10 p-6 flex flex-col gap-5"
        >
          <h2 className="text-[16px] font-bold">Resumen del pedido</h2>

          {totals?.requiresShipping ? (
            <div className="rounded-xl border border-black/10 p-3.5 text-[12px] flex items-center gap-2.5">
              <Truck
                style={{ color: theme.palette.accent }}
                className="size-4 shrink-0"
              />
              <span>
                {totals.isFreeShippingApplied ? (
                  <strong>¡Tienes envío estándar gratis aplicado!</strong>
                ) : remainingFreeFormatted ? (
                  <>
                    Te faltan <strong>{remainingFreeFormatted}</strong> para obtener envío estándar gratis.
                  </>
                ) : (
                  "Selecciona tu tarifa de entrega en el siguiente paso."
                )}
              </span>
            </div>
          ) : (
            <div className="rounded-xl border border-black/10 p-3.5 text-[12px]">
              <strong>Entrega 100% digital:</strong> sin costo de envío físico.
            </div>
          )}

          {totals ? (
            <div className="flex flex-col gap-2.5 text-[13.5px]">
              <div className="flex justify-between">
                <span style={{ color: theme.palette.textSecondary }}>
                  Subtotal ({totals.itemCount} uds.)
                </span>
                <span className="font-semibold tabular-nums">
                  {totals.formatted.subtotal}
                </span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: theme.palette.textSecondary }}>
                  {totals.taxLabel} ({totals.taxInclusive ? "incluido" : "estimado"})
                </span>
                <span className="font-medium tabular-nums">
                  {totals.formatted.tax}
                </span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: theme.palette.textSecondary }}>
                  Envío estimado
                </span>
                <span className="font-medium tabular-nums">
                  {totals.formatted.shipping}
                </span>
              </div>
              <div className="mt-2 flex justify-between border-t border-black/10 pt-3 text-[18px] font-bold">
                <span>Total estimado</span>
                <span data-testid="cart-total-amount" className="tabular-nums">
                  {totals.formatted.total}
                </span>
              </div>
            </div>
          ) : null}

          <Link
            href={`/s/${storeSlug}/checkout`}
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="h-12 w-full rounded-full px-6 text-[14px] font-bold inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
          >
            <span>Continuar al checkout</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
