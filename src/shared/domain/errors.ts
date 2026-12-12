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

export class TenantIsolationError extends DomainError {
  constructor(
    message = "Se requiere un contexto de tienda válido para operar sobre recursos multi-tenant.",
  ) {
    super("TENANT_ISOLATION_VIOLATION", message, 403);
  }
}

export class ReservedStoreSlugError extends DomainError {
  constructor(slug: string) {
    super(
      "RESERVED_STORE_SLUG",
      `El identificador de tienda "${slug}" está reservado por la plataforma.`,
      409,
    );
  }
}

export class InvalidStoreSlugError extends DomainError {
  constructor(slug: string) {
    super(
      "INVALID_STORE_SLUG",
      `El identificador de tienda "${slug}" solo puede contener letras minúsculas, números y guiones internos (3 a 63 caracteres).`,
      400,
    );
  }
}

export class StoreUnavailableError extends DomainError {
  constructor(slug: string) {
    super(
      "STORE_UNAVAILABLE",
      `La tienda "${slug}" no existe o se encuentra temporalmente fuera de servicio.`,
      404,
    );
  }
}

export class CurrencyMismatchError extends DomainError {
  constructor(leftCurrency: string, rightCurrency: string) {
    super(
      "CURRENCY_MISMATCH",
      `No se pueden operar importes de distintas monedas (${leftCurrency} vs ${rightCurrency}).`,
      400,
    );
  }
}

export class InvalidMoneyAmountError extends DomainError {
  constructor(detail: string) {
    super("INVALID_MONEY_AMOUNT", detail, 400);
  }
}

export class EmailAlreadyRegisteredError extends DomainError {
  constructor() {
    super(
      "EMAIL_ALREADY_REGISTERED",
      "Ya existe una cuenta registrada con este correo electrónico.",
      409,
    );
  }
}

export class InvalidCredentialsError extends DomainError {
  constructor() {
    super(
      "INVALID_CREDENTIALS",
      "El correo electrónico o la contraseña no son correctos.",
      401,
    );
  }
}

export class UnauthorizedSessionError extends DomainError {
  constructor() {
    super(
      "UNAUTHORIZED_SESSION",
      "Tu sesión expiró o no es válida. Inicia sesión para continuar.",
      401,
    );
  }
}

export class InvalidOrExpiredActionTokenError extends DomainError {
  constructor() {
    super(
      "INVALID_OR_EXPIRED_TOKEN",
      "El enlace o código ya fue utilizado o ha expirado. Solicita uno nuevo.",
      400,
    );
  }
}

export class EmailVerificationRequiredError extends DomainError {
  constructor() {
    super(
      "EMAIL_VERIFICATION_REQUIRED",
      "Debes verificar tu correo electrónico antes de publicar la tienda al público.",
      403,
    );
  }
}

export class FreeStoreLimitReachedError extends DomainError {
  constructor(limit = 2) {
    super(
      "FREE_STORE_LIMIT_REACHED",
      `Alcanzaste el límite de ${limit} tiendas gratuitas por cuenta. Actualiza a un plan comercial para abrir más tiendas.`,
      403,
    );
  }
}

export class RateLimitExceededError extends DomainError {
  public readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super(
      "RATE_LIMIT_EXCEEDED",
      `Demasiados intentos seguidos. Espera ${retryAfterSeconds} segundos antes de volver a intentar.`,
      429,
    );
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class StoreCurrencyLockedError extends DomainError {
  constructor(currentCurrency: string) {
    super(
      "STORE_CURRENCY_LOCKED",
      `La moneda base (${currentCurrency}) está bloqueada porque la tienda ya registra pedidos reales pagados. La operación multimoneda se habilita en Fase 2.`,
      409,
    );
  }
}

export class InsufficientStoreRoleError extends DomainError {
  constructor(
    message = "No tienes permisos suficientes en esta tienda para modificar esta configuración.",
  ) {
    super("INSUFFICIENT_STORE_ROLE", message, 403);
  }
}

export class ResourceNotFoundError extends DomainError {
  constructor(resourceLabel = "El recurso solicitado") {
    super("RESOURCE_NOT_FOUND", `${resourceLabel} no existe o no pertenece a esta tienda.`, 404);
  }
}

export class PlanProductLimitReachedError extends DomainError {
  constructor(planTier: string, limit: number) {
    super(
      "PLAN_PRODUCT_LIMIT_REACHED",
      `Tu plan ${planTier} permite hasta ${limit} productos en catálogo. Actualiza a un plan superior para añadir más.`,
      403,
    );
  }
}

export class DuplicateSkuError extends DomainError {
  constructor(sku: string) {
    super(
      "DUPLICATE_SKU",
      `El código SKU "${sku}" ya está asignado a otra variante dentro de esta tienda.`,
      409,
    );
  }
}

export class InvalidCompareAtPriceError extends DomainError {
  constructor() {
    super(
      "INVALID_COMPARE_AT_PRICE",
      "El precio de comparación (antes) debe ser estrictamente mayor al precio de venta actual.",
      400,
    );
  }
}

export class DigitalDeliverableRequiredError extends DomainError {
  constructor() {
    super(
      "DIGITAL_DELIVERABLE_REQUIRED",
      "Para publicar un producto digital en estado ACTIVE debes adjuntar un archivo o definir una URL segura de entrega.",
      400,
    );
  }
}

export class CategoryHierarchyCycleError extends DomainError {
  constructor() {
    super(
      "CATEGORY_HIERARCHY_CYCLE",
      "Una categoría no puede depender de sí misma ni de una de sus subcategorías descendientes.",
      400,
    );
  }
}

export class NegativeStockNotAllowedError extends DomainError {
  constructor(sku: string, available: number) {
    super(
      "NEGATIVE_STOCK_NOT_ALLOWED",
      `El stock disponible de "${sku}" es ${available} y el producto no permite existencias negativas.`,
      409,
    );
  }
}

export class ProductArchivedForHistoryError extends DomainError {
  constructor() {
    super(
      "PRODUCT_ARCHIVED_FOR_HISTORY",
      "Este producto tiene pedidos históricos y fue archivado en lugar de eliminarse físicamente.",
      200,
    );
  }
}

export class UnsafeAssetUploadError extends DomainError {
  constructor(detail: string) {
    super("UNSAFE_ASSET_UPLOAD", detail, 400);
  }
}
