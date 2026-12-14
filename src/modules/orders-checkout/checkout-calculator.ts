import { simulateJurisdictionalTax } from "@/modules/tenants/tax-simulator";
import type { ProductKind, ShippingMethodType } from "@/shared/db/schema";
import { DomainError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";

export interface CalculableCartLineInput {
  readonly variantId: string;
  readonly productKind: ProductKind;
  readonly unitPriceMinor: number;
  readonly quantity: number;
}

export interface CalculableShippingOption {
  readonly code: string;
  readonly name: string;
  readonly methodType: ShippingMethodType;
  readonly flatRateMinor: number;
  readonly freeOverMinor: number | null;
}

export interface CheckoutTotalsBreakdown {
  readonly currencyCode: CurrencyCode;
  readonly requiresShipping: boolean;
  readonly itemCount: number;
  readonly subtotalMinor: number;
  readonly netMinor: number;
  readonly taxMinor: number;
  readonly taxRateBps: number;
  readonly taxLabel: string;
  readonly taxInclusive: boolean;
  readonly shippingMinor: number;
  readonly isFreeShippingApplied: boolean;
  readonly remainingForFreeShippingMinor: number | null;
  readonly platformFeeMinor: number;
  readonly totalMinor: number;
  readonly formatted: {
    readonly subtotal: string;
    readonly net: string;
    readonly tax: string;
    readonly shipping: string;
    readonly total: string;
  };
}

/**
 * Pure isomorphic accounting calculator for Cart (`#100`), Checkout (`#101`), and Fiscal Receipts (`#045`).
 * - Operates strictly in integer minor units (`Money`) — zero native floating-point arithmetic.
 * - Automatically waives physical shipping when 100% of items are `DIGITAL` (`CB-03`).
 * - Applies free-shipping threshold (`freeOverMinor`) when configured (`#065`).
 * - Enforces 0% SaaS platform transaction fee (`platformFeeMinor = 0`).
 */
export function calculateCheckoutTotals(params: {
  lines: readonly CalculableCartLineInput[];
  currencyCode: CurrencyCode;
  taxRateBasisPoints: number;
  taxLabel: string;
  taxInclusive: boolean;
  selectedShipping?: CalculableShippingOption | null;
  locale?: string;
}): CheckoutTotalsBreakdown {
  if (params.lines.length === 0) {
    throw new DomainError(
      "EMPTY_CART",
      "El carrito no tiene piezas seleccionadas.",
      400,
    );
  }

  let subtotalMinor = 0;
  let itemCount = 0;
  let hasPhysicalItems = false;

  for (const line of params.lines) {
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new DomainError(
        "INVALID_LINE_QUANTITY",
        "La cantidad de cada pieza debe ser un entero mayor a cero.",
        400,
      );
    }
    if (!Number.isInteger(line.unitPriceMinor) || line.unitPriceMinor < 0) {
      throw new DomainError(
        "INVALID_UNIT_PRICE",
        "El importe unitario de la variante es inválido.",
        400,
      );
    }
    subtotalMinor += line.unitPriceMinor * line.quantity;
    itemCount += line.quantity;
    if (line.productKind === "PHYSICAL") {
      hasPhysicalItems = true;
    }
  }

  const requiresShipping = hasPhysicalItems;
  let shippingMinor = 0;
  let isFreeShippingApplied = false;
  let remainingForFreeShippingMinor: number | null = null;

  if (requiresShipping && params.selectedShipping) {
    const opt = params.selectedShipping;
    if (opt.methodType === "PICKUP") {
      shippingMinor = 0;
    } else if (
      opt.freeOverMinor !== null &&
      opt.freeOverMinor > 0 &&
      subtotalMinor >= opt.freeOverMinor
    ) {
      shippingMinor = 0;
      isFreeShippingApplied = true;
      remainingForFreeShippingMinor = 0;
    } else {
      shippingMinor = Math.max(0, Math.trunc(opt.flatRateMinor));
      if (opt.freeOverMinor !== null && opt.freeOverMinor > subtotalMinor) {
        remainingForFreeShippingMinor = opt.freeOverMinor - subtotalMinor;
      }
    }
  }

  const taxBreakdown = simulateJurisdictionalTax({
    sampleAmountMinor: subtotalMinor,
    currencyCode: params.currencyCode,
    taxRateBasisPoints: params.taxRateBasisPoints,
    taxInclusive: params.taxInclusive,
    locale: params.locale,
  });

  const platformFeeMinor = 0;
  const totalMinor = params.taxInclusive
    ? subtotalMinor + shippingMinor
    : subtotalMinor + taxBreakdown.taxMinor + shippingMinor;

  const locale = params.locale ?? "es-419";
  const fmt = (minor: number) =>
    Money.fromMinor(minor, params.currencyCode).format(locale);

  return {
    currencyCode: params.currencyCode,
    requiresShipping,
    itemCount,
    subtotalMinor,
    netMinor: taxBreakdown.netMinor,
    taxMinor: taxBreakdown.taxMinor,
    taxRateBps: params.taxRateBasisPoints,
    taxLabel: params.taxLabel || "IVA",
    taxInclusive: params.taxInclusive,
    shippingMinor,
    isFreeShippingApplied,
    remainingForFreeShippingMinor,
    platformFeeMinor,
    totalMinor,
    formatted: {
      subtotal: fmt(subtotalMinor),
      net: taxBreakdown.netFormatted,
      tax: taxBreakdown.taxFormatted,
      shipping: shippingMinor === 0 ? "Gratis" : fmt(shippingMinor),
      total: fmt(totalMinor),
    },
  };
}
