import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MERCHANT_TEN_SECTIONS } from "@/modules/merchant-admin/navigation";
import { AccountSecurityView } from "@/modules/merchant-admin/ui/account-security-view";
import { GeneralSettingsView } from "@/modules/merchant-admin/ui/general-settings-view";
import { MerchantDashboardView } from "@/modules/merchant-admin/ui/merchant-dashboard-view";
import { MerchantWorkspaceShell } from "@/modules/merchant-admin/ui/merchant-workspace-shell";
import { TaxSettingsView } from "@/modules/merchant-admin/ui/tax-settings-view";
import type { StoreSettingsView } from "@/modules/tenants/store-settings.service";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/stores/casa-andina",
  useSearchParams: () => new URLSearchParams(),
}));

const BASE_SETTINGS_DATA: StoreSettingsView = {
  store: {
    id: "store-1",
    slug: "casa-andina",
    name: "Casa Andina",
    status: "ACTIVE",
    planTier: "FREE",
    countryCode: "PA",
    defaultCurrencyCode: "USD",
    timezone: "America/Panama",
    paidOrdersCount: 0,
  },
  role: "OWNER",
  currencyLocked: false,
  settings: {
    legalName: "Casa Andina Corp.",
    taxId: "RUC 8-910-221",
    contactEmail: "hola@andina.pa",
    contactPhone: "+507 6000 1122",
    fiscalAddress: "Calle 50, Torre Global",
    city: "Ciudad de Panamá",
    region: "Panamá",
    taxLabel: "ITBMS",
    taxRateBasisPoints: 700,
    taxInclusive: false,
    updatedAt: new Date("2026-12-11T12:00:00Z"),
  },
};

describe("Epic 004 — 10-Section MerchantWorkspaceShell & 7 OBSIDIAN Screens UI", () => {
  it("renders all 10 hierarchical sidebar sections, unread counter, and opens Ctrl+K contextual command dialog", () => {
    expect(MERCHANT_TEN_SECTIONS).toHaveLength(10);

    render(
      <MerchantWorkspaceShell
        activeStore={{
          id: "store-1",
          slug: "casa-andina",
          name: "Casa Andina",
          status: "ACTIVE",
          planTier: "FREE",
          defaultCurrencyCode: "USD",
          countryCode: "PA",
        }}
        memberRole="OWNER"
        user={{ fullName: "Simón Guédez", email: "simon@obsidian.app" }}
        allStores={[
          {
            id: "store-1",
            slug: "casa-andina",
            name: "Casa Andina",
            status: "ACTIVE",
            planTier: "FREE",
            countryCode: "PA",
            defaultCurrencyCode: "USD",
            role: "OWNER",
          },
        ]}
        unreadNotificationsCount={3}
      >
        <div>Stage Content</div>
      </MerchantWorkspaceShell>,
    );

    for (const section of MERCHANT_TEN_SECTIONS) {
      expect(screen.getAllByText(section.label).length).toBeGreaterThanOrEqual(1);
    }

    // Press Ctrl+K to open contextual store command dialog
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(
      screen.getByRole("dialog", { name: /Buscador rápido del comercio/i }),
    ).toBeInTheDocument();
  });

  it("renders #028 Dashboard empty state with 0.0% variations (zero NaN%) and guided activation steps", () => {
    const { container } = render(
      <MerchantDashboardView
        store={{
          slug: "casa-andina",
          name: "Casa Andina",
          status: "DRAFT",
          planTier: "FREE",
          countryCode: "CO",
          defaultCurrencyCode: "COP",
          timezone: "America/Bogota",
        }}
        role="OWNER"
        emailVerified={false}
        commercialCategory="Diseño y Hogar"
        initialSnapshot={{
          range: "30d",
          currencyCode: "COP",
          hasRecordedActivity: false,
          kpis: {
            grossSalesMinor: 0,
            grossSalesFormatted: "$0.00",
            grossSalesDeltaPercent: 0,
            netRevenueMinor: 0,
            netRevenueFormatted: "$0.00",
            netRevenueDeltaPercent: 0,
            ordersCount: 0,
            ordersDeltaPercent: 0,
            pendingOrdersCount: 0,
            newCustomersCount: 0,
            newCustomersDeltaPercent: 0,
            conversionRatePercent: 0,
            conversionDeltaPercent: 0,
          },
          series: [
            {
              date: "2026-12-10",
              label: "10 dic",
              grossSalesMinor: 0,
              netRevenueMinor: 0,
              formattedGross: "$0.00",
              ordersCount: 0,
            },
            {
              date: "2026-12-11",
              label: "11 dic",
              grossSalesMinor: 0,
              netRevenueMinor: 0,
              formattedGross: "$0.00",
              ordersCount: 0,
            },
          ],
          activationChecklist: [
            {
              id: "verify-email",
              title: "Confirmar identidad de correo del titular",
              description: "Habilita la publicación.",
              completed: false,
              href: "/stores/casa-andina/account/profile",
            },
          ],
        }}
      />,
    );

    expect(container.textContent).not.toContain("NaN");
    expect(
      screen.getByText(/Sin transacciones registradas/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Confirmar identidad de correo del titular/i),
    ).toBeInTheDocument();
  });

  it("locks base currency select on #063 once paidOrdersCount > 0 (CB-01)", () => {
    const { rerender } = render(
      <GeneralSettingsView initialData={BASE_SETTINGS_DATA} />,
    );

    const unlockedSelect = screen.getByLabelText(/Moneda base ISO 4217/i);
    expect(unlockedSelect).not.toBeDisabled();

    rerender(
      <GeneralSettingsView
        initialData={{
          ...BASE_SETTINGS_DATA,
          currencyLocked: true,
          store: { ...BASE_SETTINGS_DATA.store, paidOrdersCount: 4 },
        }}
      />,
    );

    const lockedSelect = screen.getByLabelText(/Moneda base ISO 4217/i);
    expect(lockedSelect).toBeDisabled();
    expect(screen.getByText(/Moneda base bloqueada en/i)).toBeInTheDocument();
  });

  it("recalculates exact minor-unit tax breakdown live on #067 when switching regional tax presets", () => {
    render(<TaxSettingsView initialData={BASE_SETTINGS_DATA} />);

    // Initial: USD 100.00 with ITBMS 7% exclusive -> net 100.00, tax 7.00, gross 107.00
    expect(screen.getByTestId("tax-sim-net").textContent).toContain("100");
    expect(screen.getByTestId("tax-sim-tax").textContent).toContain("7.00");
    expect(screen.getByTestId("tax-sim-gross").textContent).toContain("107.00");

    // Apply Colombia IVA 19% inclusive preset on USD 100.00 -> gross stays 100.00
    fireEvent.click(screen.getByRole("button", { name: /Colombia · IVA 19%/i }));
    expect(screen.getByTestId("tax-sim-gross").textContent).toContain("100.00");
  });

  it("gates mass remote-session revocation on #092 behind SplitConfirmDialog phrase REVOCAR (CB-02)", () => {
    render(
      <AccountSecurityView
        storeTimezone="America/Panama"
        userEmail="simon@obsidian.app"
        initialSessions={[
          {
            id: "sess-1",
            deviceLabel: "Chrome en Linux",
            userAgent: "Chrome/131",
            ipAddress: "127.0.0.1",
            createdAt: new Date("2026-12-11T10:00:00Z"),
            expiresAt: new Date("2027-01-10T10:00:00Z"),
            isCurrent: true,
          },
          {
            id: "sess-2",
            deviceLabel: "Safari en iOS",
            userAgent: "Safari/605",
            ipAddress: "190.24.10.99",
            createdAt: new Date("2026-12-10T18:00:00Z"),
            expiresAt: new Date("2027-01-09T18:00:00Z"),
            isCurrent: false,
          },
        ]}
      />,
    );

    expect(screen.getByText("Sesión actual")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Cerrar todas las demás sesiones \(1\)/i }),
    );

    const confirmBtn = screen.getByRole("button", {
      name: /Revocar sesiones remotas/i,
    });
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText("REVOCAR"), {
      target: { value: "REVOCAR" },
    });
    expect(confirmBtn).not.toBeDisabled();
  });
});
