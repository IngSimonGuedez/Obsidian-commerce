import type { CurrencyCode } from "@/shared/domain/money";

export interface CountryCommercePreset {
  readonly countryCode: string;
  readonly countryName: string;
  readonly currencyCode: CurrencyCode;
  readonly timezone: string;
  readonly taxLabel: string;
  readonly defaultTaxName: string;
  readonly defaultTaxRateBasisPoints: number;
}

/**
 * Curated LATAM-first + Global country catalog auto-suggesting currency, IANA timezone,
 * and regional indirect tax defaults (`#027`, `#063`, `#067`).
 */
export const COUNTRY_COMMERCE_PRESETS: readonly CountryCommercePreset[] = [
  {
    countryCode: "MX",
    countryName: "México",
    currencyCode: "MXN",
    timezone: "America/Mexico_City",
    taxLabel: "IVA (16%)",
    defaultTaxName: "IVA",
    defaultTaxRateBasisPoints: 1600,
  },
  {
    countryCode: "CO",
    countryName: "Colombia",
    currencyCode: "COP",
    timezone: "America/Bogota",
    taxLabel: "IVA (19%)",
    defaultTaxName: "IVA",
    defaultTaxRateBasisPoints: 1900,
  },
  {
    countryCode: "PE",
    countryName: "Perú",
    currencyCode: "PEN",
    timezone: "America/Lima",
    taxLabel: "IGV (18%)",
    defaultTaxName: "IGV",
    defaultTaxRateBasisPoints: 1800,
  },
  {
    countryCode: "CL",
    countryName: "Chile",
    currencyCode: "CLP",
    timezone: "America/Santiago",
    taxLabel: "IVA (19%)",
    defaultTaxName: "IVA",
    defaultTaxRateBasisPoints: 1900,
  },
  {
    countryCode: "AR",
    countryName: "Argentina",
    currencyCode: "ARS",
    timezone: "America/Argentina/Buenos_Aires",
    taxLabel: "IVA (21%)",
    defaultTaxName: "IVA",
    defaultTaxRateBasisPoints: 2100,
  },
  {
    countryCode: "BR",
    countryName: "Brasil",
    currencyCode: "BRL",
    timezone: "America/Sao_Paulo",
    taxLabel: "ICMS / ISS",
    defaultTaxName: "ICMS",
    defaultTaxRateBasisPoints: 1700,
  },
  {
    countryCode: "DO",
    countryName: "República Dominicana",
    currencyCode: "DOP",
    timezone: "America/Santo_Domingo",
    taxLabel: "ITBIS (18%)",
    defaultTaxName: "ITBIS",
    defaultTaxRateBasisPoints: 1800,
  },
  {
    countryCode: "VE",
    countryName: "Venezuela",
    currencyCode: "USD",
    timezone: "America/Caracas",
    taxLabel: "IVA (16%)",
    defaultTaxName: "IVA",
    defaultTaxRateBasisPoints: 1600,
  },
  {
    countryCode: "PA",
    countryName: "Panamá",
    currencyCode: "USD",
    timezone: "America/Panama",
    taxLabel: "ITBMS (7%)",
    defaultTaxName: "ITBMS",
    defaultTaxRateBasisPoints: 700,
  },
  {
    countryCode: "ES",
    countryName: "España",
    currencyCode: "EUR",
    timezone: "Europe/Madrid",
    taxLabel: "IVA (21%)",
    defaultTaxName: "IVA",
    defaultTaxRateBasisPoints: 2100,
  },
  {
    countryCode: "US",
    countryName: "Estados Unidos",
    currencyCode: "USD",
    timezone: "America/New_York",
    taxLabel: "Sales Tax",
    defaultTaxName: "Sales Tax",
    defaultTaxRateBasisPoints: 0,
  },
] as const;

export function findCountryPreset(countryCode: string): CountryCommercePreset {
  const normalized = countryCode.trim().toUpperCase();
  return (
    COUNTRY_COMMERCE_PRESETS.find((c) => c.countryCode === normalized) ??
    COUNTRY_COMMERCE_PRESETS[0]
  );
}

/**
 * Converts an arbitrary commercial brand name into a clean DNS-safe candidate slug.
 */
export function slugifyStoreName(rawName: string): string {
  const cleaned = rawName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 55);

  if (cleaned.length >= 3) return cleaned;
  return cleaned ? `${cleaned}-store` : "nueva-tienda";
}
