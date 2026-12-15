import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
import { BuyerPasswordRecoveryService } from "@/modules/customers/buyer-password-recovery.service";
import { CustomersService } from "@/modules/customers/customers.service";
import { AuthService } from "@/modules/identity/auth.service";
import { GlobalThemesAndProvidersService } from "@/modules/superadmin/global-themes-providers.service";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { StoreInternationalizationService } from "@/modules/tenants/internationalization.service";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import { auditLogs } from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";

describe("Epic 012 — Custom Domains SSL (`CB-01`/`CB-02`), Multi-Currency/Locales/Zones, SEO Loop Prevention (`CB-03`), Buyer Recovery (`#105`) & Global Themes/Providers (`#127`/`#134`)", () => {
  let pg: PGlite;
  let db: DatabaseClient;

  let superadminAndOwnerAId: string;
  let ownerBId: string;
  const storeASlug = "bruma-global-a";
  const storeBSlug = "cordillera-global-b";

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);
    const superadmin = new SuperadminService(db);

    const regA = await auth.register({
      email: "owner-012-a@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular Global A",
    });
    superadminAndOwnerAId = regA.user.id;
    await auth.verifyEmail(regA.verificationToken);
    await superadmin.claimInitialLocalSuperadmin(superadminAndOwnerAId);

    await onboarding.completeOnboarding(superadminAndOwnerAId, {
      companyName: "Atelier Global A SAS",
      storeName: "Atelier Global A",
      desiredSlug: storeASlug,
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
    await onboarding.publishStore({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
    });

    const regB = await auth.register({
      email: "owner-012-b@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular Global B",
    });
    ownerBId = regB.user.id;
    await auth.verifyEmail(regB.verificationToken);

    await onboarding.completeOnboarding(ownerBId, {
      companyName: "Atelier Global B SpA",
      storeName: "Atelier Global B",
      desiredSlug: storeBSlug,
      countryCode: "CL",
      defaultCurrencyCode: "CLP",
      timezone: "America/Santiago",
      businessType: "Marca propia / D2C",
      commercialCategory: "Diseño, Moda y Objetos",
      productFocus: "PHYSICAL",
      themeTemplateId: "atelier-split",
      paymentMethods: ["mercadopago"],
      shippingMethods: ["national-flat"],
    });
    await onboarding.publishStore({
      actorUserId: ownerBId,
      storeSlug: storeBSlug,
    });
  });

  afterAll(async () => {
    await pg.close();
  });

  it("blocks custom domains on FREE plan (`CB-01`), activates SSL on STARTER, and prevents cross-tenant domain hijacking (`CB-02`)", async () => {
    const i18n = new StoreInternationalizationService(db);
    const billing = new BillingSaasService(db);

    // `CB-01`: FREE plan store cannot claim a custom domain
    await expect(
      i18n.addCustomDomain({
        actorUserId: superadminAndOwnerAId,
        storeSlug: storeASlug,
        hostname: "tienda.atelierglobal.co",
      }),
    ).rejects.toMatchObject({
      code: "CUSTOM_DOMAIN_PLAN_REQUIRED",
      httpStatus: 403,
    });

    // Upgrade Store A & Store B to STARTER
    await billing.changeStorePlan({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      targetTier: "STARTER",
      billingInterval: "MONTHLY",
      billingProvider: "STRIPE_BILLING",
      startTrial: true,
      idempotencyKey: "idem-012-starter-a",
    });
    await billing.changeStorePlan({
      actorUserId: ownerBId,
      storeSlug: storeBSlug,
      targetTier: "STARTER",
      billingInterval: "MONTHLY",
      billingProvider: "STRIPE_BILLING",
      startTrial: true,
      idempotencyKey: "idem-012-starter-b",
    });

    const added = await i18n.addCustomDomain({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      hostname: "https://Tienda.AtelierGlobal.co/",
    });
    expect(added.domains).toHaveLength(1);
    expect(added.domains[0]?.hostname).toBe("tienda.atelierglobal.co");
    expect(added.domains[0]?.sslStatus).toBe("PENDING_DNS");

    const verified = await i18n.verifyCustomDomainSsl({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      domainId: added.domains[0]!.id,
    });
    expect(verified.domains[0]?.sslStatus).toBe("ACTIVE_SSL");
    expect(verified.domains[0]?.isPrimary).toBe(true);

    // `CB-02`: Store B cannot hijack Store A's claimed hostname
    await expect(
      i18n.addCustomDomain({
        actorUserId: ownerBId,
        storeSlug: storeBSlug,
        hostname: "tienda.atelierglobal.co",
      }),
    ).rejects.toMatchObject({
      code: "DOMAIN_ALREADY_CLAIMED",
      httpStatus: 409,
    });
  });

  it("isolates multi-currency, locales, shipping zones, brands, media banners (`RNF-01`) and blocks circular 301 SEO redirects (`CB-03`)", async () => {
    const i18n = new StoreInternationalizationService(db);

    await i18n.upsertCurrencyConfig({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      currencyCode: "CLP",
      rateMicros: 980_000_000,
    });
    await i18n.upsertLanguageConfig({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      localeCode: "pt-BR",
      translationsJson: { "nav.catalog": "Catálogo Oficial" },
    });
    await i18n.createShippingZone({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      name: "Cono Sur Express",
      countryCodes: ["CL", "PE", "AR"],
      baseRateMinor: 1800,
    });
    await i18n.createCatalogBrand({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      name: "Taller Volcánico",
      originCountry: "CO",
    });
    await i18n.createMediaBanner({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      title: "Edición Solsticio",
      imageUrl: "/demo-catalog/piece-07.png",
    });

    const afterRedirect = await i18n.createSeoRedirect({
      actorUserId: superadminAndOwnerAId,
      storeSlug: storeASlug,
      sourcePath: "/coleccion-2025",
      targetPath: "/catalog",
      httpCode: 301,
    });
    expect(afterRedirect.seoRedirects).toHaveLength(1);

    // `CB-03`: Circular redirect `/catalog -> /coleccion-2025` MUST be blocked
    await expect(
      i18n.createSeoRedirect({
        actorUserId: superadminAndOwnerAId,
        storeSlug: storeASlug,
        sourcePath: "/catalog",
        targetPath: "/coleccion-2025",
      }),
    ).rejects.toMatchObject({
      code: "SEO_REDIRECT_LOOP_DETECTED",
      httpStatus: 400,
    });

    // `RNF-01`: Store B workspace remains completely isolated
    const workspaceB = await i18n.getInternationalizationWorkspace({
      actorUserId: ownerBId,
      storeSlug: storeBSlug,
    });
    expect(workspaceB.domains).toHaveLength(0);
    expect(workspaceB.currencies).toHaveLength(0);
    expect(workspaceB.shippingZones).toHaveLength(0);
    expect(workspaceB.brands).toHaveLength(0);
    expect(workspaceB.mediaBanners).toHaveLength(0);
    expect(workspaceB.seoRedirects).toHaveLength(0);
  });

  it("enforces store-scoped buyer password recovery (`#105` `CB-04`) and syncs Superadmin `#127` themes + `#134` providers", async () => {
    const customers = new CustomersService(db);
    const recovery = new BuyerPasswordRecoveryService(db);
    const globalGov = new GlobalThemesAndProvidersService(db);

    await customers.registerBuyer({
      storeSlug: storeASlug,
      email: "lucia@compradora.co",
      password: "ClaveInicial#2026",
      fullName: "Lucía Compradora",
    });

    // `CB-04`: Requesting reset for Lucía inside Store B must NOT issue any token or reveal Store A's account
    const foreignReq = await recovery.requestBuyerPasswordReset({
      storeSlug: storeBSlug,
      email: "lucia@compradora.co",
    });
    expect(foreignReq.issuedToken).toBeNull();

    // Requesting reset inside Store A issues valid single-use token
    const validReq = await recovery.requestBuyerPasswordReset({
      storeSlug: storeASlug,
      email: "lucia@compradora.co",
    });
    expect(validReq.issuedToken).not.toBeNull();

    await recovery.confirmBuyerPasswordReset({
      storeSlug: storeASlug,
      rawToken: validReq.issuedToken!,
      newPassword: "NuevaClaveSegura#2027",
    });

    // Reusing the same reset token fails
    await expect(
      recovery.confirmBuyerPasswordReset({
        storeSlug: storeASlug,
        rawToken: validReq.issuedToken!,
        newPassword: "OtraClave#2027",
      }),
    ).rejects.toMatchObject({ code: "INVALID_OR_EXPIRED_TOKEN" });

    // Buyer logs into Store A with rotated password
    const loggedIn = await customers.loginBuyer({
      storeSlug: storeASlug,
      email: "lucia@compradora.co",
      password: "NuevaClaveSegura#2027",
    });
    expect(loggedIn.buyer.email).toBe("lucia@compradora.co");

    // `#127` Superadmin hides `retail-catalog` -> excluded from `#004` public gallery
    await globalGov.updateGlobalTheme({
      actorUserId: superadminAndOwnerAId,
      templateId: "retail-catalog",
      minPlanTier: "FREE",
      isActive: false,
    });
    const publicGallery = await globalGov.listActiveThemesForPublicGallery();
    expect(
      publicGallery.some((t) => t.templateId === "retail-catalog"),
    ).toBe(false);

    // `#134` Superadmin updates global provider to LIVE + audited
    const providers = await globalGov.updateGlobalProvider({
      actorUserId: superadminAndOwnerAId,
      providerCode: "STRIPE_GLOBAL",
      mode: "LIVE",
      status: "OPERATIONAL",
    });
    expect(
      providers.find((p) => p.providerCode === "STRIPE_GLOBAL")?.mode,
    ).toBe("LIVE");

    const provAudits = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.action, "SUPERADMIN_GLOBAL_PROVIDER_UPDATED"));
    expect(provAudits.length).toBeGreaterThanOrEqual(1);
  });
});
