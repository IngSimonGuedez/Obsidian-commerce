import { describe, expect, it } from "vitest";
import { classifyRequestSurface } from "@/modules/tenants/surface-classifier";

describe("classifyRequestSurface (5 SaaS environments router)", () => {
  const root = "localhost:3000";

  it("classifies root domain marketing and design-system paths as COMMERCIAL_SAAS", () => {
    expect(
      classifyRequestSurface({ host: "localhost:3000", pathname: "/", rootDomain: root }),
    ).toEqual({ surface: "COMMERCIAL_SAAS", storeSlug: null });

    expect(
      classifyRequestSurface({
        host: "www.obsidian.app",
        pathname: "/pricing",
        rootDomain: "obsidian.app",
      }),
    ).toEqual({ surface: "COMMERCIAL_SAAS", storeSlug: null });
  });

  it("classifies /auth, /onboarding, and /stores selector as AUTH_ONBOARDING", () => {
    expect(
      classifyRequestSurface({
        host: "localhost:3000",
        pathname: "/auth/login",
        rootDomain: root,
      }),
    ).toEqual({ surface: "AUTH_ONBOARDING", storeSlug: null });

    expect(
      classifyRequestSurface({
        host: "app.obsidian.app",
        pathname: "/onboarding",
        rootDomain: "obsidian.app",
      }),
    ).toEqual({ surface: "AUTH_ONBOARDING", storeSlug: null });
  });

  it("resolves MERCHANT_ADMIN with storeSlug on /stores/{slug}/* routes", () => {
    expect(
      classifyRequestSurface({
        host: "localhost:3000",
        pathname: "/stores/atelier-norte/orders",
        rootDomain: root,
      }),
    ).toEqual({ surface: "MERCHANT_ADMIN", storeSlug: "atelier-norte" });
  });

  it("resolves BUYER_STOREFRONT via subdomain and /s/{slug} local fallback while blocking reserved slugs", () => {
    expect(
      classifyRequestSurface({
        host: "casa-andina.localhost:3000",
        pathname: "/products/lampara-04",
        rootDomain: root,
      }),
    ).toEqual({ surface: "BUYER_STOREFRONT", storeSlug: "casa-andina" });

    expect(
      classifyRequestSurface({
        host: "localhost:3000",
        pathname: "/s/casa-andina/checkout",
        rootDomain: root,
      }),
    ).toEqual({ surface: "BUYER_STOREFRONT", storeSlug: "casa-andina" });

    // Reserved slug `api` must never resolve as a merchant storefront
    expect(
      classifyRequestSurface({
        host: "api.obsidian.app",
        pathname: "/v1/health",
        rootDomain: "obsidian.app",
      }),
    ).toEqual({ surface: "COMMERCIAL_SAAS", storeSlug: null });
  });

  it("resolves PLATFORM_SUPERADMIN on /admin/* and admin.{rootDomain}", () => {
    expect(
      classifyRequestSurface({
        host: "localhost:3000",
        pathname: "/admin/stores",
        rootDomain: root,
      }),
    ).toEqual({ surface: "PLATFORM_SUPERADMIN", storeSlug: null });

    expect(
      classifyRequestSurface({
        host: "admin.obsidian.app",
        pathname: "/subscriptions",
        rootDomain: "obsidian.app",
      }),
    ).toEqual({ surface: "PLATFORM_SUPERADMIN", storeSlug: null });
  });
});
