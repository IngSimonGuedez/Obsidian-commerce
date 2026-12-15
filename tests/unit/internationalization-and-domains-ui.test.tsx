import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { COMMERCIAL_LEGAL_DOCUMENTS } from "@/modules/commercial/legal-documents";
import {
  CommercialDemoRequestView,
  CommercialPlanCompareView,
  CommercialTemplatesGalleryView,
} from "@/modules/commercial/ui/commercial-expansion-views";
import { LegalDocumentView } from "@/modules/commercial/ui/legal-document-view";
import { StorefrontForgotPasswordView } from "@/modules/customers/ui/storefront-forgot-password-view";
import {
  SuperadminGlobalProvidersView,
  SuperadminGlobalThemesView,
} from "@/modules/superadmin/ui/superadmin-themes-providers-views";
import {
  convertMoneyByMicros,
  detectRedirectCycle,
  type StoreInternationalizationWorkspace,
} from "@/modules/tenants/internationalization.service";
import { classifyRequestSurface } from "@/modules/tenants/surface-classifier";
import {
  StoreCurrenciesSettingsView,
  StoreDomainsSettingsView,
  StoreSeoMetadataView,
} from "@/modules/tenants/ui/merchant-internationalization-suite";
import { Money } from "@/shared/domain/money";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
    push: vi.fn(),
  }),
  usePathname: () => "/stores/casa-bruma/settings/domains",
}));

const BASE_I18N_WORKSPACE: StoreInternationalizationWorkspace = {
  store: {
    id: "st-012",
    slug: "casa-bruma",
    name: "Casa Bruma",
    planTier: "FREE",
    countryCode: "CO",
    baseCurrencyCode: "USD",
    customDomainAllowed: false,
    freeSubdomainHost: "casa-bruma.obsidian.commerce",
  },
  role: "OWNER",
  domains: [],
  currencies: [
    {
      id: "cur-1",
      currencyCode: "CLP",
      currencyName: "Peso chileno",
      minorUnits: 0,
      rateMicros: 980_000_000,
      rateDisplay: "980.0000",
      roundingMode: "EXACT",
      isEnabled: true,
      sampleBaseFormatted: "US$ 100.00",
      sampleConvertedFormatted: "$98.000",
    },
  ],
  languages: [
    {
      id: "lang-1",
      localeCode: "es-419",
      label: "Español (Latinoamérica)",
      isDefault: true,
      isPublished: true,
      translationsJson: { "nav.catalog": "Catálogo" },
      keysCount: 1,
    },
  ],
  shippingZones: [],
  brands: [],
  mediaBanners: [],
  seoSettings: {
    productTitleTemplate: "{{product_title}} — {{store_name}}",
    categoryTitleTemplate: "{{category_name}} | {{store_name}}",
    canonicalDomainPreference: "CUSTOM_IF_ACTIVE",
    robotsPolicy: "INDEX_FOLLOW",
    structuredDataEnabled: true,
    twitterCardStyle: "SUMMARY_LARGE_IMAGE",
  },
  seoRedirects: [],
};

describe("Epic 012 — BigInt Multi-Currency, Redirect Cycle Detector (`CB-03`), Custom Domain Classifier & 15 OBSIDIAN Views UI", () => {
  it("converts ISO 4217 money via BigInt micros without float drift (`#068`), detects redirect loops (`CB-03`), and maps verified custom domains (`#070`)", () => {
    // US$ 49.99 (4999 cents) * 980.000000 CLP/USD -> 48,990 CLP (0 decimals)
    const usd = Money.fromMinor(4999, "USD");
    const clp = convertMoneyByMicros({
      base: usd,
      targetCurrency: "CLP",
      rateMicros: 980_000_000,
    });
    expect(clp.currency).toBe("CLP");
    expect(clp.amountMinor).toBe(48990);

    // US$ 10.25 (1025 cents) * 20.000000 MXN/USD = MX$ 205.00 (20500 cents)
    const mxn = convertMoneyByMicros({
      base: Money.fromMinor(1025, "USD"),
      targetCurrency: "MXN",
      rateMicros: 20_000_000,
    });
    expect(mxn.amountMinor).toBe(20500);

    // Redirect cycle prevention (`CB-03`)
    const existing = [
      { sourcePath: "/antiguo", targetPath: "/intermedio" },
      { sourcePath: "/intermedio", targetPath: "/nuevo" },
    ];
    expect(
      detectRedirectCycle({
        existingRedirects: existing,
        sourcePath: "/mismo",
        targetPath: "/mismo",
      }),
    ).toBe(true);
    expect(
      detectRedirectCycle({
        existingRedirects: existing,
        sourcePath: "/nuevo",
        targetPath: "/antiguo",
      }),
    ).toBe(true);
    expect(
      detectRedirectCycle({
        existingRedirects: existing,
        sourcePath: "/campana-2024",
        targetPath: "/antiguo",
      }),
    ).toBe(false);

    // Custom domain resolution in `classifyRequestSurface`
    const hostMap = new Map([["tienda.casabruma.co", "casa-bruma"]]);
    expect(
      classifyRequestSurface({
        host: "tienda.casabruma.co",
        pathname: "/products/pieza-01",
        rootDomain: "obsidian.commerce",
        customDomainHostMap: hostMap,
      }),
    ).toEqual({ surface: "BUYER_STOREFRONT", storeSlug: "casa-bruma" });
  });

  it("renders `#070` FREE plan domain gate (`CB-01`), `#068` Multi-Currency, `#077` SERP Preview, and `#105` Buyer Forgot Password", () => {
    const u1 = render(
      <StoreDomainsSettingsView initialData={BASE_I18N_WORKSPACE} />,
    );
    expect(
      screen.getByText(/Disponible desde el plan Starter/i),
    ).toBeInTheDocument();
    u1.unmount();

    const u2 = render(
      <StoreCurrenciesSettingsView initialData={BASE_I18N_WORKSPACE} />,
    );
    expect(screen.getByText(/980\.0000/)).toBeInTheDocument();
    u2.unmount();

    const u3 = render(
      <StoreSeoMetadataView initialData={BASE_I18N_WORKSPACE} />,
    );
    expect(
      screen.getByText("Lámpara Akari 04 — Casa Bruma"),
    ).toBeInTheDocument();
    u3.unmount();

    render(
      <StorefrontForgotPasswordView
        storeSlug="casa-bruma"
        storeName="Casa Bruma"
      />,
    );
    expect(
      screen.getByText(/Recuperar contraseña de comprador/i),
    ).toBeInTheDocument();
  });

  it("renders `#004` Templates Gallery, `#006` Plan Compare, `#012` Demo, `#016` DPA, `#127` Global Themes, and `#134` Global Providers", () => {
    const viewer = {
      isAuthenticated: false,
      userFullName: null,
      primaryStoreSlug: null,
    };
    const theme = {
      templateId: "atelier-split",
      name: "Atelier Split",
      tagline: "Cabecera carbón arquitectónica.",
      idealFor: "Diseño industrial",
      minPlanTier: "FREE" as const,
      previewImageUrl: "/demo-catalog/piece-01.png",
      accentHex: "#0787A4",
      isActive: true,
      isFeatured: true,
      updatedAt: "2026-12-14T10:00:00.000Z",
    };

    const u1 = render(
      <CommercialTemplatesGalleryView viewer={viewer} themes={[theme]} />,
    );
    expect(screen.getByText("Atelier Split")).toBeInTheDocument();
    u1.unmount();

    const u2 = render(<CommercialPlanCompareView viewer={viewer} />);
    expect(
      screen.getByText(/Comparativa técnica y comercial de planes/i),
    ).toBeInTheDocument();
    u2.unmount();

    const u3 = render(<CommercialDemoRequestView viewer={viewer} />);
    expect(
      screen.getByText(/Agenda una sesión técnica de arquitectura/i),
    ).toBeInTheDocument();
    u3.unmount();

    const u4 = render(
      <LegalDocumentView
        document={COMMERCIAL_LEGAL_DOCUMENTS.dpa}
        viewer={viewer}
      />,
    );
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Acuerdo de tratamiento de datos personales/i,
      }),
    ).toBeInTheDocument();
    u4.unmount();

    const u5 = render(<SuperadminGlobalThemesView initialThemes={[theme]} />);
    expect(
      screen.getByText(/Catálogo global de plantillas por plan/i),
    ).toBeInTheDocument();
    u5.unmount();

    render(
      <SuperadminGlobalProvidersView
        initialProviders={[
          {
            providerCode: "STRIPE_GLOBAL",
            category: "PAYMENTS",
            displayName: "Stripe Connect & Billing Global",
            regionScope: "Global",
            mode: "SANDBOX",
            status: "OPERATIONAL",
            endpointHint: "api.stripe.com",
            updatedAt: "2026-12-14T10:00:00.000Z",
          },
        ]}
      />,
    );
    expect(
      screen.getByText("Stripe Connect & Billing Global"),
    ).toBeInTheDocument();
  });
});
