// @vitest-environment jsdom
import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { LogisticsWorkspaceView } from "@/modules/logistics/advanced-logistics.service";
import {
  StoreLogisticsCarriersView,
  StoreLogisticsReturnsView,
  StoreLogisticsShipmentsView,
  StoreLogisticsWarehousesView,
} from "@/modules/logistics/ui/merchant-logistics-suite";
import { StorefrontReturnsPortalView } from "@/modules/logistics/ui/storefront-returns-portal-view";

vi.mock("next/navigation", () => ({
  usePathname: () => "/stores/atelier-log/logistics",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("Epic 016 — OBSIDIAN Advanced Logistics & Public Returns Portal UI", () => {
  it("renders Shipments, Carriers, Warehouses, Reverse Logistics & Public Returns Portal", () => {
    const sampleWs: LogisticsWorkspaceView = {
      store: {
        id: "s-log-1",
        slug: "atelier-log",
        name: "Atelier Logística",
        currencyCode: "USD",
      },
      carriers: [],
      shipments: [],
      returnShipments: [],
      transfers: [],
      eligibleOrders: [],
      warehouses: [],
      warehouseStocks: [],
      catalogVariants: [],
    };

    render(<StoreLogisticsShipmentsView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", {
        name: /Etiquetas automáticas y rastreo de envíos/i,
      }),
    ).toBeTruthy();

    render(<StoreLogisticsCarriersView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", {
        name: /Conectores de transportistas y tarifas/i,
      }),
    ).toBeTruthy();

    render(<StoreLogisticsWarehousesView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", {
        name: /Almacenes y transferencias de stock/i,
      }),
    ).toBeTruthy();

    render(<StoreLogisticsReturnsView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", {
        name: /Guías de devolución y recolección/i,
      }),
    ).toBeTruthy();

    render(
      <StorefrontReturnsPortalView
        storeName="Atelier Logística"
        storeSlug="atelier-log"
        returnWindowDays={30}
      />,
    );
    expect(
      screen.getByRole("heading", {
        name: /Portal de devoluciones — Atelier Logística/i,
      }),
    ).toBeTruthy();
  });
});
