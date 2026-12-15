import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  B2bWholesaleService,
  computeWholesaleUnitMinor,
} from "@/modules/b2b/b2b-wholesale.service";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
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

describe("Epic 014 — B2B Wholesale Price Lists, BigInt Volume Tiers, Corporate Credit & RFQ Approvals", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let ownerAId: string;
  let ownerBId: string;
  let variantAId: string;
  const storeASlug = "atelier-b2b-a";
  const storeBSlug = "atelier-b2b-b";

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);

    const regA = await auth.register({
      email: "owner-b2b-a@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular B2B A",
    });
    ownerAId = regA.user.id;
    await auth.verifyEmail(regA.verificationToken);

    await onboarding.completeOnboarding(ownerAId, {
      companyName: "Atelier Mayorista A SAS",
      storeName: "Atelier Mayorista A",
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

    const [prodA] = await db
      .insert(catalogProducts)
      .values({
        storeId: storeA.id,
        title: "Chaqueta Técnica Andes",
        slug: "chaqueta-tecnica-andes",
        status: "ACTIVE",
        productKind: "PHYSICAL",
      })
      .returning();

    const [varA] = await db
      .insert(catalogProductVariants)
      .values({
        productId: prodA.id,
        storeId: storeA.id,
        title: "Negra / L",
        sku: "AND-BLK-L",
        priceMinor: 10000, // $100.00 USD
        stockOnHand: 500,
      })
      .returning();
    variantAId = varA.id;

    const regB = await auth.register({
      email: "owner-b2b-b@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular B2B B",
    });
    ownerBId = regB.user.id;
    await auth.verifyEmail(regB.verificationToken);

    await onboarding.completeOnboarding(ownerBId, {
      companyName: "Atelier Mayorista B SpA",
      storeName: "Atelier Mayorista B",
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

  it("enforces PROFESSIONAL/ENTERPRISE entitlement (CB-01) and computes exact BigInt volume tiers (RF-01)", async () => {
    const b2b = new B2bWholesaleService(db);
    const billing = new BillingSaasService(db);

    await expect(
      b2b.createPriceList(ownerAId, storeASlug, {
        name: "Distribuidor Oro",
        code: "DIST-GOLD",
        discountBasisPoints: 1500,
        minOrderAmountMinor: 20000,
        paymentTerms: "NET_30",
      }),
    ).rejects.toMatchObject({
      code: "B2B_PLAN_REQUIRED",
      httpStatus: 403,
    });

    await billing.changeStorePlan({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      targetTier: "PROFESSIONAL",
      billingInterval: "MONTHLY",
      billingProvider: "STRIPE_BILLING",
      startTrial: true,
      idempotencyKey: "idem-014-pro-a",
    });

    await b2b.createPriceList(ownerAId, storeASlug, {
      name: "Distribuidor Oro",
      code: "DIST-GOLD",
      discountBasisPoints: 1500, // 15% base -> $85.00
      minOrderAmountMinor: 30000, // $300.00 min
      paymentTerms: "NET_30",
    });

    const ws1 = await b2b.getMerchantWorkspace(ownerAId, storeASlug);
    expect(ws1.priceLists).toHaveLength(1);
    const listId = ws1.priceLists[0].id;

    await b2b.createVolumeTier(ownerAId, storeASlug, {
      priceListId: listId,
      variantId: null,
      minQuantity: 10,
      discountBasisPoints: 2500, // 25% off -> $75.00
    });

    const unitFor5 = computeWholesaleUnitMinor({
      retailUnitMinor: 10000,
      quantity: 5,
      listDiscountBasisPoints: 1500,
      tiers: [{ variantId: null, minQuantity: 10, unitPriceMinor: null, discountBasisPoints: 2500 }],
      variantId: variantAId,
    });
    expect(unitFor5).toBe(8500);

    const unitFor12 = computeWholesaleUnitMinor({
      retailUnitMinor: 10000,
      quantity: 12,
      listDiscountBasisPoints: 1500,
      tiers: [{ variantId: null, minQuantity: 10, unitPriceMinor: null, discountBasisPoints: 2500 }],
      variantId: variantAId,
    });
    expect(unitFor12).toBe(7500);
  });

  it("handles company registration, duplicate protection (CB-02), RFQ approval threshold, min order (CB-04), credit limit (CB-03) and multi-tenant isolation (RNF-01)", async () => {
    const b2b = new B2bWholesaleService(db);
    const ws = await b2b.getMerchantWorkspace(ownerAId, storeASlug);
    const listId = ws.priceLists[0].id;

    const app = await b2b.registerPublicCompanyApplication(storeASlug, {
      companyName: "Comercializadora Andina SAS",
      taxId: "901445882-1",
      contactName: "Camila Duarte",
      contactEmail: "compras@andina.co",
    });

    await expect(
      b2b.registerPublicCompanyApplication(storeASlug, {
        companyName: "Otra Empresa",
        taxId: "901445882-1",
        contactName: "Otro",
        contactEmail: "otro@andina.co",
      }),
    ).rejects.toMatchObject({
      code: "B2B_COMPANY_ALREADY_EXISTS",
      httpStatus: 409,
    });

    // Approve company with $1,000.00 credit limit and $500.00 approval threshold
    await b2b.upsertCompanyByMerchant(ownerAId, storeASlug, {
      companyId: app.companyId,
      priceListId: listId,
      creditLimitMinor: 100000, // $1,000.00
      approvalStatus: "APPROVED",
      requiresOrderApproval: true,
      orderApprovalThresholdMinor: 50000, // $500.00
    });

    // 1) RFQ of 2 units ($170.00 < $300.00 minOrder) -> rejected on approve with CB-04
    const smallRfq = await b2b.submitRfqQuote(storeASlug, {
      companyName: "Comercializadora Andina SAS",
      requesterName: "Camila Duarte",
      requesterEmail: "compras@andina.co",
      lines: [{ variantId: variantAId, quantity: 2 }],
    });
    expect(smallRfq.wholesaleTotalMinor).toBe(17000);

    await expect(
      b2b.decideRfqApproval(ownerAId, storeASlug, smallRfq.quoteId, "APPROVE"),
    ).rejects.toMatchObject({
      code: "B2B_MIN_ORDER_NOT_MET",
      httpStatus: 422,
    });

    // 2) RFQ of 20 units (20 * $75.00 = $1,500.00 > $1,000.00 credit limit) -> fails CB-03
    const hugeRfq = await b2b.submitRfqQuote(storeASlug, {
      companyName: "Comercializadora Andina SAS",
      requesterName: "Camila Duarte",
      requesterEmail: "compras@andina.co",
      lines: [{ variantId: variantAId, quantity: 20 }],
    });
    expect(hugeRfq.wholesaleTotalMinor).toBe(150000);

    await expect(
      b2b.decideRfqApproval(ownerAId, storeASlug, hugeRfq.quoteId, "APPROVE"),
    ).rejects.toMatchObject({
      code: "B2B_CREDIT_LIMIT_EXCEEDED",
      httpStatus: 422,
    });

    // 3) Valid RFQ of 10 units (10 * $75.00 = $750.00 >= $500 threshold, <= $1,000 credit)
    const validRfq = await b2b.submitRfqQuote(storeASlug, {
      companyName: "Comercializadora Andina SAS",
      requesterName: "Camila Duarte",
      requesterEmail: "compras@andina.co",
      lines: [{ variantId: variantAId, quantity: 10 }],
    });
    expect(validRfq.wholesaleTotalMinor).toBe(75000);

    await b2b.decideRfqApproval(ownerAId, storeASlug, validRfq.quoteId, "APPROVE");

    const afterWs = await b2b.getMerchantWorkspace(ownerAId, storeASlug);
    expect(afterWs.companies[0].creditUsedMinor).toBe(75000);
    expect(afterWs.companies[0].creditAvailableMinor).toBe(25000);

    // Store B sees 0 records from Store A
    const storeBWs = await b2b.getMerchantWorkspace(ownerBId, storeBSlug);
    expect(storeBWs.companies).toHaveLength(0);
    expect(storeBWs.quotes).toHaveLength(0);
  });
});
