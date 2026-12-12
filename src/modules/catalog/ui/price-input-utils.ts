import {
  CURRENCY_CATALOG,
  Money,
  type CurrencyCode,
} from "@/shared/domain/money";

export function minorUnitsToEditableString(
  amountMinor: number | null,
  currencyCode: CurrencyCode,
): string {
  if (amountMinor === null || !Number.isFinite(amountMinor)) return "";
  const decimals = CURRENCY_CATALOG[currencyCode]?.minorUnits ?? 2;
  if (decimals === 0) {
    return String(Math.round(amountMinor));
  }
  return (amountMinor / 10 ** decimals).toFixed(decimals);
}

export function editableStringToMinorUnits(
  rawValue: string,
  currencyCode: CurrencyCode,
): number | null {
  const cleaned = rawValue.trim().replace(",", ".");
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  const decimals = CURRENCY_CATALOG[currencyCode]?.minorUnits ?? 2;
  return Math.round(parsed * 10 ** decimals);
}

export function formatMinorForPreview(
  amountMinor: number,
  currencyCode: CurrencyCode,
): string {
  try {
    return Money.fromMinor(Math.max(0, Math.round(amountMinor)), currencyCode).format(
      "es-419",
    );
  } catch {
    return String(amountMinor);
  }
}
