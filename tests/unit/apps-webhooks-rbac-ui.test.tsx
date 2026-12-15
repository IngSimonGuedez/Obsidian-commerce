// @vitest-environment jsdom
import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CommercialIntegrationsView } from "@/modules/commercial/ui/commercial-integrations-view";
import { AuthTwoFactorView } from "@/modules/identity/ui/auth-security-collaboration-views";
import {
  SuperadminAppsView,
  SuperadminSecurityView,
  SuperadminSystemStatusView,
} from "@/modules/superadmin/ui/superadmin-platform-ops-views";
import { DEFAULT_MARKETPLACE_APPS } from "@/modules/tenants/apps-webhooks.service";
import { DEFAULT_ROLE_MATRIX } from "@/modules/tenants/team-rbac.service";
import {
  StoreAppsMarketplaceView,
  StoreTeamMembersView,
  StoreWebhooksApiView,
} from "@/modules/tenants/ui/merchant-apps-team-suite";

vi.mock("next/navigation", () => ({
  usePathname: () => "/stores/atelier-013/apps",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("Epic 013 — Apps, Webhooks, RBAC, 2FA & Superadmin Security UI", () => {
  it("renders #008 Integrations, #023 Two-Factor, #079 Marketplace, #081 Webhooks, #082 Team, #126 Apps, #136 Security & #138 System Status", () => {
    render(
      <CommercialIntegrationsView
        viewer={{ isAuthenticated: false, userFullName: null, primaryStoreSlug: null }}
        apps={DEFAULT_MARKETPLACE_APPS}
      />,
    );
    expect(screen.getByText(/Meta Pixel & Conversions API/i)).toBeTruthy();

    render(
      <AuthTwoFactorView
        userEmail="owner@obsidian.test"
        initialStatus={{
          isEnabled: false,
          hasPendingSetup: false,
          backupCodesRemaining: 0,
          enabledAt: null,
          lastVerifiedAt: null,
        }}
      />,
    );
    expect(screen.getByText(/Verificación en dos pasos \(2FA\)/i)).toBeTruthy();

    const appsWs = {
      store: { id: "s1", slug: "atelier-013", name: "Atelier 013" },
      catalogApps: DEFAULT_MARKETPLACE_APPS,
      installedApps: [],
      apiKeys: [],
      webhooks: [],
      deliveries: [],
    };
    render(<StoreAppsMarketplaceView initialData={appsWs} />);
    expect(screen.getByText(/Marketplace de aplicaciones/i)).toBeTruthy();

    render(<StoreWebhooksApiView initialData={appsWs} />);
    expect(screen.getByText(/API Keys y Webhooks/i)).toBeTruthy();

    render(
      <StoreTeamMembersView
        initialData={{
          store: { id: "s1", slug: "atelier-013", name: "Atelier 013" },
          actorRole: "OWNER",
          members: [
            {
              userId: "u1",
              fullName: "Titular",
              email: "owner@obsidian.test",
              role: "OWNER",
              joinedAt: new Date().toISOString(),
            },
          ],
          invitations: [],
          roleMatrix: DEFAULT_ROLE_MATRIX,
          activityLogs: [],
        }}
      />,
    );
    expect(screen.getByText(/Miembros del equipo/i)).toBeTruthy();

    const opsWs = {
      apps: DEFAULT_MARKETPLACE_APPS,
      staff: [],
      internalRoles: [],
      announcements: [],
      auditLogs: [],
      securityBlocks: [],
      systemServices: [
        {
          service: "PostgreSQL Multi-Tenant Core",
          status: "OPERATIONAL" as const,
          latencyMs: 3,
          detail: "2 tiendas activas",
        },
      ],
      metrics: {
        totalStores: 2,
        activeWebhooks: 1,
        activeBlocks: 0,
        databaseLatencyMs: 3,
      },
    };
    render(<SuperadminAppsView initialData={opsWs} />);
    expect(screen.getByText(/Aplicaciones globales del marketplace/i)).toBeTruthy();

    render(<SuperadminSecurityView initialData={opsWs} />);
    expect(screen.getByText(/Defensa Perimetral/i)).toBeTruthy();

    render(<SuperadminSystemStatusView initialData={opsWs} />);
    expect(screen.getByText(/PostgreSQL Multi-Tenant Core/i)).toBeTruthy();
  });
});
