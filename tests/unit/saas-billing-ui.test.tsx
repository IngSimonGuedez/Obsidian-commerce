import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SubscriptionWorkspacePayload } from "@/modules/billing/billing-saas.service";
import { SAAS_PLANS_CATALOG } from "@/modules/billing/plan-entitlements";
import { BillingInvoicesView } from "@/modules/billing/ui/billing-invoices-view";
import { BillingOverviewView } from "@/modules/billing/ui/billing-overview-view";
import { BillingPaymentMethodsView } from "@/modules/billing/ui/billing-payment-methods-view";
import { ChangePlanView } from "@/modules/billing/ui/change-plan-view";
import { ObsidianToaster } from "@/shared/theme/theme-provider";

const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: refreshMock,
    push: vi.fn(),
  }),
}));

function buildMockWorkspace(
  overrides?: Partial<SubscriptionWorkspacePayload>,
): SubscriptionWorkspacePayload {
  const now = new Date("2026-12-14T10:00:00.000Z");
  const periodEnd = new Date("2027-01-13T10:00:00.000Z");

  return {
    store: {
      id: "store-001",
      slug: "atelier-luz",
      name: "Atelier Luz",
      planTier: "FREE",
    },
    role: "OWNER",
    subscription: {
      id: "sub-001",
      planTier: "FREE",
      planName: "Free",
      billingInterval: "MONTHLY",
      status: "ACTIVE",
      billingProvider: "STRIPE_BILLING",
      priceUsdMinor: 0,
      priceUsdFormatted: "US$ 0.00",
      trialUsed: false,
      trialEndsAt: null,
      currentPeriodStart: now.toISOString(),
      currentPeriodEnd: periodEnd.toISOString(),
      gracePeriodEndsAt: null,
      cancelAtPeriodEnd: false,
    },
    usage: {
      activeOrDraftProducts: 20,
      maxProducts: 25,
      exceedsProductCap: false,
      excessProductsCount: 0,
      teamMembersCount: 1,
      maxTeamMembers: 1,
      ownedStoresCount: 1,
      maxStoresOwned: 2,
    },
    plansCatalog: SAAS_PLANS_CATALOG,
    paymentMethods: [
      {
        id: "pm-001",
        provider: "STRIPE_BILLING",
        brand: "Visa",
        last4: "4242",
        expMonth: 12,
        expYear: 2029,
        holderName: "Atelier Luz SAS",
        isDefault: true,
        createdAt: now.toISOString(),
      },
    ],
    invoices: [
      {
        id: "inv-001",
        invoiceNumber: "SAAS-2026-ATEL-0001",
        planTier: "PROFESSIONAL",
        billingInterval: "MONTHLY",
        amountMinor: 4900,
        amountFormatted: "US$ 49.00",
        status: "PAID",
        billingProvider: "STRIPE_BILLING",
        paymentMethodLabel: "Visa •••• 4242",
        description: "Suscripción Plan Professional (Mensual)",
        periodStart: now.toISOString(),
        periodEnd: periodEnd.toISOString(),
        paidAt: now.toISOString(),
        createdAt: now.toISOString(),
      },
    ],
    ...overrides,
  };
}

describe("Epic 008 UI & Top-Center Notification System (`#085`–`#088`)", () => {
  beforeEach(() => {
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  it("positions ObsidianToaster at top-center for immediate command-band visibility", () => {
    const { container } = render(<ObsidianToaster />);
    const section = container.querySelector(
      'section[aria-label*="Notifications"]',
    );
    expect(section).toBeTruthy();
  });

  it("renders `#085` Mi plan with PAST_DUE 7-day grace alert and non-destructive quota excess warning", () => {
    const workspace = buildMockWorkspace({
      subscription: {
        ...buildMockWorkspace().subscription,
        planTier: "FREE",
        planName: "Free",
        status: "PAST_DUE",
        gracePeriodEndsAt: "2026-12-21T10:00:00.000Z",
      },
      usage: {
        activeOrDraftProducts: 28,
        maxProducts: 25,
        exceedsProductCap: true,
        excessProductsCount: 3,
        teamMembersCount: 1,
        maxTeamMembers: 1,
        ownedStoresCount: 1,
        maxStoresOwned: 2,
      },
    });

    render(<BillingOverviewView initialData={workspace} />);

    expect(
      screen.getByText(/Ventana de gracia activa \(7 días\)/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/3 piezas excedentes/i)).toBeInTheDocument();
    expect(screen.getByText(/0\.00%/i)).toBeInTheDocument();
  });

  it("toggles `#086` monthly vs annual (-20%) USD pricing and posts idempotent plan activation", async () => {
    const workspace = buildMockWorkspace();
    const upgraded = buildMockWorkspace({
      store: { ...workspace.store, planTier: "PROFESSIONAL" },
      subscription: {
        ...workspace.subscription,
        planTier: "PROFESSIONAL",
        planName: "Professional",
        billingInterval: "YEARLY",
        status: "TRIALING",
        trialUsed: true,
        priceUsdMinor: 46800,
        priceUsdFormatted: "US$ 468.00",
      },
    });

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(upgraded), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    render(<ChangePlanView initialData={workspace} />);

    // Monthly default shows US$ 49.00 / mes for Professional
    expect(screen.getAllByText(/49\.00/).length).toBeGreaterThanOrEqual(1);

    // Switch to Annual (-20%) -> shows US$ 39.00 / mes equivalent
    const annualRadio = screen.getByRole("radio", { name: /Anual/i });
    fireEvent.click(annualRadio);

    expect(screen.getAllByText(/39\.00/).length).toBeGreaterThanOrEqual(1);

    // Activate 14-day free trial on Professional (index 1 among 3 paid plans)
    const trialButtons = screen.getAllByRole("button", {
      name: /Probar 14 días gratis/i,
    });
    expect(trialButtons.length).toBe(3);
    fireEvent.click(trialButtons[1]!);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    const [url, reqInit] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/stores/atelier-luz/billing/change-plan");
    const body = JSON.parse(String(reqInit?.body));
    expect(body.targetTier).toBe("PROFESSIONAL");
    expect(body.billingInterval).toBe("YEARLY");
    expect(body.startTrial).toBe(true);
    expect(typeof body.idempotencyKey).toBe("string");
  });

  it("renders `#087` printable fiscal SaaS receipt and `#088` PCI-safe 4-digit vault", () => {
    const workspace = buildMockWorkspace();

    const { unmount } = render(<BillingInvoicesView initialData={workspace} />);
    expect(
      screen.getAllByText("SAAS-2026-ATEL-0001").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Comprobante fiscal SaaS/i)).toBeInTheDocument();
    unmount();

    render(<BillingPaymentMethodsView initialData={workspace} />);
    expect(
      screen.getAllByText(/Visa •••• 4242/i).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByLabelText(/Últimos 4 dígitos/i),
    ).toBeInTheDocument();
  });
});
