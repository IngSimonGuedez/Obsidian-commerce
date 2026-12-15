import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  CommerceAiService,
  computeSkuDemandForecast,
} from "@/modules/ai/commerce-ai.service";
import { AuthService } from "@/modules/identity/auth.service";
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

describe("Epic 017 — AI Copy/Visual Generation, Setup Readiness, Integer Demand Forecast & Isolated Recommendations", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let ownerAId: string;
  let ownerBId: string;
  let prodA1Id: string;
  let prodA2Id: string;
  let prodADraftId: string;
  const storeASlug = "atelier-ai-a";
  const storeBSlug = "atelier-ai-b";

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);

    const regA = await auth.register({
      email: "owner-ai-a@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular IA A",
    });
    ownerAId = regA.user.id;
    await auth.verifyEmail(regA.verificationToken);

    await onboarding.completeOnboarding(ownerAId, {
      companyName: "Atelier IA A SAS",
      storeName: "Atelier IA A",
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

    const [p1] = await db
      .insert(catalogProducts)
      .values({
        storeId: storeA.id,
        title: "Lámpara Monolito",
        slug: "lampara-monolito",
        status: "ACTIVE",
        productKind: "PHYSICAL",
      })
      .returning();
    prodA1Id = p1.id;

    const [p2] = await db
      .insert(catalogProducts)
      .values({
        storeId: storeA.id,
        title: "Base Piedra Caliza",
        slug: "base-piedra-caliza",
        status: "ACTIVE",
        productKind: "PHYSICAL",
      })
      .returning();
    prodA2Id = p2.id;

    const [pDraft] = await db
      .insert(catalogProducts)
      .values({
        storeId: storeA.id,
        title: "Prototipo Oculto",
        slug: "prototipo-oculto",
        status: "DRAFT",
        productKind: "PHYSICAL",
      })
      .returning();
    prodADraftId = pDraft.id;

    await db.insert(catalogProductVariants).values({
      productId: p1.id,
      storeId: storeA.id,
      title: "Mate / Único",
      sku: "LAM-MAT-01",
      priceMinor: 9000,
      stockOnHand: 8,
    });

    const regB = await auth.register({
      email: "owner-ai-b@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular IA B",
    });
    ownerBId = regB.user.id;
    await auth.verifyEmail(regB.verificationToken);

    await onboarding.completeOnboarding(ownerBId, {
      companyName: "Atelier IA B SpA",
      storeName: "Atelier IA B",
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
  });

  afterAll(async () => {
    await pg.close();
  });

  it("computes integer SKU demand forecasts (CRITICAL / WARNING / HEALTHY)", () => {
    // 30 units sold in 30d => 1.00/day (1000 milli). Stock 5 => 5 days => CRITICAL, reorder 25
    const critical = computeSkuDemandForecast({
      stockOnHand: 5,
      unitsSold30d: 30,
      unitPriceMinor: 5000,
    });
    expect(critical.stockoutRisk).toBe("CRITICAL");
    expect(critical.daysOfCover).toBe(5);
    expect(critical.recommendedReorderQty).toBe(25);
    expect(critical.projected30dRevenueMinor).toBe(150000);

    // 30 units sold in 30d, stock 14 => WARNING
    const warning = computeSkuDemandForecast({
      stockOnHand: 14,
      unitsSold30d: 30,
      unitPriceMinor: 5000,
    });
    expect(warning.stockoutRisk).toBe("WARNING");

    // 30 units sold in 30d, stock 40 => HEALTHY, reorder 0
    const healthy = computeSkuDemandForecast({
      stockOnHand: 40,
      unitsSold30d: 30,
      unitPriceMinor: 5000,
    });
    expect(healthy.stockoutRisk).toBe("HEALTHY");
    expect(healthy.recommendedReorderQty).toBe(0);
  });

  it("generates and applies product copy, enforces FREE monthly AI quota (CB-01) and isolates recommendations (CB-03/CB-04/RNF-01)", async () => {
    const ai = new CommerceAiService(db);

    const gen1 = await ai.generateProductContent(ownerAId, storeASlug, {
      productId: prodA1Id,
      kind: "PRODUCT_COPY",
      tone: "EDITORIAL",
      locale: "es-419",
    });
    expect(gen1.generatedVisualPrompt.length).toBeGreaterThan(20);

    await ai.applyGenerationToProduct(ownerAId, storeASlug, gen1.id);
    const [updatedProd] = await db
      .select()
      .from(catalogProducts)
      .where(eq(catalogProducts.id, prodA1Id))
      .limit(1);
    expect(updatedProd.description).toBe(gen1.generatedDescription);

    // Consume remaining 4 FREE quota slots (total 5)
    for (let i = 0; i < 4; i++) {
      await ai.generateProductContent(ownerAId, storeASlug, {
        productTitle: `Pieza ${i}`,
        kind: "VISUAL_BRIEF",
        tone: "LUXURY",
        locale: "es-419",
      });
    }

    // 6th call exceeds FREE monthly quota of 5 (CB-01)
    await expect(
      ai.generateProductContent(ownerAId, storeASlug, {
        productTitle: "Exceso",
        kind: "PRODUCT_COPY",
        tone: "EDITORIAL",
        locale: "es-419",
      }),
    ).rejects.toMatchObject({
      code: "AI_QUOTA_EXCEEDED",
      httpStatus: 429,
    });

    // CB-03 self-recommendation rejected
    await expect(
      ai.upsertRecommendationRule(ownerAId, storeASlug, {
        sourceProductId: prodA1Id,
        targetProductId: prodA1Id,
        strategy: "CROSS_SELL",
      }),
    ).rejects.toMatchObject({
      code: "INVALID_RECOMMENDATION_PAIR",
      httpStatus: 400,
    });

    // Rule pointing to ACTIVE prodA2 and DRAFT prodADraft
    await ai.upsertRecommendationRule(ownerAId, storeASlug, {
      sourceProductId: prodA1Id,
      targetProductId: prodA2Id,
      strategy: "COMPLEMENTARY",
    });
    await ai.upsertRecommendationRule(ownerAId, storeASlug, {
      sourceProductId: prodA1Id,
      targetProductId: prodADraftId,
      strategy: "UPSELL",
    });

    // Public recommendations exclude DRAFT products (CB-04)
    const pubRecs = await ai.getPublicRecommendations(
      storeASlug,
      "lampara-monolito",
    );
    expect(pubRecs.some((r) => r.productId === prodA2Id)).toBe(true);
    expect(pubRecs.some((r) => r.productId === prodADraftId)).toBe(false);

    // Store B workspace sees 0 generations & readiness score < 100
    const wsA = await ai.getWorkspace(ownerAId, storeASlug);
    expect(wsA.readiness.score).toBeGreaterThan(0);
    expect(wsA.quota.remaining).toBe(0);

    const wsB = await ai.getWorkspace(ownerBId, storeBSlug);
    expect(wsB.generations).toHaveLength(0);
    expect(wsB.recommendations).toHaveLength(0);
  });
});
