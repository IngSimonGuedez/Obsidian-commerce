import { PGlite } from "@electric-sql/pglite";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { CustomersService } from "@/modules/customers/customers.service";
import { AuthService } from "@/modules/identity/auth.service";
import { MarketingService } from "@/modules/marketing/marketing.service";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import {
  catalogProductVariants,
  inventoryMovements,
  storeOrders,
} from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";

describe("Epic 010 — Multi-Tenant Coupons, ACID Kardex Return Restock (`#044`), Buyer Addresses (`#109`) & SaaS Coupons (`#124`)", () => {
  let pg: PGlite;
  let db: DatabaseClient;

  let ownerAId: string;
  let ownerBId: string;
  const storeASlug = "atelier-marketing-a";
  const storeBSlug = "atelier-marketing-b";

  let variantAId: string;
  let paidOrderAId: string;
  let buyerASessionToken: string;

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);
    const catalog = new CatalogService(db);
    const checkout = new OrdersCheckoutService(db);
    const customers = new CustomersService(db);

    const regA = await auth.register({
      email: "owner-010-a@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular Marketing A",
    });
    ownerAId = regA.user.id;
    await auth.verifyEmail(regA.verificationToken);

    await onboarding.completeOnboarding(ownerAId, {
      companyName: "Atelier Marketing A SAS",
      storeName: "Atelier Marketing A",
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
    await onboarding.publishStore({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
    });

    const regB = await auth.register({
      email: "owner-010-b@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular Marketing B",
    });
    ownerBId = regB.user.id;

    await onboarding.completeOnboarding(ownerBId, {
      companyName: "Atelier Marketing B SpA",
      storeName: "Atelier Marketing B",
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

    // Seed physical product with 6 units in Store A
    const createdProd = await catalog.createProduct({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      title: "Candelabro Acero Pavonado",
      slug: "candelabro-acero-pavonado",
      description: "Pieza forjada de estudio.",
      productKind: "PHYSICAL",
      status: "ACTIVE",
      trackInventory: true,
      allowBackorder: false,
      optionDefinitions: [],
      images: [{ url: "/demo-catalog/piece-15.png", altText: "Candelabro" }],
      variants: [
        {
          sku: "CND-010-01",
          title: "Edición Estándar",
          optionValues: {},
          priceMinor: 12000,
          compareAtPriceMinor: null,
          stockOnHand: 6,
          lowStockThreshold: 2,
          isDefault: true,
        },
      ],
    });
    variantAId = createdProd.variants[0]!.id;

    // Register buyer on Store A and place a paid order of 2 units (stock 6 -> 4)
    const regBuyer = await customers.registerBuyer({
      storeSlug: storeASlug,
      email: "comprador-010@cliente.co",
      password: "PasswordSegura#2026",
      fullName: "Julián Comprador",
      phone: "+57 310 555 0199",
    });
    buyerASessionToken = regBuyer.rawSessionToken;

    const quote = await checkout.quotePublicCart({
      storeSlug: storeASlug,
      items: [{ variantId: variantAId, quantity: 2 }],
    });

    const placed = await checkout.placePublicOrder({
      storeSlug: storeASlug,
      idempotencyKey: "idem-order-010-rma",
      items: [{ variantId: variantAId, quantity: 2 }],
      buyerEmail: "comprador-010@cliente.co",
      buyerName: "Julián Comprador",
      buyerPhone: "+57 310 555 0199",
      shippingMethodCode: quote.selectedShippingCode,
      shippingAddress: {
        addressLine1: "Carrera 11 #82-40",
        city: "Bogotá",
        region: "Cundinamarca",
        postalCode: "110221",
        countryCode: "CO",
      },
      paymentProvider: "STRIPE",
      sandboxOutcome: "INSTANT_APPROVED",
    });
    paidOrderAId = placed.id;
  });

  afterAll(async () => {
    await pg.close();
  });

  it("enforces store-scoped coupon uniqueness (`CB-03`) and strict tenant isolation (`RNF-01`)", async () => {
    const marketing = new MarketingService(db);

    const afterFirst = await marketing.createStoreCoupon({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      code: "VERANO20",
      description: "20% temporada",
      discountType: "PERCENTAGE",
      discountValue: 2000,
      minOrderMinor: 5000,
    });
    expect(afterFirst.coupons).toHaveLength(1);

    // Duplicate code inside the SAME store MUST fail with 409 (`CB-03`)
    await expect(
      marketing.createStoreCoupon({
        actorUserId: ownerAId,
        storeSlug: storeASlug,
        code: "verano20",
        discountType: "PERCENTAGE",
        discountValue: 1000,
      }),
    ).rejects.toMatchObject({
      code: "COUPON_CODE_ALREADY_EXISTS",
      httpStatus: 409,
    });

    // Identical code inside isolated Store B succeeds cleanly
    const storeBWorkspace = await marketing.createStoreCoupon({
      actorUserId: ownerBId,
      storeSlug: storeBSlug,
      code: "VERANO20",
      discountType: "PERCENTAGE",
      discountValue: 2000,
    });
    expect(storeBWorkspace.coupons).toHaveLength(1);

    // Owner B cannot access Store A marketing workspace
    await expect(
      marketing.getMarketingWorkspace({
        actorUserId: ownerBId,
        storeSlug: storeASlug,
      }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN_STORE_ACCESS",
      httpStatus: 403,
    });
  });

  it("executes ACID `#044` return refund + Kardex `RETURN` restock (`RF-02`) and blocks double approval (`CB-02`)", async () => {
    const marketing = new MarketingService(db);

    // Confirm stock dropped from 6 to 4 after purchase of 2 units
    const [beforeVariant] = await db
      .select()
      .from(catalogProductVariants)
      .where(eq(catalogProductVariants.id, variantAId));
    expect(beforeVariant?.stockOnHand).toBe(4);

    // Create RMA return request with restockItems = true
    const withReturn = await marketing.createReturnRequest({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      orderId: paidOrderAId,
      reason: "Devolución dentro de garantía de 15 días.",
      refundAmountMinor: 24000,
      restockItems: true,
    });
    expect(withReturn.returns).toHaveLength(1);
    const returnId = withReturn.returns[0]!.id;

    // Approve refund -> stock returns from 4 -> 6, Kardex records RETURN (+2), order marked REFUNDED
    const resolved = await marketing.resolveReturnRequest({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      returnId,
      decision: "APPROVE_REFUND",
      resolutionNote: "Piezas inspeccionadas en perfecto estado.",
    });
    expect(resolved.returns[0]?.status).toBe("APPROVED_REFUNDED");

    const [afterVariant] = await db
      .select()
      .from(catalogProductVariants)
      .where(eq(catalogProductVariants.id, variantAId));
    expect(afterVariant?.stockOnHand).toBe(6);

    const returnMovements = await db
      .select()
      .from(inventoryMovements)
      .where(
        and(
          eq(inventoryMovements.variantId, variantAId),
          eq(inventoryMovements.reason, "RETURN"),
        ),
      );
    expect(returnMovements).toHaveLength(1);
    expect(returnMovements[0]?.deltaQuantity).toBe(2);

    const [orderRow] = await db
      .select()
      .from(storeOrders)
      .where(eq(storeOrders.id, paidOrderAId));
    expect(orderRow?.paymentStatus).toBe("REFUNDED");

    // CB-02: Attempting to approve the same return again is strictly blocked (`409 RETURN_ALREADY_RESOLVED`)
    await expect(
      marketing.resolveReturnRequest({
        actorUserId: ownerAId,
        storeSlug: storeASlug,
        returnId,
        decision: "APPROVE_REFUND",
        resolutionNote: "Reintento duplicado.",
      }),
    ).rejects.toMatchObject({
      code: "RETURN_ALREADY_RESOLVED",
      httpStatus: 409,
    });
  });

  it("manages `#106`/`#109` buyer profile & saved addresses isolation and `#124` Superadmin SaaS coupons (`RF-04`, `RF-05`)", async () => {
    const marketing = new MarketingService(db);
    const superadmin = new SuperadminService(db);

    // Buyer updates profile (#106) and saves two delivery addresses (#109)
    await marketing.updateBuyerProfile({
      storeSlug: storeASlug,
      rawSessionToken: buyerASessionToken,
      fullName: "Julián Andrés Comprador",
      phone: "+57 315 888 0000",
    });

    const withAddress = await marketing.upsertBuyerSavedAddress({
      storeSlug: storeASlug,
      rawSessionToken: buyerASessionToken,
      address: {
        label: "Estudio Chapinero",
        recipientName: "Julián Andrés Comprador",
        phone: "+57 315 888 0000",
        addressLine1: "Calle 67 #7-35 Of. 402",
        city: "Bogotá",
        region: "Cundinamarca",
        countryCode: "CO",
        isDefault: true,
      },
    });
    expect(withAddress.buyer.fullName).toBe("Julián Andrés Comprador");
    expect(
      withAddress.buyer.savedAddresses.some(
        (a) => a.label === "Estudio Chapinero" && a.isDefault,
      ),
    ).toBe(true);

    // Buyer token from Store A CANNOT access Store B buyer portal (`RF-04`)
    await expect(
      marketing.getAuthenticatedBuyerPortal({
        storeSlug: storeBSlug,
        rawSessionToken: buyerASessionToken,
      }),
    ).rejects.toMatchObject({ httpStatus: 401 });

    // Regular merchant CANNOT create global SaaS coupons (`#124`)
    await expect(
      marketing.createSaasPlatformCoupon({
        actorUserId: ownerAId,
        code: "ILEGAL50",
        discountType: "PERCENTAGE",
        discountValue: 5000,
        applicableTiers: ["STARTER"],
      }),
    ).rejects.toMatchObject({
      code: "SUPERADMIN_ROLE_REQUIRED",
      httpStatus: 403,
    });

    // Elevate ownerA as initial Superadmin and emit audited SaaS coupon (`#124`)
    await superadmin.claimInitialLocalSuperadmin(ownerAId);
    const saasCoupons = await marketing.createSaasPlatformCoupon({
      actorUserId: ownerAId,
      code: "EXPANSION25",
      description: "25% primer ciclo LATAM",
      discountType: "PERCENTAGE",
      discountValue: 2500,
      applicableTiers: ["STARTER", "PROFESSIONAL", "ENTERPRISE"],
      maxRedemptions: 200,
    });
    expect(saasCoupons).toHaveLength(1);
    expect(saasCoupons[0]?.code).toBe("EXPANSION25");
  });
});
