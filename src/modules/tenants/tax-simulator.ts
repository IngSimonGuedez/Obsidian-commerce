import { DomainError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";

export interface TaxCalculationSimulation {
  readonly netMinor: number;
  readonly taxMinor: number;
  readonly grossMinor: number;
  readonly netFormatted: string;
  readonly taxFormatted: string;
  readonly grossFormatted: string;
}

/**
 * Pure isomorphic tax breakdown calculator backed by `Money.calculateTax()` (`#067`).
 * Safe for both Next.js Client Components and Node.js Backend Services.
 */
export function simulateJurisdictionalTax(params: {
  sampleAmountMinor: number;
  currencyCode: CurrencyCode;
  taxRateBasisPoints: number;
  taxInclusive: boolean;
  locale?: string;
}): TaxCalculationSimulation {
  if (
    !Number.isInteger(params.taxRateBasisPoints) ||
    params.taxRateBasisPoints < 0 ||
    params.taxRateBasisPoints > 10000
  ) {
    throw new DomainError(
      "INVALID_TAX_RATE",
      "La tasa impositiva debe expresarse entre 0% y 100% (0 a 10000 puntos básicos).",
      400,
    );
  }

  const baseMoney = Money.fromMinor(
    Math.max(0, Math.trunc(params.sampleAmountMinor)),
    params.currencyCode,
  );
  const breakdown = baseMoney.calculateTax({
    ratePercent: params.taxRateBasisPoints / 100,
    inclusive: params.taxInclusive,
  });

  const locale = params.locale ?? "es-419";
  return {
    netMinor: breakdown.net.amountMinor,
    taxMinor: breakdown.tax.amountMinor,
    grossMinor: breakdown.gross.amountMinor,
    netFormatted: breakdown.net.format(locale),
    taxFormatted: breakdown.tax.format(locale),
    grossFormatted: breakdown.gross.format(locale),
  };
}
