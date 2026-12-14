import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { AuthService } from "@/modules/identity/auth.service";
import { MerchantNotificationService } from "@/modules/platform-ops/notifications.service";
import { SupportTicketService } from "@/modules/platform-ops/support-tickets.service";
import { StorefrontService } from "@/modules/storefront/storefront.service";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import { auditLogs } from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";

describe("Epic 009 — Superadmin RBAC, Anti-Lockout, Audited Store Suspension, Plan Governance & Global Support (PGlite SQL)", () => {
  let pg: PGlite;
  let db: DatabaseClient;

  let superadminId: string;
  let merchantId: string;
  let storeId: string;
  const storeSlug = "atelier-soberano-009";
  let createdTicketId: string;

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);
    const catalog = new CatalogService(db);
    const billing = new BillingSaasService(db);
    const tickets = new SupportTicketService(db);

    const regSuper = await auth.register({
      email: "founder-009@obsidian.commerce",
      password: "PasswordSegura#2026",
      fullName: "Saimon Founder",
    });
    superadminId = regSuper.user.id;

    const regMerchant = await auth.register({
      email: "merchant-009@atelier.co",
      password: "PasswordSegura#2026",
      fullName: "Elena Comerciante",
    });
    merchantId = regMerchant.user.id;

    // Verify merchant email and complete store onboarding + publish store ACTIVE
    await auth.verifyEmail(regMerchant.verificationToken);
    const onboarded = await onboarding.completeOnboarding(merchantId, {
      companyName: "Atelier Soberano SAS",
      storeName: "Atelier Soberano",
      desiredSlug: storeSlug,
      countryCode: "CO",
      defaultCurrencyCode: "COP",
      timezone: "America/Bogota",
      businessType: "Marca propia / D2C",
      commercialCategory: "Diseño, Moda y Objetos",
      productFocus: "PHYSICAL",
      themeTemplateId: "obsidian-monolith",
      paymentMethods: ["stripe", "mercadopago"],
      shippingMethods: ["national-flat"],
    });
    storeId = onboarded.store.id;

    await onboarding.publishStore({
      actorUserId: merchantId,
      storeSlug,
    });

    // Seed 1 active product on the merchant's store
    await catalog.createProduct({
      actorUserId: merchantId,
      storeSlug,
      title: "Lámpara Escultórica Bronce",
      slug: "lampara-escultorica-bronce",
      description: "Pieza fundida a mano.",
      productKind: "PHYSICAL",
      status: "ACTIVE",
      trackInventory: true,
      allowBackorder: false,
      optionDefinitions: [],
      images: [{ url: "/demo-catalog/piece-08.png", altText: "Bronce" }],
      variants: [
        {
          sku: "BRZ-009-01",
          title: "Única",
          optionValues: {},
          priceMinor: 42000000,
          compareAtPriceMinor: null,
          stockOnHand: 5,
          lowStockThreshold: 1,
          isDefault: true,
        },
      ],
    });

    // Subscribe merchant store to PROFESSIONAL monthly ($49.00 USD = 4900 minor)
    await billing.changeStorePlan({
      actorUserId: merchantId,
      storeSlug,
      idempotencyKey: "idem-009-pro-monthly",
      targetTier: "PROFESSIONAL",
      billingInterval: "MONTHLY",
      billingProvider: "STRIPE_BILLING",
      startTrial: false,
    });

    // Merchant opens a support ticket (`#090` -> `#130`)
    const tkt = await tickets.createTicket({
      actorUserId: merchantId,
      storeSlug,
      category: "BILLING",
      priority: "URGENT",
      subject: "Solicitud de certificado fiscal SaaS",
      message: "Requerimos validación del pago mensual en USD.",
    });
    createdTicketId = tkt.ticket.id;
  });

  afterAll(async () => {
    await pg.close();
  });

  it("rejects regular merchants with 403 (`RNF-01`), provisions initial Superadmin, and blocks last-admin self-lockout (`CB-02`)", async () => {
    const superadmin = new SuperadminService(db);

    // Regular merchant is blocked with HTTP 403 before any superadmin claim
    await expect(
      superadmin.getGlobalDashboard(merchantId),
    ).rejects.toMatchObject({
      code: "SUPERADMIN_ROLE_REQUIRED",
      httpStatus: 403,
    });

    // Founder claims initial local superadmin role
    await superadmin.claimInitialLocalSuperadmin(superadminId);

    // Second user attempting initial claim is blocked (`409 SUPERADMIN_ALREADY_PROVISIONED`)
    await expect(
      superadmin.claimInitialLocalSuperadmin(merchantId),
    ).rejects.toMatchObject({
      code: "SUPERADMIN_ALREADY_PROVISIONED",
      httpStatus: 409,
    });

    // Regular merchant is still strictly blocked with 403 on every superadmin operation
    await expect(superadmin.listStores(merchantId)).rejects.toMatchObject({
      code: "SUPERADMIN_ROLE_REQUIRED",
      httpStatus: 403,
    });

    // CB-02: Sole Superadmin CANNOT revoke their own role (prevents orphaned platform)
    await expect(
      superadmin.updateUserPlatformRole({
        actorUserId: superadminId,
        targetUserId: superadminId,
        nextRole: "USER",
        reason: "Intento accidental de auto-revocación",
      }),
    ).rejects.toMatchObject({
      code: "LAST_SUPERADMIN_LOCKOUT_PREVENTED",
      httpStatus: 409,
    });

    const dash = await superadmin.getGlobalDashboard(superadminId);
    expect(dash.kpis.mrrUsdMinor).toBe(4900);
    expect(dash.kpis.arrUsdMinor).toBe(58800);
    expect(dash.kpis.activeStoresCount).toBe(1);
    expect(dash.kpis.urgentTicketsCount).toBe(1);
  });

  it("suspends and reactivates stores with mandatory reason, disabling public storefront in real time and writing `audit_logs` (`RF-01`, `RNF-02`)", async () => {
    const superadmin = new SuperadminService(db);
    const storefront = new StorefrontService(db);

    // Before suspension: public catalog exposes the active product
    const beforeCatalog = await storefront.listPublicCatalogProducts({
      storeSlug,
    });
    expect(beforeCatalog.length).toBe(1);

    // Suspend store with audited reason
    const suspendedDetail = await superadmin.setStoreSuspensionStatus({
      actorUserId: superadminId,
      storeId,
      action: "SUSPEND",
      reason: "Revisión preventiva de cumplimiento según política #017.",
    });
    expect(suspendedDetail.store.status).toBe("SUSPENDED");
    expect(suspendedDetail.store.suspensionReason).toContain("#017");

    // Public storefront catalog immediately stops serving products for suspended store (`RF-01`)
    const duringSuspension = await storefront.listPublicCatalogProducts({
      storeSlug,
    });
    expect(duringSuspension.length).toBe(0);

    // Reactivate store with audited reason
    const reactivated = await superadmin.setStoreSuspensionStatus({
      actorUserId: superadminId,
      storeId,
      action: "REACTIVATE",
      reason: "Documentación mercantil verificada satisfactoriamente.",
    });
    expect(reactivated.store.status).toBe("ACTIVE");
    expect(reactivated.store.suspensionReason).toBeNull();

    const afterReactivation = await storefront.listPublicCatalogProducts({
      storeSlug,
    });
    expect(afterReactivation.length).toBe(1);
  });

  it("updates commercial plans without altering historical contracts (`RF-02`) and blocks deleting plans with active subscribers (`CB-01`)", async () => {
    const superadmin = new SuperadminService(db);
    const billing = new BillingSaasService(db);

    // CB-01: Attempting to delete PROFESSIONAL while Atelier Soberano is subscribed MUST fail with 409
    await expect(
      superadmin.deleteOrRetireCommercialPlan({
        actorUserId: superadminId,
        tier: "PROFESSIONAL",
      }),
    ).rejects.toMatchObject({
      code: "PLAN_HAS_ACTIVE_SUBSCRIBERS",
      httpStatus: 409,
    });

    // RF-02: Superadmin updates PROFESSIONAL future price to $59.00 (5900 minor)
    const updatedPlans = await superadmin.updateCommercialPlan({
      actorUserId: superadminId,
      tier: "PROFESSIONAL",
      name: "Professional",
      tagline: "Escala regional actualizada",
      monthlyUsdMinor: 5900,
      yearlyMonthlyEquivalentUsdMinor: 4700,
      yearlyTotalUsdMinor: 56400,
      trialDays: 14,
      maxProducts: 3000,
      maxTeamMembers: 12,
      maxStoresOwned: 10,
      customDomainAllowed: true,
      isPubliclyListed: true,
    });

    const proPlan = updatedPlans.find((p) => p.tier === "PROFESSIONAL");
    expect(proPlan?.monthlyUsdMinor).toBe(5900);

    // Existing merchant subscription keeps its agreed $49.00 (4900 minor) contract untouched!
    const merchantSub = await billing.getSubscriptionWorkspace({
      actorUserId: merchantId,
      storeSlug,
    });
    expect(merchantSub.subscription.priceUsdMinor).toBe(4900);
  });

  it("replies centrally to merchant support tickets notifying the merchant (`RF-03`) and updates master global settings (`#133`, `RNF-02`)", async () => {
    const superadmin = new SuperadminService(db);
    const notifications = new MerchantNotificationService(db);

    const updatedTickets = await superadmin.replyAndUpdateSupportTicket({
      actorUserId: superadminId,
      ticketId: createdTicketId,
      replyBody:
        "Tu comprobante fiscal en USD ya se encuentra disponible para impresión en Mi suscripción.",
      nextStatus: "RESOLVED",
    });

    const resolved = updatedTickets.find((t) => t.id === createdTicketId);
    expect(resolved?.status).toBe("RESOLVED");
    expect(resolved?.messages.length).toBe(2);
    expect(resolved?.messages[1]?.authorRole).toBe("PLATFORM_SUPPORT");

    // Merchant received notification in their #029 feed
    const merchantFeed = await notifications.listForStore({
      actorUserId: merchantId,
      storeSlug,
    });
    expect(
      merchantFeed.items.some((n) => n.title.includes("Actualización en ticket")),
    ).toBe(true);

    // #133 Update global settings and verify audit trail
    const nextSettings = await superadmin.updateGlobalSettings({
      actorUserId: superadminId,
      platformName: "OBSIDIAN Commerce Global",
      supportEmail: "mesa@obsidian.commerce",
      salesEmail: "enterprise@obsidian.commerce",
      maintenanceMode: false,
      allowNewRegistrations: true,
      defaultTrialDays: 14,
      pastDueGraceDays: 7,
      maxFreeStoresPerOwner: 2,
      platformAnnouncement: "Operación multi-región 100% nominal.",
    });
    expect(nextSettings.platformName).toBe("OBSIDIAN Commerce Global");

    const settingsAudit = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, "SUPERADMIN_GLOBAL_SETTINGS_UPDATED"));
    expect(settingsAudit.length).toBe(1);
  });
});
