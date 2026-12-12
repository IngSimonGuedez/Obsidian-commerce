import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OnboardingStudio } from "@/modules/tenants/ui/onboarding-studio";
import { StoresPortfolioIndex } from "@/modules/tenants/ui/stores-portfolio-index";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("OBSIDIAN Onboarding Studio & Multi-Store Portfolio UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  it("updates Live Blueprint Dossier domain and auto-selects CLP (0 dec.) when switching country to Chile", () => {
    render(
      <OnboardingStudio
        userEmail="simon@obsidian.app"
        emailVerified={false}
        freeStoresOwnedCount={0}
        maxFreeStores={2}
      />,
    );

    const storeNameInput = screen.getByLabelText(/Nombre público de la tienda/i);
    fireEvent.change(storeNameInput, { target: { value: "Casa Cordillera" } });

    expect(screen.getByTestId("onboarding-preview-name")).toHaveTextContent(
      "Casa Cordillera",
    );
    expect(screen.getByTestId("onboarding-preview-domain")).toHaveTextContent(
      "casa-cordillera.localhost:3000",
    );

    // Advance to Chapter 02 (País y Divisa)
    fireEvent.click(screen.getByRole("button", { name: /Siguiente capítulo/i }));

    const countrySelect = screen.getByLabelText(/País principal de operación/i);
    fireEvent.change(countrySelect, { target: { value: "CL" } });

    expect(screen.getByTestId("onboarding-preview-currency")).toHaveTextContent(
      "CLP ($) · 0 dec.",
    );
  });

  it("renders numbered architectural portfolio rows and enforces Free plan quota action state", () => {
    render(
      <StoresPortfolioIndex
        userFullName="Simón Guédez"
        userEmail="simon@obsidian.app"
        emailVerified={true}
        freeStoresOwnedCount={2}
        maxFreeStores={2}
        stores={[
          {
            id: "s1",
            slug: "atelier-sur",
            name: "Atelier Sur",
            status: "ACTIVE",
            planTier: "FREE",
            countryCode: "CO",
            defaultCurrencyCode: "COP",
            role: "OWNER",
          },
          {
            id: "s2",
            slug: "casa-cordillera",
            name: "Casa Cordillera",
            status: "DRAFT",
            planTier: "FREE",
            countryCode: "CL",
            defaultCurrencyCode: "CLP",
            role: "OWNER",
          },
        ]}
      />,
    );

    expect(screen.getByText("2 / 2 tiendas")).toBeInTheDocument();
    expect(screen.getByText("Atelier Sur")).toBeInTheDocument();
    expect(screen.getByText("Casa Cordillera")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Ampliar cupo con Plan Pro/i }),
    ).toBeInTheDocument();
  });
});
