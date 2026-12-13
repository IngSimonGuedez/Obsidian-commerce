import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { buildDefaultThemeConfig } from "@/modules/storefront/theme-config";
import { StorefrontProductDetailView } from "@/modules/storefront/ui/storefront-product-detail";
import { ThemeEditorStudio } from "@/modules/storefront/ui/theme-editor-studio";
import { ThemeProvider } from "@/shared/theme/theme-provider";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/stores/casa-andina/storefront/editor",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Epic 006 — Storefront Editor Studio & Public PDP UI", () => {
  it("switches templates, toggles mobile preview, and surfaces WCAG contrast warnings in #056–#062 (CB-02)", () => {
    const defaultCfg = buildDefaultThemeConfig({
      storeName: "Casa Andina",
      templateId: "atelier-split",
    });

    render(
      <ThemeProvider>
        <ThemeEditorStudio
          initialThemeState={{
            storeId: "store-1",
            storeSlug: "casa-andina",
            storeName: "Casa Andina",
            storeStatus: "ACTIVE",
            currencyCode: "USD",
            role: "OWNER",
            draftConfig: defaultCfg,
            publishedConfig: defaultCfg,
            hasUnpublishedChanges: false,
            publishedAt: new Date("2026-12-13T10:00:00Z"),
            updatedAt: new Date("2026-12-13T10:00:00Z"),
          }}
          initialPages={[]}
          previewProducts={[]}
          categories={[]}
        />
      </ThemeProvider>,
    );

    // Toggle Mobile preview
    const mobileBtn = screen.getByRole("button", { name: /Vista móvil/i });
    fireEvent.click(mobileBtn);
    expect(mobileBtn).toHaveAttribute("aria-pressed", "true");

    // Switch to Brand Colors tab and introduce an unreadable color pair
    fireEvent.click(screen.getByRole("tab", { name: /Colores/i }));
    const primaryTextHex = screen.getByLabelText("Hex Texto principal");
    fireEvent.change(primaryTextHex, { target: { value: "#EEEEEE" } });

    expect(screen.getByTestId("wcag-contrast-warning")).toBeInTheDocument();
  });

  it("updates price, SKU, and availability live when selecting variants on #098 PDP (RF-02 / CB-04)", () => {
    const theme = buildDefaultThemeConfig({
      storeName: "Casa Andina",
      templateId: "atelier-split",
    });

    render(
      <StorefrontProductDetailView
        storeSlug="casa-andina"
        theme={theme}
        product={{
          id: "prod-1",
          slug: "chaqueta-mineral",
          title: "Chaqueta Mineral",
          subtitle: "Lana orgánica",
          description: "Confección local.",
          brandName: "Casa Andina",
          categoryName: "Abrigos",
          categorySlug: "abrigos",
          productKind: "PHYSICAL",
          trackInventory: true,
          allowBackorder: false,
          images: [],
          variants: [
            {
              id: "var-m",
              title: "Talla M",
              sku: "CHQ-M",
              optionValues: { Talla: "M" },
              priceMinor: 12000,
              formattedPrice: "$120.00",
              compareAtPriceMinor: null,
              formattedCompareAtPrice: null,
              stockOnHand: 6,
              available: true,
              isDefault: true,
            },
            {
              id: "var-l",
              title: "Talla L",
              sku: "CHQ-L",
              optionValues: { Talla: "L" },
              priceMinor: 14500,
              formattedPrice: "$145.00",
              compareAtPriceMinor: null,
              formattedCompareAtPrice: null,
              stockOnHand: 0,
              available: false,
              isDefault: false,
            },
          ],
        }}
      />,
    );

    expect(screen.getByTestId("pdp-active-price")).toHaveTextContent("$120.00");
    expect(screen.getByTestId("pdp-active-sku")).toHaveTextContent("SKU: CHQ-M");
    expect(screen.getByRole("button", { name: /Añadir al carrito/i })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Talla L" }));

    expect(screen.getByTestId("pdp-active-price")).toHaveTextContent("$145.00");
    expect(screen.getByTestId("pdp-active-sku")).toHaveTextContent("SKU: CHQ-L");
    expect(screen.getByTestId("pdp-availability")).toHaveTextContent("Agotado");
    expect(screen.getByRole("button", { name: /Agotado/i })).toBeDisabled();
  });
});
