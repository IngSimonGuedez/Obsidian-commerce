import { NextResponse, type NextRequest } from "next/server";
import { classifyRequestSurface } from "@/modules/tenants/surface-classifier";

/**
 * Multi-tenant Next.js Middleware classifying all incoming traffic across the 5 SaaS environments
 * and propagating immutable surface/tenant headers downstream.
 */
export function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "localhost:3000";
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000";

  const classified = classifyRequestSurface({
    host,
    pathname: request.nextUrl.pathname,
    rootDomain,
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-obsidian-surface", classified.surface);

  if (classified.storeSlug) {
    requestHeaders.set("x-obsidian-store-slug", classified.storeSlug);
  } else {
    requestHeaders.delete("x-obsidian-store-slug");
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
