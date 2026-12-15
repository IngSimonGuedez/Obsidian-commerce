import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AuthService } from "@/modules/identity/auth.service";
import {
  computeTotpCode,
  TwoFactorService,
} from "@/modules/identity/two-factor.service";
import { PlatformSecurityOpsService } from "@/modules/superadmin/platform-security-ops.service";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { AppsAndWebhooksService } from "@/modules/tenants/apps-webhooks.service";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import { TeamRbacService } from "@/modules/tenants/team-rbac.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";

describe("Epic 013 — 2FA TOTP (RFC 6238), Team Invites & RBAC (`CB-01`/`CB-02`), Apps Marketplace, HMAC Webhooks (`CB-04`) & Superadmin Ops (`CB-05`)", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let ownerId: string;
  let memberId: string;
  const storeSlug = "atelier-013-ops";

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);
    const superadmin = new SuperadminService(db);

    const regOwner = await auth.register({
      email: "owner-013@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular 013",
    });
    ownerId = regOwner.user.id;
    await auth.verifyEmail(regOwner.verificationToken);
    await superadmin.claimInitialLocalSuperadmin(ownerId);

    await onboarding.completeOnboarding(ownerId, {
      companyName: "Atelier 013 SAS",
      storeName: "Atelier 013",
      desiredSlug: storeSlug,
      countryCode: "CO",
      defaultCurrencyCode: "USD",
      timezone: "America/Bogota",
      businessType: "Marca propia / D2C",
      commercialCategory: "Diseño, Moda y Objetos",
      productFocus: "PHYSICAL",
      themeTemplateId: "atelier-split",
      paymentMethods: ["stripe"],
      shippingMethods: ["national-flat"],
    });

    const regMember = await auth.register({
      email: "staff-013@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Colaborador 013",
    });
    memberId = regMember.user.id;
    await auth.verifyEmail(regMember.verificationToken);
  });

  afterAll(async () => {
    await pg.close();
  });

  it("enables 2FA TOTP, verifies RFC 6238 code, consumes one-time backup code, and rejects invalid code (CB-03)", async () => {
    const twoFa = new TwoFactorService(db);
    const setup = await twoFa.beginSetup(ownerId);
    expect(setup.secretBase32.length).toBeGreaterThanOrEqual(16);
    expect(setup.backupCodes).toHaveLength(6);

    const validTotp = computeTotpCode(setup.secretBase32);
    const enabled = await twoFa.confirmEnable(ownerId, validTotp);
    expect(enabled.isEnabled).toBe(true);

    const backupRes = await twoFa.verifyCode(ownerId, setup.backupCodes[0]);
    expect(backupRes.usedBackupCode).toBe(true);

    await expect(twoFa.verifyCode(ownerId, "000000")).rejects.toMatchObject({
      code: "INVALID_TWO_FACTOR_CODE",
      httpStatus: 401,
    });
  });

  it("manages team invitations, enforces last-OWNER protection (CB-01) and invalid/revoked invite rejection (CB-02)", async () => {
    const team = new TeamRbacService(db);

    const { inviteToken, invitation } = await team.inviteMember(ownerId, storeSlug, {
      email: "staff-013@obsidian.test",
      role: "STAFF",
    });

    const accepted = await team.acceptInvitation(memberId, inviteToken);
    expect(accepted.role).toBe("STAFF");

    // Reusing already accepted invitation fails with 410 CB-02
    await expect(team.acceptInvitation(memberId, inviteToken)).rejects.toMatchObject({
      code: "INVITATION_INVALID_OR_EXPIRED",
      httpStatus: 410,
    });

    // Cannot downgrade or remove last OWNER (CB-01)
    await expect(
      team.updateMemberRole(ownerId, storeSlug, ownerId, "ADMIN"),
    ).rejects.toMatchObject({
      code: "LAST_OWNER_PROTECTED",
      httpStatus: 409,
    });

    await team.updateRolePermissions(ownerId, storeSlug, "STAFF", {
      catalog: true,
      orders: true,
      analytics: true,
      settings: false,
    });

    const ws = await team.getWorkspace(ownerId, storeSlug);
    expect(ws.members).toHaveLength(2);
    expect(ws.roleMatrix.STAFF.analytics).toBe(true);
    expect(ws.invitations[0].id).toBe(invitation.id);
  });

  it("installs marketplace apps, issues SHA-256 API keys, validates webhook URLs (CB-04) and signs test deliveries", async () => {
    const appsSvc = new AppsAndWebhooksService(db);
    await appsSvc.installApp(ownerId, storeSlug, "meta-pixel-capi");

    const { rawSecretKey } = await appsSvc.createApiKey(
      ownerId,
      storeSlug,
      "ERP Sync",
      ["read:orders"],
    );
    expect(rawSecretKey.startsWith("obs_live_")).toBe(true);

    await expect(
      appsSvc.createWebhook(ownerId, storeSlug, {
        label: "Bad Hook",
        targetUrl: "ftp://insecure.example.com/hook",
        events: ["order.paid"],
      }),
    ).rejects.toMatchObject({
      code: "INVALID_WEBHOOK_URL",
      httpStatus: 400,
    });

    const { webhook } = await appsSvc.createWebhook(ownerId, storeSlug, {
      label: "Orders Hook",
      targetUrl: "https://hooks.obsidian.test/orders",
      events: ["order.paid"],
    });
    const delivery = await appsSvc.dispatchTestWebhook(
      ownerId,
      storeSlug,
      webhook.id,
      "order.paid",
    );
    expect(delivery.signatureHeader).toContain("v1=");
    expect(delivery.httpStatus).toBe(200);
  });

  it("enforces Superadmin platform ops, app moderation, announcements, IP blocks and self-lockout guard (CB-05)", async () => {
    const ops = new PlatformSecurityOpsService(db);

    await expect(ops.updateStaffRole(ownerId, ownerId, "USER")).rejects.toMatchObject({
      code: "SELF_LOCKOUT_PREVENTED",
      httpStatus: 409,
    });

    await expect(
      ops.createSecurityBlock(ownerId, {
        ipOrCidr: "127.0.0.1",
        reason: "Loopback test",
        severity: "HIGH",
      }),
    ).rejects.toMatchObject({
      code: "SELF_LOCKOUT_PREVENTED",
      httpStatus: 409,
    });

    await ops.createAnnouncement(ownerId, {
      title: "Mantenimiento programado",
      body: "Ventana de actualización sin caída de servicio.",
      severity: "INFO",
    });

    await ops.createSecurityBlock(ownerId, {
      ipOrCidr: "198.51.100.42",
      reason: "Scraping agresivo",
      severity: "HIGH",
    });

    const ws = await ops.getWorkspace(ownerId);
    expect(ws.announcements.length).toBeGreaterThanOrEqual(1);
    expect(ws.securityBlocks.length).toBeGreaterThanOrEqual(1);
    expect(ws.systemServices).toHaveLength(4);
  });
});
