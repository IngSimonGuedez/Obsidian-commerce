/**
 * Base domain error carrying a stable machine code and suggested HTTP status.
 */
export class DomainError extends Error {
  public readonly code: string;
  public readonly httpStatus: number;

  constructor(code: string, message: string, httpStatus = 400) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

/**
 * Raised when an operation attempts to access merchant/storefront data without a valid storeId.
 */
export class TenantIsolationError extends DomainError {
  constructor(message = "Se requiere un contexto de tienda válido para operar sobre recursos multi-tenant.") {
    super("TENANT_ISOLATION_VIOLATION", message, 403);
  }
}

/**
 * Raised when a store attempts to register a platform-reserved subdomain slug.
 */
export class ReservedStoreSlugError extends DomainError {
  constructor(slug: string) {
    super(
      "RESERVED_STORE_SLUG",
      `El identificador de tienda "${slug}" está reservado por la plataforma.`,
      409,
    );
  }
}

/**
 * Raised when a store slug violates DNS-safe lowercase kebab-case rules.
 */
export class InvalidStoreSlugError extends DomainError {
  constructor(slug: string) {
    super(
      "INVALID_STORE_SLUG",
      `El identificador de tienda "${slug}" solo puede contener letras minúsculas, números y guiones internos (3 a 63 caracteres).`,
      400,
    );
  }
}

/**
 * Raised when resolving a storefront that does not exist or is suspended.
 */
export class StoreUnavailableError extends DomainError {
  constructor(slug: string) {
    super(
      "STORE_UNAVAILABLE",
      `La tienda "${slug}" no existe o se encuentra temporalmente fuera de servicio.`,
      404,
    );
  }
}

/**
 * Raised when attempting arithmetic across two incompatible ISO 4217 currencies.
 */
export class CurrencyMismatchError extends DomainError {
  constructor(leftCurrency: string, rightCurrency: string) {
    super(
      "CURRENCY_MISMATCH",
      `No se pueden operar importes de distintas monedas (${leftCurrency} vs ${rightCurrency}).`,
      400,
    );
  }
}

/**
 * Raised when constructing Money with non-integer minor units or malformed strings.
 */
export class InvalidMoneyAmountError extends DomainError {
  constructor(detail: string) {
    super("INVALID_MONEY_AMOUNT", detail, 400);
  }
}
