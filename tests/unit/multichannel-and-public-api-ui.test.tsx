// @vitest-environment jsdom
import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { MultichannelWorkspaceView } from "@/modules/multichannel/multichannel-public-api.service";
import {
  StoreDeveloperApiView,
  StoreMultichannelHubView,
  StoreMultiStorefrontsView,
} from "@/modules/multichannel/ui/merchant-multichannel-suite";

vi.mock("next/navigation", () => ({
  usePathname: () => "/stores/atelier-mch/channels",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("Epic 018 — OBSIDIAN Multichannel, Multi-Storefront & Public API v1 UI", () => {
  it("renders Channels Hub, Multi-Storefronts & Public API v1 Developer views", () => {
    const sampleWs: MultichannelWorkspaceView = {
      store: {
        id: "s-mch-1",
        slug: "atelier-mch",
        name: "Atelier Multicanal",
        currencyCode: "USD",
      },
      channels: [],
      storefronts: [],
      activeApiKeysCount: 1,
      activeProductsCount: 8,
      openApiUrl: "/api/v1/openapi",
    };

    render(<StoreMultichannelHubView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", {
        name: /Canales de venta y marketplaces/i,
      }),
    ).toBeTruthy();

    render(<StoreMultiStorefrontsView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", {
        name: /Escaparates y multi-storefront/i,
      }),
    ).toBeTruthy();

    render(<StoreDeveloperApiView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", {
        name: /Public API v1 y documentación OpenAPI/i,
      }),
    ).toBeTruthy();
  });
});
