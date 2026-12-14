import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { AuthService } from "@/modules/identity/auth.service";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import { storeMemberships, stores } from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";

describe("Epic 008 — SaaS Commercial Plans, 14-Day Trial, Non-Destructive Downgrade, PCI Vault & Webhooks (PGlite SQL)", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let ownerAId: string;
  let staffAId: string;
  let ownerBId: string;
  let storeAId: string;

  const storeASlug = "atelier-cumbre-008";
  const storeBSlug = "atelier-costa-008";

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);

    const regOwnerA = await auth.register({
      email: "owner-a-008@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular Cumbre",
    });
    ownerAId = regOwnerA.user.id;

    const onboardedA = await onboarding.completeOnboarding(ownerAId, {
      companyName: "Atelier Cumbre SAS",
      storeName: "Atelier Cumbre",
      desiredSlug: storeASlug,
      countryCode: "CO",
      defaultCurrencyCode: "USD",
      timezone: "America/Bogota",
      businessType: "Marca propia / D2C",
      commercialCategory: "Diseño, Moda y Objetos",
      productFocus: "PHYSICAL",
      themeTemplateId: "obsidian-monolith",
      paymentMethods: ["stripe"],
      shippingMethods: ["national-flat"],
    });
    storeAId = onboardedA.store.id;

    // Register a non-OWNER staff member on Store A to test RBAC
    const regStaffA = await auth.register({
      email: "staff-a-008@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Editor Catálogo",
    });
    staffAId = regStaffA.user.id;

    await db.insert(storeMemberships).values({
      storeId: storeAId,
      userId: staffAId,
      role: "STAFF",
    });

    // Register isolated Store B to test multi-tenant boundary
    const regOwnerB = await auth.register({
      email: "owner-b-008@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular Costa",
    });
    ownerBId = regOwnerB.user.id;

    await onboarding.completeOnboarding(ownerBId, {
      companyName: "Atelier Costa SpA",
      storeName: "Atelier Costa",
      desiredSlug: storeBSlug,
      countryCode: "CL",
      defaultCurrencyCode: "CLP",
      timezone: "America/Santiago",
      businessType: "Marca propia / D2C",
      commercialCategory: "Diseño, Moda y Objetos",
      productFocus: "PHYSICAL",
      themeTemplateId: "obsidian-monolith",
      paymentMethods: ["mercadopago"],
      shippingMethods: ["national-flat"],
    });
  });

  afterAll(async () => {
    await pg.close();
  });

  it("provisions default FREE subscription workspace and blocks non-OWNER mutations (`RNF-03`)", async () => {
    const billing = new BillingSaasService(db);

    const initial = await billing.getSubscriptionWorkspace({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
    });

    expect(initial.subscription.planTier).toBe("FREE");
    expect(initial.subscription.status).toBe("ACTIVE");
    expect(initial.subscription.trialUsed).toBe(false);
    expect(initial.usage.maxProducts).toBe(25);

    // Staff member can view in read-only mode
    const staffView = await billing.getSubscriptionWorkspace({
      actorUserId: staffAId,
      storeSlug: storeASlug,
    });
    expect(staffView.role).toBe("STAFF");

    // Staff member CANNOT change commercial plans
    await expect(
      billing.changeStorePlan({
        actorUserId: staffAId,
        storeSlug: storeASlug,
        idempotencyKey: "staff-illegal-upgrade-01",
        targetTier: "PROFESSIONAL",
        billingInterval: "MONTHLY",
        billingProvider: "STRIPE_BILLING",
      }),
    ).rejects.toMatchObject({ code: "OWNER_ROLE_REQUIRED" });

    // Owner B CANNOT view Store A billing workspace (multi-tenant isolation)
    await expect(
      billing.getSubscriptionWorkspace({
        actorUserId: ownerBId,
        storeSlug: storeASlug,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN_STORE_ACCESS" });
  });

  it("activates 14-day free trial without card (`A5`) and enforces `idempotencyKey` (`CB-01`)", async () => {
    const billing = new BillingSaasService(db);

    const trialing = await billing.changeStorePlan({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      idempotencyKey: "idem-trial-starter-001",
      targetTier: "STARTER",
      billingInterval: "MONTHLY",
      billingProvider: "STRIPE_BILLING",
      startTrial: true,
    });

    expect(trialing.subscription.planTier).toBe("STARTER");
    expect(trialing.subscription.status).toBe("TRIALING");
    expect(trialing.subscription.trialUsed).toBe(true);
    expect(trialing.subscription.trialEndsAt).not.toBeNull();
    // No card auto-created during cardless 14-day free trial
    expect(trialing.paymentMethods.length).toBe(0);
    // Zero-dollar activation receipt generated
    expect(trialing.invoices.length).toBe(1);
    expect(trialing.invoices[0]!.amountMinor).toBe(0);

    // Duplicate double-click with identical idempotencyKey must NOT create a second invoice
    const duplicate = await billing.changeStorePlan({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      idempotencyKey: "idem-trial-starter-001",
      targetTier: "STARTER",
      billingInterval: "MONTHLY",
      billingProvider: "STRIPE_BILLING",
      startTrial: true,
    });
    expect(duplicate.invoices.length).toBe(1);
  });

  it("preserves 100% of existing products on downgrade while locking new creations above cap (`RF-01` / `CB-03`)", async () => {
    const billing = new BillingSaasService(db);
    const catalog = new CatalogService(db);

    // Store A is currently on STARTER (maxProducts = 250). Create 26 products (> FREE cap of 25).
    for (let i = 1; i <= 26; i += 1) {
      await catalog.createProduct({
        actorUserId: ownerAId,
        storeSlug: storeASlug,
        title: `Pieza Estudio ${String(i).padStart(2, "0")}`,
        slug: `pieza-estudio-008-${String(i).padStart(2, "0")}`,
        description: "Pieza de diseño.",
        productKind: "PHYSICAL",
        status: "ACTIVE",
        trackInventory: true,
        allowBackorder: false,
        optionDefinitions: [],
        images: [],
        variants: [
          {
            sku: `SKU-008-${String(i).padStart(3, "0")}`,
            title: "Edición Base",
            optionValues: {},
            priceMinor: 8500,
            compareAtPriceMinor: null,
            stockOnHand: 4,
            lowStockThreshold: 2,
            isDefault: true,
          },
        ],
      });
    }

    // Downgrade from STARTER to FREE (maxProducts = 25)
    const downgraded = await billing.changeStorePlan({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      idempotencyKey: "idem-downgrade-free-002",
      targetTier: "FREE",
      billingInterval: "MONTHLY",
      billingProvider: "STRIPE_BILLING",
    });

    expect(downgraded.subscription.planTier).toBe("FREE");
    expect(downgraded.usage.activeOrDraftProducts).toBe(26);
    expect(downgraded.usage.exceedsProductCap).toBe(true);
    expect(downgraded.usage.excessProductsCount).toBe(1);

    // Attempting to create a 27th product on FREE is cleanly blocked by entitlements engine
    await expect(
      catalog.createProduct({
        actorUserId: ownerAId,
        storeSlug: storeASlug,
        title: "Pieza Bloqueada 27",
        slug: "pieza-bloqueada-27",
        description: "Pieza excedente.",
        productKind: "PHYSICAL",
        status: "ACTIVE",
        trackInventory: true,
        allowBackorder: false,
        optionDefinitions: [],
        images: [],
        variants: [
          {
            sku: "SKU-008-BLOCKED",
            title: "Edición Base",
            optionValues: {},
            priceMinor: 5000,
            compareAtPriceMinor: null,
            stockOnHand: 2,
            lowStockThreshold: 1,
            isDefault: true,
          },
        ],
      }),
    ).rejects.toMatchObject({ code: "PLAN_PRODUCT_LIMIT_REACHED" });

    // Upgrade to PROFESSIONAL Annual (-20%, US$ 468.00/año) unlocks immediate capacity
    const proAnnual = await billing.changeStorePlan({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      idempotencyKey: "idem-upgrade-pro-annual-003",
      targetTier: "PROFESSIONAL",
      billingInterval: "YEARLY",
      billingProvider: "MERCADO_PAGO_SUBSCRIPTIONS",
    });

    expect(proAnnual.subscription.planTier).toBe("PROFESSIONAL");
    expect(proAnnual.subscription.billingInterval).toBe("YEARLY");
    expect(proAnnual.subscription.priceUsdMinor).toBe(46800);
    expect(proAnnual.usage.exceedsProductCap).toBe(false);

    const [storeRecord] = await db
      .select()
      .from(stores)
      .where(eq(stores.id, storeAId));
    expect(storeRecord?.planTier).toBe("PROFESSIONAL");
  });

  it("manages PCI-safe tokenized payment vault, end-of-cycle cancellation (`CB-02`), and `PAST_DUE` webhook recovery (`RF-02`)", async () => {
    const billing = new BillingSaasService(db);

    // Add a second tokenized payment method and set as default
    const withNewCard = await billing.addPaymentMethod({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      provider: "STRIPE_BILLING",
      holderName: "Atelier Cumbre Holding",
      brand: "Mastercard",
      last4: "5544",
      expMonth: 8,
      expYear: 2030,
      setAsDefault: true,
    });

    expect(withNewCard.paymentMethods.length).toBe(2);
    const defaultCard = withNewCard.paymentMethods.find((m) => m.isDefault);
    expect(defaultCard?.last4).toBe("5544");

    // Schedule cancellation at period end (`CB-02`) without losing paid days
    const scheduledCancel = await billing.setCancelAtPeriodEnd({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      cancelAtPeriodEnd: true,
    });
    expect(scheduledCancel.subscription.cancelAtPeriodEnd).toBe(true);
    expect(scheduledCancel.subscription.planTier).toBe("PROFESSIONAL");

    // Reactivate automatic renewal
    const reactivated = await billing.setCancelAtPeriodEnd({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      cancelAtPeriodEnd: false,
    });
    expect(reactivated.subscription.cancelAtPeriodEnd).toBe(false);

    // Simulate failed recurring billing webhook -> transitions to PAST_DUE with 7-day grace window
    const failedHook = await billing.processRecurringWebhook({
      provider: "STRIPE_BILLING",
      providerEventId: "evt_stripe_fail_008_01",
      storeSlug: storeASlug,
      eventType: "INVOICE_PAYMENT_FAILED",
    });
    expect(failedHook.duplicate).toBe(false);
    expect(failedHook.status).toBe("PAST_DUE");

    // Replaying identical providerEventId is strictly idempotent (`RNF-01`)
    const replayHook = await billing.processRecurringWebhook({
      provider: "STRIPE_BILLING",
      providerEventId: "evt_stripe_fail_008_01",
      storeSlug: storeASlug,
      eventType: "INVOICE_PAYMENT_FAILED",
    });
    expect(replayHook.duplicate).toBe(true);

    const pastDueWorkspace = await billing.getSubscriptionWorkspace({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
    });
    expect(pastDueWorkspace.subscription.status).toBe("PAST_DUE");
    expect(pastDueWorkspace.subscription.gracePeriodEndsAt).not.toBeNull();

    const overdueInvoice = pastDueWorkspace.invoices.find(
      (i) => i.status === "PAST_DUE",
    );
    expect(overdueInvoice).toBeDefined();

    // Merchant regularizes overdue invoice -> subscription returns to ACTIVE
    const recovered = await billing.retryPastDueInvoice({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      invoiceId: overdueInvoice!.id,
    });
    expect(recovered.subscription.status).toBe("ACTIVE");
    expect(recovered.subscription.gracePeriodEndsAt).toBeNull();
  });
});
