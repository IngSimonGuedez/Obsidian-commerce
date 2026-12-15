import { RESERVED_STORE_SLUGS } from "@/modules/tenants/tenant-context";

export type PlatformSurface =
  | "COMMERCIAL_SAAS"
  | "AUTH_ONBOARDING"
  | "MERCHANT_ADMIN"
  | "BUYER_STOREFRONT"
  | "PLATFORM_SUPERADMIN";

export interface ClassifiedSurface {
  readonly surface: PlatformSurface;
  readonly storeSlug: string | null;
}

function stripPort(hostHeader: string): string {
  return hostHeader.trim().toLowerCase().split(":")[0] ?? "";
}

/**
 * Pure deterministic classifier mapping incoming HTTP `Host` + `pathname`
 * onto one of the 5 isolated SaaS environments.
 */
export function classifyRequestSurface(params: {
  host: string;
  pathname: string;
  rootDomain: string;
  customDomainHostMap?: ReadonlyMap<string, string>;
}): ClassifiedSurface {
  const hostname = stripPort(params.host);
  const rootHostname = stripPort(params.rootDomain);
  const path = params.pathname.startsWith("/") ? params.pathname : `/${params.pathname}`;

  // 0. Verified Custom Domain resolution (`#070` — e.g. `tienda.casabruma.co` -> `BUYER_STOREFRONT`)
  if (
    params.customDomainHostMap &&
    hostname &&
    hostname !== rootHostname &&
    hostname !== `www.${rootHostname}` &&
    hostname !== `app.${rootHostname}` &&
    hostname !== `admin.${rootHostname}`
  ) {
    const mappedSlug = params.customDomainHostMap.get(hostname);
    if (mappedSlug && !RESERVED_STORE_SLUGS.has(mappedSlug)) {
      return { surface: "BUYER_STOREFRONT", storeSlug: mappedSlug };
    }
  }

  // 1. Dedicated Superadmin subdomain (`admin.obsidian.app` or `admin.localhost`)
  if (hostname === `admin.${rootHostname}`) {
    return { surface: "PLATFORM_SUPERADMIN", storeSlug: null };
  }

  // 2. Dynamic Buyer Storefront subdomain (`{storeSlug}.obsidian.app` or `{storeSlug}.localhost`)
  if (
    rootHostname &&
    hostname.endsWith(`.${rootHostname}`) &&
    hostname !== `www.${rootHostname}` &&
    hostname !== `app.${rootHostname}`
  ) {
    const candidateSlug = hostname.slice(0, -(rootHostname.length + 1));
    if (
      candidateSlug &&
      !candidateSlug.includes(".") &&
      !RESERVED_STORE_SLUGS.has(candidateSlug)
    ) {
      return { surface: "BUYER_STOREFRONT", storeSlug: candidateSlug };
    }
  }

  // 3. Path-based Buyer Storefront fallback (`/s/{storeSlug}` for zero-DNS local testing)
  const storefrontPathMatch = /^\/s\/([a-z0-9-]+)(?:\/|$)/i.exec(path);
  if (storefrontPathMatch) {
    const slug = storefrontPathMatch[1].toLowerCase();
    if (!RESERVED_STORE_SLUGS.has(slug)) {
      return { surface: "BUYER_STOREFRONT", storeSlug: slug };
    }
  }

  // 4. Superadmin path (`/admin` or `/admin/*`)
  if (path === "/admin" || path.startsWith("/admin/")) {
    return { surface: "PLATFORM_SUPERADMIN", storeSlug: null };
  }

  // 5. Merchant Admin scoped path (`/stores/{storeSlug}/*`)
  const merchantMatch = /^\/stores\/([a-z0-9-]+)(?:\/|$)/i.exec(path);
  if (merchantMatch) {
    const slug = merchantMatch[1].toLowerCase();
    if (!RESERVED_STORE_SLUGS.has(slug)) {
      return { surface: "MERCHANT_ADMIN", storeSlug: slug };
    }
  }

  // 6. Auth, Store Selector & Onboarding flows
  if (
    path === "/auth" ||
    path.startsWith("/auth/") ||
    path === "/onboarding" ||
    path.startsWith("/onboarding/") ||
    path === "/stores"
  ) {
    return { surface: "AUTH_ONBOARDING", storeSlug: null };
  }

  // 7. Default: Public Commercial SaaS Website
  return { surface: "COMMERCIAL_SAAS", storeSlug: null };
}
