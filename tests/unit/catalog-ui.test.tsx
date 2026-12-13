import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InventoryKardexView } from "@/modules/catalog/ui/inventory-kardex-view";
import { ProductPieceStudio } from "@/modules/catalog/ui/product-piece-studio";
import { ProductsCatalogView } from "@/modules/catalog/ui/products-catalog-view";
import { ThemeProvider } from "@/shared/theme/theme-provider";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/stores/atelier-sur/products",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Epic 005 — OBSIDIAN Catalog, Variant Studio & Kardex UI", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders #031 ProductsCatalogView quota bar, dash filters, and CB-01 archive warning", () => {
    render(
      <ThemeProvider>
        <ProductsCatalogView
          storeSlug="atelier-sur"
          canEdit={true}
          initialPlanUsage={{
            planTier: "FREE",
            usedProducts: 1,
            maxProducts: 25,
            canCreateMore: true,
          }}
          categories={[
            {
              id: "cat-1",
              storeId: "store-1",
              parentId: null,
              name: "Iluminación",
              slug: "iluminacion",
              description: null,
              sortOrder: 0,
              productCount: 1,
              updatedAt: new Date("2026-12-12T10:00:00Z"),
            },
          ]}
          initialProducts={[
            {
              id: "prod-1",
              storeId: "store-1",
              categoryId: "cat-1",
              categoryName: "Iluminación",
              title: "Lámpara Akari Obsidian",
              slug: "lampara-akari-obsidian",
              subtitle: "Edición numerada",
              brandName: "Atelier Sur",
              productKind: "PHYSICAL",
              status: "ACTIVE",
              trackInventory: true,
              allowBackorder: false,
              hasHistoricalOrders: true,
              leadImageUrl: null,
              leadSku: "AKR-001",
              minPriceMinor: 42000,
              formattedMinPrice: "$420.00",
              totalStockOnHand: 9,
              variantCount: 2,
              updatedAt: new Date("2026-12-12T10:00:00Z"),
            },
          ]}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText("1 / 25 piezas")).toBeInTheDocument();
    expect(screen.getByText("Lámpara Akari Obsidian")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Eliminar o archivar Lámpara Akari Obsidian/i }),
    );
    expect(screen.getByText("Archivar pieza con historial")).toBeInTheDocument();
    expect(screen.getByText("ARCHIVAR")).toBeInTheDocument();
  });

  it("toggles product publication status inline via PATCH switch on #031", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ productId: "prod-1", status: "DRAFT" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    render(
      <ThemeProvider>
        <ProductsCatalogView
          storeSlug="atelier-sur"
          canEdit={true}
          initialPlanUsage={{
            planTier: "FREE",
            usedProducts: 1,
            maxProducts: 25,
            canCreateMore: true,
          }}
          categories={[]}
          initialProducts={[
            {
              id: "prod-1",
              storeId: "store-1",
              categoryId: null,
              categoryName: null,
              title: "Lámpara Akari Obsidian",
              slug: "lampara-akari-obsidian",
              subtitle: null,
              brandName: "Atelier Sur",
              productKind: "PHYSICAL",
              status: "ACTIVE",
              trackInventory: true,
              allowBackorder: false,
              hasHistoricalOrders: false,
              leadImageUrl: null,
              leadSku: "AKR-001",
              minPriceMinor: 42000,
              formattedMinPrice: "$420.00",
              totalStockOnHand: 12,
              variantCount: 1,
              updatedAt: new Date("2026-12-12T10:00:00Z"),
            },
          ]}
        />
      </ThemeProvider>,
    );

    const statusSwitch = screen.getByRole("switch", {
      name: /Cambiar estado de publicación de Lámpara Akari Obsidian/i,
    });
    expect(statusSwitch).toHaveAttribute("aria-checked", "true");

    fireEvent.click(statusSwitch);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/stores/atelier-sur/catalog/products/prod-1",
        expect.objectContaining({
          method: "PATCH",
        }),
      );
      expect(statusSwitch).toHaveAttribute("aria-checked", "false");
    });
  });

  it("updates Live Showcase Preview in #032/#033 and generates Cartesian variants across option axes", () => {
    render(
      <ThemeProvider>
        <ProductPieceStudio
          storeSlug="atelier-sur"
          currencyCode="CLP"
          canEdit={true}
          categories={[]}
          initialProduct={null}
        />
      </ThemeProvider>,
    );

    fireEvent.change(screen.getByLabelText(/Título de la pieza/i), {
      target: { value: "Banca Basalto" },
    });
    expect(screen.getByTestId("studio-preview-title")).toHaveTextContent(
      "Banca Basalto",
    );

    fireEvent.click(screen.getByRole("button", { name: /03 Precios y Variantes/i }));

    fireEvent.click(screen.getByRole("button", { name: /Añadir eje/i }));
    fireEvent.change(screen.getByLabelText("Nombre del eje 1"), {
      target: { value: "Color" },
    });
    fireEvent.change(screen.getByLabelText("Valores del eje 1"), {
      target: { value: "Carbón, Arena" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Añadir eje/i }));
    fireEvent.change(screen.getByLabelText("Nombre del eje 2"), {
      target: { value: "Largo" },
    });
    fireEvent.change(screen.getByLabelText("Valores del eje 2"), {
      target: { value: "120cm, 160cm" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Generar matriz/i }));

    expect(screen.getByDisplayValue("BANCA-BASALTO-CARBON-120CM")).toBeInTheDocument();
    expect(screen.getByDisplayValue("BANCA-BASALTO-ARENA-160CM")).toBeInTheDocument();
    expect(screen.getByText(/4 variantes/i)).toBeInTheDocument();
  });

  it("renders #037 InventoryKardexView telemetry and opens the stock adjustment drawer", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ movements: [] }),
      }),
    );

    render(
      <ThemeProvider>
        <InventoryKardexView
          storeSlug="atelier-sur"
          storeTimezone="America/Bogota"
          initialSummary={{
            totalSkus: 1,
            totalUnits: 3,
            lowStockCount: 1,
            outOfStockCount: 0,
          }}
          initialRecentMovements={[]}
          initialItems={[
            {
              variantId: "var-1",
              productId: "prod-1",
              productTitle: "Silla Mineral",
              productKind: "PHYSICAL",
              productStatus: "ACTIVE",
              variantTitle: "Carbón",
              sku: "SIL-CRB-01",
              stockOnHand: 3,
              lowStockThreshold: 5,
              trackInventory: true,
              allowBackorder: false,
              isLowStock: true,
              isOutOfStock: false,
              formattedPrice: "$190.00",
            },
          ]}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText("SIL-CRB-01")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Ajustar stock/i }));
    expect(screen.getByRole("dialog", { name: "SIL-CRB-01" })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/Sin movimientos previos para este SKU/i)).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /Aplicar ajuste al Kardex/i })).toBeInTheDocument();
  });
});
