import { NextResponse, type NextRequest } from "next/server";
import { classifyRequestSurface } from "@/modules/tenants/surface-classifier";

/**
 * Multi-tenant Next.js Middleware classifying all incoming traffic across the 5 SaaS environments,
 * propagating immutable surface/tenant headers downstream, and rewriting public storefront
 * subdomains (`{storeSlug}.domain/*`) transparently onto `/s/{storeSlug}/*`.
 */
export function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "localhost:3000";
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000";
  const pathname = request.nextUrl.pathname;

  const classified = classifyRequestSurface({
    host,
    pathname,
    rootDomain,
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-obsidian-surface", classified.surface);

  if (classified.storeSlug) {
    requestHeaders.set("x-obsidian-store-slug", classified.storeSlug);
  } else {
    requestHeaders.delete("x-obsidian-store-slug");
  }

  // Subdomain Storefront Rewrite (`{storeSlug}.domain/products/x` -> `/s/{storeSlug}/products/x`)
  const isAlreadyScopedStorefrontPath = pathname.startsWith("/s/");
  const isInternalOrApiPath =
    pathname.startsWith("/api/") ||
    pathname.startsWith("/stores/") ||
    pathname.startsWith("/auth/") ||
    pathname.startsWith("/admin/");

  if (
    classified.surface === "BUYER_STOREFRONT" &&
    classified.storeSlug &&
    !isAlreadyScopedStorefrontPath &&
    !isInternalOrApiPath
  ) {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = `/s/${classified.storeSlug}${pathname === "/" ? "" : pathname}`;
    const rewritten = NextResponse.rewrite(rewriteUrl, {
      request: { headers: requestHeaders },
    });
    rewritten.headers.set("x-obsidian-surface", classified.surface);
    rewritten.headers.set("x-obsidian-store-slug", classified.storeSlug);
    return rewritten;
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set("x-obsidian-surface", classified.surface);
  if (classified.storeSlug) {
    response.headers.set("x-obsidian-store-slug", classified.storeSlug);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
