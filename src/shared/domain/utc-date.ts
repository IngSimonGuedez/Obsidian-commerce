import { DomainError } from "@/shared/domain/errors";

/**
 * Returns the current UTC timestamp instance.
 */
export function nowUtc(): Date {
  return new Date();
}

/**
 * Serializes a Date into a canonical UTC ISO-8601 string (`YYYY-MM-DDTHH:mm:ss.sssZ`).
 */
export function toUtcIsoString(date: Date): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new DomainError(
      "INVALID_UTC_DATE",
      "La fecha proporcionada no es una instancia válida.",
      400,
    );
  }
  return date.toISOString();
}

/**
 * Validates that `timeZone` is a real IANA identifier supported by the runtime `Intl` engine.
 */
export function assertValidIanaTimezone(timeZone: string): void {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date(0));
  } catch {
    throw new DomainError(
      "INVALID_TIMEZONE",
      `La zona horaria "${timeZone}" no es un identificador IANA válido.`,
      400,
    );
  }
}

/**
 * Formats a UTC Date in the target store's IANA timezone (e.g. `America/Mexico_City`).
 */
export function formatInStoreTimezone(
  date: Date,
  timeZone: string,
  locale = "es-419",
): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new DomainError(
      "INVALID_UTC_DATE",
      "La fecha proporcionada no es válida para formatear.",
      400,
    );
  }

  return new Intl.DateTimeFormat(locale, {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}
