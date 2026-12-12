import type { StoreStatus } from "@/shared/db/schema";
import {
  InvalidStoreSlugError,
  ReservedStoreSlugError,
  StoreUnavailableError,
  TenantIsolationError,
} from "@/shared/domain/errors";

/**
 * Platform-reserved subdomains and top-level namespaces that can never be claimed by a merchant store.
 */
export const RESERVED_STORE_SLUGS: ReadonlySet<string> = new Set([
  "www",
  "app",
  "admin",
  "superadmin",
  "api",
  "auth",
  "login",
  "register",
  "mail",
  "smtp",
  "static",
  "assets",
  "cdn",
  "billing",
  "support",
  "status",
  "docs",
  "blog",
  "onboarding",
  "stores",
  "design-system",
]);

const STORE_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/;

/**
 * Normalizes and validates a candidate store slug against DNS format and reserved platform names.
 */
export function validateStoreSlug(rawSlug: string): string {
  const normalized = rawSlug.trim().toLowerCase();

  if (!STORE_SLUG_PATTERN.test(normalized)) {
    throw new InvalidStoreSlugError(rawSlug);
  }

  if (RESERVED_STORE_SLUGS.has(normalized)) {
    throw new ReservedStoreSlugError(normalized);
  }

  return normalized;
}

export interface TenantContext {
  readonly storeId: string;
  readonly storeSlug: string;
  readonly status: StoreStatus;
}

/**
 * Constructs an immutable TenantContext required by every store-scoped repository operation.
 */
export function createTenantContext(params: {
  storeId: string;
  storeSlug: string;
  status: StoreStatus;
  requireActive?: boolean;
}): TenantContext {
  const storeId = params.storeId?.trim();
  const storeSlug = params.storeSlug?.trim().toLowerCase();

  if (!storeId || !storeSlug) {
    throw new TenantIsolationError(
      "No se puede inicializar TenantContext con storeId o storeSlug vacíos.",
    );
  }

  if (params.requireActive && params.status !== "ACTIVE") {
    throw new StoreUnavailableError(storeSlug);
  }

  return Object.freeze({
    storeId,
    storeSlug,
    status: params.status,
  });
}

/**
 * Guard asserting that a repository call received a valid non-empty TenantContext.
 */
export function assertTenantContext(
  tenant: TenantContext | null | undefined,
): asserts tenant is TenantContext {
  if (!tenant || typeof tenant.storeId !== "string" || tenant.storeId.trim() === "") {
    throw new TenantIsolationError();
  }
}
