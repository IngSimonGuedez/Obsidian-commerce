// @vitest-environment jsdom
import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PosWorkspaceView } from "@/modules/pos/pos-branches.service";
import {
  StorePosBranchesView,
  StorePosRegistersView,
  StorePosTerminalView,
} from "@/modules/pos/ui/merchant-pos-suite";

vi.mock("next/navigation", () => ({
  usePathname: () => "/stores/atelier-pos/pos",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("Epic 015 — OBSIDIAN POS Terminal, Cash Registers & Branches UI", () => {
  it("renders POS Terminal, Cash Registers & Branches Stock views", () => {
    const sampleWs: PosWorkspaceView = {
      store: {
        id: "s-pos-1",
        slug: "atelier-pos",
        name: "Atelier POS",
        currencyCode: "USD",
      },
      branches: [
        {
          id: "br-1",
          name: "Flagship Zona T",
          code: "BOG-01",
          address: "Calle 82",
          city: "Bogotá",
          countryCode: "CO",
          isDefault: true,
          isActive: true,
          createdAt: new Date().toISOString(),
        },
      ],
      branchStocks: [],
      registers: [],
      sales: [],
      catalogVariants: [
        {
          variantId: "v-1",
          sku: "BOL-CAF-01",
          label: "Bolso Cuero Sierra — Café (BOL-CAF-01)",
          priceMinor: 5000,
          priceFormatted: "$50.00",
          stockOnHand: 10,
        },
      ],
    };

    render(<StorePosTerminalView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", { name: /Terminal Punto de Venta \(POS\)/i }),
    ).toBeTruthy();

    render(<StorePosRegistersView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", { name: /Apertura y arqueo de caja/i }),
    ).toBeTruthy();

    render(<StorePosBranchesView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", {
        name: /Sucursales y sincronización unificada de stock/i,
      }),
    ).toBeTruthy();
  });
});
