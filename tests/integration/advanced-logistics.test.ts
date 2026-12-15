import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AuthService } from "@/modules/identity/auth.service";
import {
  AdvancedLogisticsService,
  computeBillableWeightGrams,
  computeShippingRateMinor,
} from "@/modules/logistics/advanced-logistics.service";
import { PosBranchesService } from "@/modules/pos/pos-branches.service";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import {
  catalogProducts,
  catalogProductVariants,
  storeCustomers,
  storeOrders,
  stores,
} from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";

describe("Epic 016 — Carriers, Volumetric Labels, Tracking Sync, Reverse Logistics & Multi-Warehouse Transfers", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let ownerId: string;
  let storeId: string;
  let paidOrderId: string;
  let unpaidOrderId: string;
  let variantId: string;
  const storeSlug = "atelier-log-016";

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);

    const reg = await auth.register({
      email: "owner-log-016@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Titular Logística 016",
    });
    ownerId = reg.user.id;
    await auth.verifyEmail(reg.verificationToken);

    await onboarding.completeOnboarding(ownerId, {
      companyName: "Atelier Logística SAS",
      storeName: "Atelier Logística",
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
    await onboarding.publishStore({
      actorUserId: ownerId,
      storeSlug,
    });

    const [store] = await db
      .select()
      .from(stores)
      .where(eq(stores.slug, storeSlug))
      .limit(1);
    storeId = store.id;

    const [prod] = await db
      .insert(catalogProducts)
      .values({
        storeId,
        title: "Abrigo Merino",
        slug: "abrigo-merino",
        status: "ACTIVE",
        productKind: "PHYSICAL",
      })
      .returning();

    const [variant] = await db
      .insert(catalogProductVariants)
      .values({
        productId: prod.id,
        storeId,
        title: "Negro / M",
        sku: "ABR-NEG-M",
        priceMinor: 12000,
        stockOnHand: 0,
      })
      .returning();
    variantId = variant.id;

    const [customer] = await db
      .insert(storeCustomers)
      .values({
        storeId,
        email: "comprador-log@obsidian.test",
        fullName: "Mateo Restrepo",
      })
      .returning();

    const [paid] = await db
      .insert(storeOrders)
      .values({
        storeId,
        customerId: customer.id,
        orderNumber: "ORD-2026-9001",
        lookupToken: "tok-9001",
        idempotencyKey: "idem-9001",
        status: "PAID",
        paymentStatus: "PAID",
        fulfillmentStatus: "UNFULFILLED",
        currencyCode: "USD",
        subtotalMinor: 12000,
        netMinor: 12000,
        totalMinor: 12000,
        buyerEmail: "comprador-log@obsidian.test",
        buyerName: "Mateo Restrepo",
        paymentProvider: "STRIPE",
      })
      .returning();
    paidOrderId = paid.id;

    const [unpaid] = await db
      .insert(storeOrders)
      .values({
        storeId,
        customerId: customer.id,
        orderNumber: "ORD-2026-9002",
        lookupToken: "tok-9002",
        idempotencyKey: "idem-9002",
        status: "AWAITING_PAYMENT",
        paymentStatus: "PENDING",
        fulfillmentStatus: "UNFULFILLED",
        currencyCode: "USD",
        subtotalMinor: 12000,
        netMinor: 12000,
        totalMinor: 12000,
        buyerEmail: "comprador-log@obsidian.test",
        buyerName: "Mateo Restrepo",
        paymentProvider: "STRIPE",
      })
      .returning();
    unpaidOrderId = unpaid.id;
  });

  afterAll(async () => {
    await pg.close();
  });

  it("computes volumetric weight & contract rate, enforces carrier/order guards (CB-01/CB-02/CB-03), syncs order tracking and rejects invalid transitions (CB-04)", async () => {
    // 30 * 20 * 10 = 6000 cm3 -> 6000 / 5 = 1200g > 800g actual
    const billable = computeBillableWeightGrams({
      weightGrams: 800,
      lengthCm: 30,
      widthCm: 20,
      heightCm: 10,
    });
    expect(billable).toBe(1200);
    // 3 blocks of 500g -> base 500 + 3 * 200 = 1100
    expect(
      computeShippingRateMinor({
        baseRateMinor: 500,
        per500gMinor: 200,
        billableWeightGrams: billable,
      }),
    ).toBe(1100);

    const logSvc = new AdvancedLogisticsService(db);

    // CB-01 carrier not connected
    await expect(
      logSvc.createShipmentLabel(ownerId, storeSlug, {
        orderId: paidOrderId,
        carrierCode: "SERVIENTREGA",
        weightGrams: 800,
        lengthCm: 30,
        widthCm: 20,
        heightCm: 10,
      }),
    ).rejects.toMatchObject({ code: "CARRIER_NOT_CONNECTED", httpStatus: 409 });

    await logSvc.connectCarrier(ownerId, storeSlug, {
      carrierCode: "SERVIENTREGA",
      accountReference: "CONV-8842",
      mode: "LIVE",
      baseRateMinor: 500,
      per500gMinor: 200,
      isActive: true,
    });

    // CB-02 unpaid order
    await expect(
      logSvc.createShipmentLabel(ownerId, storeSlug, {
        orderId: unpaidOrderId,
        carrierCode: "SERVIENTREGA",
        weightGrams: 800,
        lengthCm: 30,
        widthCm: 20,
        heightCm: 10,
      }),
    ).rejects.toMatchObject({ code: "ORDER_NOT_PAID", httpStatus: 409 });

    const label = await logSvc.createShipmentLabel(ownerId, storeSlug, {
      orderId: paidOrderId,
      carrierCode: "SERVIENTREGA",
      weightGrams: 800,
      lengthCm: 30,
      widthCm: 20,
      heightCm: 10,
    });
    expect(label.trackingNumber.startsWith("SRV-")).toBe(true);
    expect(label.billableWeightGrams).toBe(1200);
    expect(label.rateMinor).toBe(1100);

    // CB-03 duplicate outbound label
    await expect(
      logSvc.createShipmentLabel(ownerId, storeSlug, {
        orderId: paidOrderId,
        carrierCode: "SERVIENTREGA",
        weightGrams: 800,
        lengthCm: 10,
        widthCm: 10,
        heightCm: 10,
      }),
    ).rejects.toMatchObject({ code: "SHIPMENT_ALREADY_EXISTS", httpStatus: 409 });

    // Advance tracking LABEL_CREATED -> IN_TRANSIT -> DELIVERED
    await logSvc.advanceTracking(ownerId, storeSlug, {
      shipmentId: label.shipmentId,
      nextStatus: "IN_TRANSIT",
    });
    const [midOrder] = await db
      .select()
      .from(storeOrders)
      .where(eq(storeOrders.id, paidOrderId))
      .limit(1);
    expect(midOrder.status).toBe("SHIPPED");

    await logSvc.advanceTracking(ownerId, storeSlug, {
      shipmentId: label.shipmentId,
      nextStatus: "DELIVERED",
    });
    const [doneOrder] = await db
      .select()
      .from(storeOrders)
      .where(eq(storeOrders.id, paidOrderId))
      .limit(1);
    expect(doneOrder.status).toBe("DELIVERED");

    // CB-04 cannot revert DELIVERED -> IN_TRANSIT
    await expect(
      logSvc.advanceTracking(ownerId, storeSlug, {
        shipmentId: label.shipmentId,
        nextStatus: "IN_TRANSIT",
      }),
    ).rejects.toMatchObject({
      code: "INVALID_SHIPMENT_TRANSITION",
      httpStatus: 409,
    });
  });

  it("handles public reverse logistics portal (CB-05/CB-06) and atomic multi-warehouse transfers preserving unified stock (CB-07)", async () => {
    const logSvc = new AdvancedLogisticsService(db);
    const posSvc = new PosBranchesService(db);

    // CB-05 mismatched email
    await expect(
      logSvc.requestPublicReturn(storeSlug, {
        orderNumber: "ORD-2026-9001",
        buyerEmail: "ajeno@obsidian.test",
        reason: "Talla incorrecta",
      }),
    ).rejects.toMatchObject({ code: "RETURN_ORDER_NOT_FOUND", httpStatus: 404 });

    // Valid return label for delivered order
    const ret = await logSvc.requestPublicReturn(storeSlug, {
      orderNumber: "ORD-2026-9001",
      buyerEmail: "comprador-log@obsidian.test",
      reason: "Cambio de talla a L",
    });
    expect(ret.trackingNumber.startsWith("RET-SRV-")).toBe(true);

    // CB-06 duplicate return
    await expect(
      logSvc.requestPublicReturn(storeSlug, {
        orderNumber: "ORD-2026-9001",
        buyerEmail: "comprador-log@obsidian.test",
        reason: "Otro intento",
      }),
    ).rejects.toMatchObject({ code: "RETURN_ALREADY_REQUESTED", httpStatus: 409 });

    // Multi-warehouse stock transfer
    const { branchId: bogId } = await posSvc.createBranch(ownerId, storeSlug, {
      name: "Bodega Bogotá",
      code: "WH-BOG",
    });
    const { branchId: medId } = await posSvc.createBranch(ownerId, storeSlug, {
      name: "Bodega Medellín",
      code: "WH-MED",
    });

    await posSvc.setBranchVariantStock(ownerId, storeSlug, {
      branchId: bogId,
      variantId,
      stockOnHand: 20,
    });

    // CB-07 invalid route & insufficient stock
    await expect(
      logSvc.transferWarehouseStock(ownerId, storeSlug, {
        fromBranchId: bogId,
        toBranchId: bogId,
        variantId,
        quantity: 2,
      }),
    ).rejects.toMatchObject({ code: "INVALID_TRANSFER_ROUTE", httpStatus: 400 });

    await expect(
      logSvc.transferWarehouseStock(ownerId, storeSlug, {
        fromBranchId: bogId,
        toBranchId: medId,
        variantId,
        quantity: 25,
      }),
    ).rejects.toMatchObject({
      code: "INSUFFICIENT_WAREHOUSE_STOCK",
      httpStatus: 422,
    });

    await logSvc.transferWarehouseStock(ownerId, storeSlug, {
      fromBranchId: bogId,
      toBranchId: medId,
      variantId,
      quantity: 7,
    });

    const ws = await logSvc.getWorkspace(ownerId, storeSlug);
    const bogStock = ws.warehouseStocks.find((s) => s.branchId === bogId);
    const medStock = ws.warehouseStocks.find((s) => s.branchId === medId);
    expect(bogStock?.stockOnHand).toBe(13);
    expect(medStock?.stockOnHand).toBe(7);
    expect(ws.transfers).toHaveLength(1);
  });
});
