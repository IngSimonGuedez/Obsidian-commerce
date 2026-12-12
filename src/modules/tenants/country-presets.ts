import type { CurrencyCode } from "@/shared/domain/money";

export interface CountryCommercePreset {
  readonly countryCode: string;
  readonly countryName: string;
  readonly currencyCode: CurrencyCode;
  readonly timezone: string;
  readonly taxLabel: string;
}

/**
 * Curated LATAM-first + Global country catalog auto-suggesting currency and IANA timezone
 * during the Store Onboarding flow (`#027`).
 */
export const COUNTRY_COMMERCE_PRESETS: readonly CountryCommercePreset[] = [
  {
    countryCode: "MX",
    countryName: "México",
    currencyCode: "MXN",
    timezone: "America/Mexico_City",
    taxLabel: "IVA (16%)",
  },
  {
    countryCode: "CO",
    countryName: "Colombia",
    currencyCode: "COP",
    timezone: "America/Bogota",
    taxLabel: "IVA (19%)",
  },
  {
    countryCode: "PE",
    countryName: "Perú",
    currencyCode: "PEN",
    timezone: "America/Lima",
    taxLabel: "IGV (18%)",
  },
  {
    countryCode: "CL",
    countryName: "Chile",
    currencyCode: "CLP",
    timezone: "America/Santiago",
    taxLabel: "IVA (19%)",
  },
  {
    countryCode: "AR",
    countryName: "Argentina",
    currencyCode: "ARS",
    timezone: "America/Argentina/Buenos_Aires",
    taxLabel: "IVA (21%)",
  },
  {
    countryCode: "BR",
    countryName: "Brasil",
    currencyCode: "BRL",
    timezone: "America/Sao_Paulo",
    taxLabel: "ICMS / ISS",
  },
  {
    countryCode: "DO",
    countryName: "República Dominicana",
    currencyCode: "DOP",
    timezone: "America/Santo_Domingo",
    taxLabel: "ITBIS (18%)",
  },
  {
    countryCode: "VE",
    countryName: "Venezuela",
    currencyCode: "USD",
    timezone: "America/Caracas",
    taxLabel: "IVA (16%)",
  },
  {
    countryCode: "PA",
    countryName: "Panamá",
    currencyCode: "USD",
    timezone: "America/Panama",
    taxLabel: "ITBMS (7%)",
  },
  {
    countryCode: "ES",
    countryName: "España",
    currencyCode: "EUR",
    timezone: "Europe/Madrid",
    taxLabel: "IVA (21%)",
  },
  {
    countryCode: "US",
    countryName: "Estados Unidos",
    currencyCode: "USD",
    timezone: "America/New_York",
    taxLabel: "Sales Tax",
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
