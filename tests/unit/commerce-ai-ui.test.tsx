// @vitest-environment jsdom
import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AiWorkspaceView } from "@/modules/ai/commerce-ai.service";
import {
  StoreAiAssistantView,
  StoreAiCopywriterView,
  StoreAiForecastView,
} from "@/modules/ai/ui/merchant-ai-suite";

vi.mock("next/navigation", () => ({
  usePathname: () => "/stores/atelier-ai/ai",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("Epic 017 — OBSIDIAN Commerce AI Assistant, Copywriter & Forecast UI", () => {
  it("renders Setup Assistant, AI Copywriter & Visual Briefs, and Forecast & Recommendations views", () => {
    const sampleWs: AiWorkspaceView = {
      store: {
        id: "s-ai-1",
        slug: "atelier-ai",
        name: "Atelier IA",
        planTier: "PROFESSIONAL",
        currencyCode: "USD",
      },
      quota: {
        usedThisMonth: 2,
        monthlyQuota: 250,
        remaining: 248,
      },
      readiness: {
        score: 50,
        completedCount: 3,
        totalCount: 6,
        steps: [
          {
            key: "catalog_active",
            title: "Publicar al menos 1 producto activo",
            completed: true,
            href: "/stores/atelier-ai/products",
            hint: "Catálogo activo",
          },
        ],
      },
      generations: [],
      forecasts: [
        {
          variantId: "v-1",
          sku: "LAM-MAT-01",
          label: "Lámpara Monolito — Mate",
          stockOnHand: 5,
          unitsSold30d: 30,
          dailyVelocityDisplay: "1.00",
          daysOfCover: 5,
          stockoutRisk: "CRITICAL",
          recommendedReorderQty: 25,
          projected30dRevenueFormatted: "$1,500.00",
        },
      ],
      recommendations: [],
      products: [
        {
          id: "p-1",
          title: "Lámpara Monolito",
          slug: "lampara-monolito",
          status: "ACTIVE",
          brandName: "OBSIDIAN",
        },
      ],
    };

    render(<StoreAiAssistantView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", {
        name: /Asistente inteligente de configuración/i,
      }),
    ).toBeTruthy();

    render(<StoreAiCopywriterView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", {
        name: /Generador de descripciones y briefs visuales/i,
      }),
    ).toBeTruthy();

    render(<StoreAiForecastView initialData={sampleWs} />);
    expect(
      screen.getByRole("heading", {
        name: /Predicción de demanda y recomendaciones/i,
      }),
    ).toBeTruthy();
  });
});
