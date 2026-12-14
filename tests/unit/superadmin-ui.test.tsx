import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  SuperadminGlobalDashboardPayload,
  SuperadminPlatformPlanRow,
  SuperadminSupportTicketItem,
} from "@/modules/superadmin/superadmin.service";
import { SuperadminDashboardView } from "@/modules/superadmin/ui/superadmin-dashboard-view";
import { SuperadminPlansView } from "@/modules/superadmin/ui/superadmin-plans-view";
import { SuperadminSupportView } from "@/modules/superadmin/ui/superadmin-support-view";
import {
  SuperadminRestrictedGate,
  SuperadminWorkspaceShell,
} from "@/modules/superadmin/ui/superadmin-workspace-shell";

const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: refreshMock,
    push: vi.fn(),
  }),
  usePathname: () => "/admin/dashboard",
}));

const MOCK_DASHBOARD: SuperadminGlobalDashboardPayload = {
  kpis: {
    mrrUsdMinor: 19800,
    mrrUsdFormatted: "US$ 198.00",
    arrUsdMinor: 237600,
    arrUsdFormatted: "US$ 2,376.00",
    totalStoresCount: 12,
    activeStoresCount: 10,
    suspendedStoresCount: 1,
    draftStoresCount: 1,
    totalUsersCount: 15,
    openTicketsCount: 2,
    urgentTicketsCount: 1,
    paidOrdersGlobalCount: 84,
    commercialLeadsCount: 5,
    collectedBillingUsdMinor: 64000,
    collectedBillingUsdFormatted: "US$ 640.00",
  },
  planDistribution: [
    { tier: "FREE", storesCount: 6, percentage: 50 },
    { tier: "STARTER", storesCount: 3, percentage: 25 },
    { tier: "PROFESSIONAL", storesCount: 2, percentage: 17 },
    { tier: "ENTERPRISE", storesCount: 1, percentage: 8 },
  ],
  recentStores: [
    {
      id: "st-01",
      slug: "atelier-norte",
      name: "Atelier Norte",
      status: "ACTIVE",
      planTier: "PROFESSIONAL",
      countryCode: "CO",
      currencyCode: "COP",
      ownerEmail: "valeria@norte.co",
      createdAt: "2026-12-14T10:00:00.000Z",
    },
  ],
  recentAuditLogs: [
    {
      id: "aud-01",
      action: "SUPERADMIN_STORE_SUSPENDED",
      entityType: "stores",
      entityId: "st-99",
      storeId: "st-99",
      createdAt: "2026-12-14T11:00:00.000Z",
    },
  ],
};

const MOCK_PLANS: ReadonlyArray<SuperadminPlatformPlanRow> = [
  {
    tier: "FREE",
    code: "01",
    name: "Free",
    tagline: "Validación sin costo fijo",
    monthlyUsdMinor: 0,
    monthlyUsdFormatted: "US$ 0.00",
    yearlyMonthlyEquivalentUsdMinor: 0,
    yearlyMonthlyEquivalentFormatted: "US$ 0.00",
    yearlyTotalUsdMinor: 0,
    yearlyTotalFormatted: "US$ 0.00",
    trialDays: 0,
    maxProducts: 25,
    maxTeamMembers: 1,
    maxStoresOwned: 2,
    customDomainAllowed: false,
    isPubliclyListed: true,
    activeSubscribersCount: 6,
    updatedAt: "2026-12-14T10:00:00.000Z",
  },
  {
    tier: "PROFESSIONAL",
    code: "03",
    name: "Professional",
    tagline: "Escala regional completa",
    monthlyUsdMinor: 4900,
    monthlyUsdFormatted: "US$ 49.00",
    yearlyMonthlyEquivalentUsdMinor: 3900,
    yearlyMonthlyEquivalentFormatted: "US$ 39.00",
    yearlyTotalUsdMinor: 46800,
    yearlyTotalFormatted: "US$ 468.00",
    trialDays: 14,
    maxProducts: 2500,
    maxTeamMembers: 10,
    maxStoresOwned: 10,
    customDomainAllowed: true,
    isPubliclyListed: true,
    activeSubscribersCount: 2,
    updatedAt: "2026-12-14T10:00:00.000Z",
  },
];

const MOCK_TICKETS: ReadonlyArray<SuperadminSupportTicketItem> = [
  {
    id: "tkt-001",
    ticketNumber: "TKT-2026-AA11BB",
    storeId: "st-01",
    storeSlug: "atelier-norte",
    storeName: "Atelier Norte",
    storePlanTier: "PROFESSIONAL",
    authorFullName: "Valeria Mendoza",
    authorEmail: "valeria@norte.co",
    category: "BILLING",
    priority: "URGENT",
    status: "OPEN",
    subject: "Consulta sobre factura anual Professional",
    createdAt: "2026-12-14T10:00:00.000Z",
    updatedAt: "2026-12-14T10:00:00.000Z",
    messages: [
      {
        id: "m-01",
        authorRole: "MERCHANT",
        body: "Necesitamos incluir razón social en recibo SaaS.",
        createdAt: "2026-12-14T10:00:00.000Z",
      },
    ],
  },
];

describe("Epic 009 — Superadmin Control Center Shell, 403 Gate, Plans & Global Support UI", () => {
  beforeEach(() => {
    refreshMock.mockReset();
    vi.restoreAllMocks();
  });

  it("renders SuperadminWorkspaceShell 8 governance links and `#116` MRR/ARR executive dashboard", () => {
    render(
      <SuperadminWorkspaceShell
        user={{ fullName: "Simón Guédez", email: "saimon@obsidian.commerce" }}
      >
        <SuperadminDashboardView data={MOCK_DASHBOARD} />
      </SuperadminWorkspaceShell>,
    );

    expect(
      screen.getByRole("link", { name: /^Dashboard global$/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /^Planes comerciales$/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /^Tickets de soporte$/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("US$ 198.00")).toBeInTheDocument();
    expect(screen.getByText("SUPERADMIN_STORE_SUSPENDED")).toBeInTheDocument();
  });

  it("enforces 403 SuperadminRestrictedGate copy for unauthorized regular merchants (`RNF-01`)", () => {
    render(
      <SuperadminRestrictedGate
        canClaimInitialLocal={false}
        userEmail="merchant@tienda.co"
      />,
    );

    expect(
      screen.getByText(/403 · Acceso restringido a Superadministrador/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/merchant@tienda\.co/i)).toBeInTheDocument();
  });

  it("edits `#121` commercial plan pricing and replies to `#130` merchant support tickets (`RF-02`, `RF-03`)", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ plans: MOCK_PLANS }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ tickets: MOCK_TICKETS }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    const { unmount } = render(
      <SuperadminPlansView initialPlans={MOCK_PLANS} />,
    );

    // Select Professional plan and update monthly cents
    fireEvent.click(screen.getByRole("button", { name: /Professional/i }));
    const monthlyInput = screen.getByLabelText(
      /Precio mensual \(centavos USD\)/i,
    );
    fireEvent.change(monthlyInput, { target: { value: "5500" } });
    fireEvent.click(
      screen.getByRole("button", { name: /Guardar condiciones/i }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/admin/plans/PROFESSIONAL");
    unmount();

    // Render #130 Support Inbox and send reply
    render(<SuperadminSupportView initialTickets={MOCK_TICKETS} />);
    const replyArea = screen.getByLabelText(
      /Respuesta oficial al comerciante/i,
    );
    fireEvent.change(replyArea, {
      target: { value: "Razón social habilitada en tu recibo imprimible." },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Responder y notificar comercio/i }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    expect(fetchMock.mock.calls[1]![0]).toBe("/api/admin/support/tkt-001");
  });
});
