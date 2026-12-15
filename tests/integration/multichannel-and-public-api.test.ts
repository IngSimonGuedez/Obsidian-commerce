import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AuthService } from "@/modules/identity/auth.service";
import {
  buildOpenApi31Spec,
  MultichannelPublicApiService,
} from "@/modules/multichannel/multichannel-public-api.service";
import { AppsAndWebhooksService } from "@/modules/tenants/apps-webhooks.service";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import {
  catalogProducts,
  catalogProductVariants,
  stores,
} from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";

describe("Epic 018 — External Sales Channels Sync, Multi-Storefront & Bearer Public API v1 (OpenAPI 3.1)", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let ownerAId: string;
  let ownerBId: string;
  const storeASlug = "atelier-mch-a";
  const storeBSlug = "atelier-mch-b";

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);

    const regA = await auth.register({
      email: "owner-mch-a@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular Multicanal A",
    });
    ownerAId = regA.user.id;
    await auth.verifyEmail(regA.verificationToken);

    await onboarding.completeOnboarding(ownerAId, {
      companyName: "Atelier Multicanal A SAS",
      storeName: "Atelier Multicanal A",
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
      actorUserId: ownerAId,
      storeSlug: storeASlug,
    });

    const [storeA] = await db
      .select()
      .from(stores)
      .where(eq(stores.slug, storeASlug))
      .limit(1);

    const [pActive] = await db
      .insert(catalogProducts)
      .values({
        storeId: storeA.id,
        title: "Silla Arquitectura",
        slug: "silla-arquitectura",
        status: "ACTIVE",
        productKind: "PHYSICAL",
      })
      .returning();

    await db.insert(catalogProductVariants).values({
      productId: pActive.id,
      storeId: storeA.id,
      title: "Roble / Negro",
      sku: "SIL-ROB-01",
      priceMinor: 25000,
      stockOnHand: 12,
    });

    await db.insert(catalogProducts).values({
      storeId: storeA.id,
      title: "Borrador Oculto",
      slug: "borrador-oculto",
      status: "DRAFT",
      productKind: "PHYSICAL",
    });

    const regB = await auth.register({
      email: "owner-mch-b@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular Multicanal B",
    });
    ownerBId = regB.user.id;
    await auth.verifyEmail(regB.verificationToken);

    await onboarding.completeOnboarding(ownerBId, {
      companyName: "Atelier Multicanal B SpA",
      storeName: "Atelier Multicanal B",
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

    const [storeB] = await db
      .select()
      .from(stores)
      .where(eq(stores.slug, storeBSlug))
      .limit(1);

    await db.insert(catalogProducts).values({
      storeId: storeB.id,
      title: "Producto Secreto B",
      slug: "producto-secreto-b",
      status: "ACTIVE",
      productKind: "PHYSICAL",
    });
  });

  afterAll(async () => {
    await pg.close();
  });

  it("connects and syncs external channels (CB-01), creates multi-storefronts (CB-02) and validates OpenAPI 3.1.0", async () => {
    const mch = new MultichannelPublicApiService(db);

    await mch.connectChannel(ownerAId, storeASlug, {
      channelCode: "INSTAGRAM_SHOP",
      accountHandle: "@atelier_obsidian",
      status: "CONNECTED",
      syncIntervalMinutes: 30,
    });

    const syncRes = await mch.triggerChannelSync(
      ownerAId,
      storeASlug,
      "INSTAGRAM_SHOP",
    );
    expect(syncRes.syncedProductsCount).toBe(1); // Only ACTIVE product

    await mch.connectChannel(ownerAId, storeASlug, {
      channelCode: "GOOGLE_SHOPPING",
      accountHandle: "GMC-9921",
      status: "PAUSED",
    });

    // CB-01 paused channel cannot sync
    await expect(
      mch.triggerChannelSync(ownerAId, storeASlug, "GOOGLE_SHOPPING"),
    ).rejects.toMatchObject({
      code: "CHANNEL_NOT_ACTIVE",
      httpStatus: 409,
    });

    await mch.createMultiStorefront(ownerAId, storeASlug, {
      name: "USA International",
      handle: "en-global",
      localeCode: "en-US",
      currencyCode: "USD",
      customHostname: "us.atelier.test",
    });

    // CB-02 duplicate handle rejected
    await expect(
      mch.createMultiStorefront(ownerAId, storeASlug, {
        name: "Duplicado",
        handle: "en-global",
        localeCode: "en-US",
        currencyCode: "USD",
      }),
    ).rejects.toMatchObject({
      code: "STOREFRONT_HANDLE_EXISTS",
      httpStatus: 409,
    });

    const spec = buildOpenApi31Spec(storeASlug);
    expect(spec.openapi).toBe("3.1.0");
    expect(spec.paths["/api/v1/catalog"]).toBeTruthy();
  });

  it("authenticates Public API v1 via SHA-256 Bearer key, enforces scopes (CB-03/CB-04) and isolates tenants (RNF-01)", async () => {
    const mch = new MultichannelPublicApiService(db);
    const apps = new AppsAndWebhooksService(db);

    // CB-03 invalid/missing key
    await expect(mch.listPublicApiCatalog("")).rejects.toMatchObject({
      code: "INVALID_API_KEY",
      httpStatus: 401,
    });

    // Key with ONLY read:catalog scope
    const catalogOnlyKey = await apps.createApiKey(
      ownerAId,
      storeASlug,
      "Headless Catalog",
      ["read:catalog"],
    );

    const cat = await mch.listPublicApiCatalog(catalogOnlyKey.rawSecretKey);
    expect(cat.storeSlug).toBe(storeASlug);
    expect(cat.products).toHaveLength(1);
    expect(cat.products[0].slug).toBe("silla-arquitectura");
    expect(cat.products[0].variants[0].sku).toBe("SIL-ROB-01");

    // CB-04 missing read:orders scope
    await expect(
      mch.listPublicApiOrders(catalogOnlyKey.rawSecretKey),
    ).rejects.toMatchObject({
      code: "INSUFFICIENT_API_SCOPE",
      httpStatus: 403,
    });

    // Revoking key blocks subsequent access (CB-03)
    await apps.revokeApiKey(ownerAId, storeASlug, catalogOnlyKey.apiKey.id);
    await expect(
      mch.listPublicApiCatalog(catalogOnlyKey.rawSecretKey),
    ).rejects.toMatchObject({
      code: "INVALID_API_KEY",
      httpStatus: 401,
    });

    // Key for Store B only sees Store B products
    const keyB = await apps.createApiKey(ownerBId, storeBSlug, "B Headless", [
      "read:catalog",
      "read:orders",
    ]);
    const catB = await mch.listPublicApiCatalog(keyB.rawSecretKey);
    expect(catB.storeSlug).toBe(storeBSlug);
    expect(catB.products).toHaveLength(1);
    expect(catB.products[0].slug).toBe("producto-secreto-b");
  });
});
