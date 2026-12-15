// @vitest-environment jsdom
import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { B2bMerchantWorkspaceView } from "@/modules/b2b/b2b-wholesale.service";
import {
  StoreB2bApprovalsView,
  StoreB2bCompaniesView,
  StoreB2bPriceListsView,
  StoreB2bQuotesView,
} from "@/modules/b2b/ui/merchant-b2b-suite";
import { StorefrontWholesalePortalView } from "@/modules/b2b/ui/storefront-wholesale-portal-view";

vi.mock("next/navigation", () => ({
  usePathname: () => "/stores/atelier-b2b/b2b",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("Epic 014 — OBSIDIAN B2B Wholesale Merchant & Storefront Portal UI", () => {
  it("renders B2B Companies, Price Lists & Volume Tiers, RFQ Quotes, Approvals Queue & Public Wholesale Portal", () => {
    const sampleWs: B2bMerchantWorkspaceView = {
      store: {
        id: "s-b2b-1",
        slug: "atelier-b2b",
        name: "Atelier B2B",
        planTier: "PROFESSIONAL",
        currencyCode: "USD",
        b2bEligible: true,
      },
      priceLists: [
        {
          id: "pl-1",
          name: "Distribuidor Oro",
          code: "DIST-GOLD",
          discountBasisPoints: 1500,
          minOrderAmountMinor: 30000,
          minOrderFormatted: "$300.00",
          paymentTerms: "NET_30",
          isActive: true,
          createdAt: new Date().toISOString(),
        },
      ],
      volumeTiers: [],
      companies: [],
      quotes: [],
      catalogVariants: [
        {
          variantId: "v-1",
          sku: "AND-BLK-L",
          label: "Chaqueta Técnica Andes — Negra / L (AND-BLK-L)",
          retailPriceMinor: 10000,
          retailPriceFormatted: "$100.00",
          stockOnHand: 500,
        },
      ],
    };

    render(<StoreB2bCompaniesView initialData={sampleWs} />);
    expect(
      screen.getByText(/Cuentas empresariales y crédito corporativo/i),
    ).toBeTruthy();

    render(<StoreB2bPriceListsView initialData={sampleWs} />);
    expect(
      screen.getByText(/Listas mayoristas y compras por volumen/i),
    ).toBeTruthy();

    render(<StoreB2bQuotesView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", { name: /Solicitudes de cotización \(RFQ\)/i }),
    ).toBeTruthy();

    render(<StoreB2bApprovalsView initialData={sampleWs} />);
    expect(
      screen.getByText(/Flujos de aprobación de órdenes corporativas/i),
    ).toBeTruthy();

    render(
      <StorefrontWholesalePortalView
        storeName="Atelier B2B"
        storeSlug="atelier-b2b"
        currencyCode="USD"
        variants={sampleWs.catalogVariants}
      />,
    );
    expect(screen.getByText(/Portal Mayorista B2B — Atelier B2B/i)).toBeTruthy();
  });
});
