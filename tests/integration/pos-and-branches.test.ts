import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AuthService } from "@/modules/identity/auth.service";
import { PosBranchesService } from "@/modules/pos/pos-branches.service";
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

describe("Epic 015 — POS Terminal, Cash Register Opening/Closing, Branches & Unified Stock Sync", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let ownerId: string;
  let variantId: string;
  const storeSlug = "atelier-pos-015";

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);

    const reg = await auth.register({
      email: "owner-pos-015@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular POS 015",
    });
    ownerId = reg.user.id;
    await auth.verifyEmail(reg.verificationToken);

    await onboarding.completeOnboarding(ownerId, {
      companyName: "Atelier POS SAS",
      storeName: "Atelier POS",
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

    const [store] = await db
      .select()
      .from(stores)
      .where(eq(stores.slug, storeSlug))
      .limit(1);

    const [prod] = await db
      .insert(catalogProducts)
      .values({
        storeId: store.id,
        title: "Bolso Cuero Sierra",
        slug: "bolso-cuero-sierra",
        status: "ACTIVE",
        productKind: "PHYSICAL",
      })
      .returning();

    const [variant] = await db
      .insert(catalogProductVariants)
      .values({
        productId: prod.id,
        storeId: store.id,
        title: "Café / Único",
        sku: "BOL-CAF-01",
        priceMinor: 5000, // $50.00
        stockOnHand: 0,
      })
      .returning();
    variantId = variant.id;
  });

  afterAll(async () => {
    await pg.close();
  });

  it("creates branches (CB-01 duplicate guard), syncs unified stock, enforces register lifecycle (CB-02/CB-03), prevents oversell (CB-04), computes exact cash change/discrepancy (CB-05)", async () => {
    const pos = new PosBranchesService(db);

    const { branchId } = await pos.createBranch(ownerId, storeSlug, {
      name: "Flagship Zona T",
      code: "BOG-01",
      city: "Bogotá",
    });

    // CB-01 duplicate branch code
    await expect(
      pos.createBranch(ownerId, storeSlug, {
        name: "Duplicada",
        code: "BOG-01",
      }),
    ).rejects.toMatchObject({
      code: "BRANCH_CODE_EXISTS",
      httpStatus: 409,
    });

    // Sync 5 units into BOG-01 -> unified catalog stock becomes 5
    await pos.setBranchVariantStock(ownerId, storeSlug, {
      branchId,
      variantId,
      stockOnHand: 5,
    });

    // CB-03 cannot record sale without OPEN register
    await expect(
      pos.recordPosSale(ownerId, storeSlug, {
        branchId,
        paymentMethod: "CASH",
        tenderedMinor: 5000,
        lines: [{ variantId, quantity: 1 }],
      }),
    ).rejects.toMatchObject({
      code: "REGISTER_NOT_OPEN",
      httpStatus: 409,
    });

    // Open register with $100.00 float
    const { registerId } = await pos.openCashRegister(ownerId, storeSlug, {
      branchId,
      openingFloatMinor: 10000,
    });

    // CB-02 cannot open second register on same branch
    await expect(
      pos.openCashRegister(ownerId, storeSlug, {
        branchId,
        openingFloatMinor: 5000,
      }),
    ).rejects.toMatchObject({
      code: "REGISTER_ALREADY_OPEN",
      httpStatus: 409,
    });

    // CB-04 cannot oversell (6 > 5)
    await expect(
      pos.recordPosSale(ownerId, storeSlug, {
        branchId,
        paymentMethod: "CARD_TERMINAL",
        tenderedMinor: 30000,
        lines: [{ variantId, quantity: 6 }],
      }),
    ).rejects.toMatchObject({
      code: "INSUFFICIENT_BRANCH_STOCK",
      httpStatus: 422,
    });

    // CB-05 cash tendered less than total ($40 < $100)
    await expect(
      pos.recordPosSale(ownerId, storeSlug, {
        branchId,
        paymentMethod: "CASH",
        tenderedMinor: 4000,
        lines: [{ variantId, quantity: 2 }],
      }),
    ).rejects.toMatchObject({
      code: "INSUFFICIENT_TENDERED_CASH",
      httpStatus: 400,
    });

    // Valid CASH sale of 2 units ($100.00) with $120.00 tendered -> $20.00 change
    const sale = await pos.recordPosSale(ownerId, storeSlug, {
      branchId,
      paymentMethod: "CASH",
      tenderedMinor: 12000,
      lines: [{ variantId, quantity: 2 }],
    });
    expect(sale.receiptNumber.startsWith("POS-")).toBe(true);
    expect(sale.totalMinor).toBe(10000);
    expect(sale.changeMinor).toBe(2000);

    // Close register: expected = $100 float + $100 cash = $200.00 (20000); counted = $195.00 (19500) -> discrepancy = -500
    const closed = await pos.closeCashRegister(ownerId, storeSlug, {
      registerId,
      countedCashMinor: 19500,
    });
    expect(closed.discrepancyMinor).toBe(-500);

    // Verify unified catalog stock decremented from 5 to 3
    const ws = await pos.getWorkspace(ownerId, storeSlug);
    expect(ws.catalogVariants[0].stockOnHand).toBe(3);
    expect(ws.branchStocks[0].branchStockOnHand).toBe(3);
  });
});
