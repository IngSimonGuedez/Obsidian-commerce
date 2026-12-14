import { PGlite } from "@electric-sql/pglite";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { CustomersService } from "@/modules/customers/customers.service";
import { AuthService } from "@/modules/identity/auth.service";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import {
  catalogProductVariants,
  inventoryMovements,
} from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";

describe("Epic 007 — ACID Checkout, Oversell Prevention, Webhooks, Kardex Return & Buyer Isolation (PGlite SQL)", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let ownerAId: string;
  let ownerBId: string;
  const storeASlug = "atelier-norte-007";
  const storeBSlug = "atelier-pacifico-007";

  let singleUnitVariantId: string;
  let multiUnitVariantId: string;
  let digitalVariantId: string;

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);
    const catalog = new CatalogService(db);

    const regA = await auth.register({
      email: "owner-a-007@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Owner Store A",
    });
    ownerAId = regA.user.id;

    await onboarding.completeOnboarding(ownerAId, {
      companyName: "Atelier Norte SAS",
      storeName: "Atelier Norte",
      desiredSlug: storeASlug,
      countryCode: "CO",
      defaultCurrencyCode: "USD",
      timezone: "America/Bogota",
      businessType: "Marca propia / D2C",
      commercialCategory: "Diseño, Moda y Objetos",
      productFocus: "HYBRID",
      themeTemplateId: "obsidian-monolith",
      paymentMethods: ["stripe", "mercadopago"],
      shippingMethods: ["national-flat"],
    });

    const regB = await auth.register({
      email: "owner-b-007@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Owner Store B",
    });
    ownerBId = regB.user.id;

    await onboarding.completeOnboarding(ownerBId, {
      companyName: "Atelier Pacífico SpA",
      storeName: "Atelier Pacífico",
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

    // Seed 1 last-unit product (stock = 1), 1 multi-unit product (stock = 6), and 1 digital product
    const lastUnitProduct = await catalog.createProduct({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      title: "Escultura Ónix Edición Única",
      slug: "escultura-onix-unica",
      description: "Pieza numerada 1/1.",
      productKind: "PHYSICAL",
      status: "ACTIVE",
      trackInventory: true,
      allowBackorder: false,
      optionDefinitions: [],
      images: [{ url: "/demo-catalog/piece-14.png", altText: "Ónix" }],
      variants: [
        {
          title: "Única",
          sku: "ONIX-1OF1",
          optionValues: {},
          priceMinor: 18000,
          compareAtPriceMinor: null,
          stockOnHand: 1,
          lowStockThreshold: 1,
          isDefault: true,
        },
      ],
    });
    singleUnitVariantId = lastUnitProduct.variants[0]!.id;

    const multiProduct = await catalog.createProduct({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      title: "Lámpara Akari 04",
      slug: "lampara-akari-04",
      description: "Lámpara de estudio.",
      productKind: "PHYSICAL",
      status: "ACTIVE",
      trackInventory: true,
      allowBackorder: false,
      optionDefinitions: [],
      images: [{ url: "/demo-catalog/piece-01.png", altText: "Akari" }],
      variants: [
        {
          title: "Estándar",
          sku: "AKA-04-STD",
          optionValues: {},
          priceMinor: 25000,
          compareAtPriceMinor: null,
          stockOnHand: 6,
          lowStockThreshold: 2,
          isDefault: true,
        },
      ],
    });
    multiUnitVariantId = multiProduct.variants[0]!.id;

    const digitalProduct = await catalog.createProduct({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      title: "Planos CAD Mobiliario DWG",
      slug: "planos-cad-dwg",
      description: "Archivo descargable.",
      productKind: "DIGITAL",
      status: "ACTIVE",
      trackInventory: false,
      allowBackorder: false,
      optionDefinitions: [],
      digitalExternalUrl: "https://cdn.obsidian.test/planos.dwg",
      images: [{ url: "/demo-catalog/piece-19.png", altText: "CAD" }],
      variants: [
        {
          title: "Licencia Estudio",
          sku: "CAD-DWG-01",
          optionValues: {},
          priceMinor: 4900,
          compareAtPriceMinor: null,
          stockOnHand: 0,
          lowStockThreshold: 0,
          isDefault: true,
        },
      ],
    });
    digitalVariantId = digitalProduct.variants[0]!.id;
  });

  afterAll(async () => {
    await pg.close();
  });

  it("prevents overselling under 20 simultaneous checkouts on the last unit in stock (RNF-01)", async () => {
    const svc = new OrdersCheckoutService(db);

    const attempts = Array.from({ length: 20 }, (_, i) =>
      svc.placePublicOrder({
        storeSlug: storeASlug,
        idempotencyKey: `race-last-unit-${i}`,
        items: [{ variantId: singleUnitVariantId, quantity: 1 }],
        buyerEmail: `racer-${i}@buyer.test`,
        buyerName: `Comprador ${i}`,
        shippingAddress: {
          addressLine1: "Calle 85 #12-44",
          city: "Bogotá",
          region: "Cundinamarca",
          countryCode: "CO",
        },
        paymentProvider: "STRIPE",
        sandboxOutcome: "INSTANT_APPROVED",
      }),
    );

    const results = await Promise.allSettled(attempts);
    const succeeded = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(succeeded).toHaveLength(1);
    expect(rejected).toHaveLength(19);

    const [afterVariant] = await db
      .select()
      .from(catalogProductVariants)
      .where(eq(catalogProductVariants.id, singleUnitVariantId));

    expect(afterVariant?.stockOnHand).toBe(0);
  });

  it("blocks CB-01 price drift, processes async LATAM payment (CB-02) + idempotent webhook, and restores Kardex stock on cancel (RF-02)", async () => {
    const svc = new OrdersCheckoutService(db);

    // 1. CB-01 Price drift check
    await expect(
      svc.placePublicOrder({
        storeSlug: storeASlug,
        idempotencyKey: "drift-attempt-1",
        items: [{ variantId: multiUnitVariantId, quantity: 2 }],
        buyerEmail: "camila@estudio.co",
        buyerName: "Camila Restrepo",
        shippingAddress: {
          addressLine1: "Cra 11 #93-10",
          city: "Bogotá",
          region: "Cundinamarca",
          countryCode: "CO",
        },
        paymentProvider: "STRIPE",
        expectedTotalMinor: 100, // Stale client total
      }),
    ).rejects.toThrowError(/importe actualizado/i);

    // 2. CB-02 Async LATAM voucher (Mercado Pago ASYNC_PENDING -> AWAITING_PAYMENT)
    const asyncOrder = await svc.placePublicOrder({
      storeSlug: storeASlug,
      idempotencyKey: "mp-async-order-1",
      items: [{ variantId: multiUnitVariantId, quantity: 2 }],
      buyerEmail: "camila@estudio.co",
      buyerName: "Camila Restrepo",
      shippingAddress: {
        addressLine1: "Cra 11 #93-10",
        city: "Bogotá",
        region: "Cundinamarca",
        countryCode: "CO",
      },
      paymentProvider: "MERCADO_PAGO",
      sandboxOutcome: "ASYNC_PENDING",
    });

    expect(asyncOrder.status).toBe("AWAITING_PAYMENT");
    expect(asyncOrder.paymentStatus).toBe("PENDING");

    const [stockAfterReserve] = await db
      .select()
      .from(catalogProductVariants)
      .where(eq(catalogProductVariants.id, multiUnitVariantId));
    expect(stockAfterReserve?.stockOnHand).toBe(4); // 6 - 2

    // 3. RF-01 Idempotent webhook processing (called twice with same providerEventId)
    const wh1 = await svc.processPaymentWebhook({
      storeSlug: storeASlug,
      provider: "MERCADO_PAGO",
      providerEventId: "mp_evt_998877",
      orderNumber: asyncOrder.orderNumber,
      eventType: "PAYMENT_SUCCEEDED",
      paymentReference: "MP-PAID-998877",
    });
    expect(wh1.duplicate).toBe(false);
    expect(wh1.order.paymentStatus).toBe("PAID");

    const wh2 = await svc.processPaymentWebhook({
      storeSlug: storeASlug,
      provider: "MERCADO_PAGO",
      providerEventId: "mp_evt_998877",
      orderNumber: asyncOrder.orderNumber,
      eventType: "PAYMENT_SUCCEEDED",
    });
    expect(wh2.duplicate).toBe(true);

    // Verify customer LTV was credited only ONCE
    const customersSvc = new CustomersService(db);
    const custDetailBeforeCancel =
      await customersSvc.getCustomerDetailForMerchant({
        actorUserId: ownerAId,
        storeSlug: storeASlug,
        customerId: asyncOrder.customerId,
      });
    expect(custDetailBeforeCancel.customer.totalSpentMinor).toBe(
      asyncOrder.totalMinor,
    );

    // 4. RF-02 Cancel order with restoreStock = true -> restores stock to 6 and writes RETURN movement
    const cancelled = await svc.transitionMerchantOrder({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      orderId: asyncOrder.id,
      action: "CANCEL_ORDER",
      restoreStock: true,
      note: "Solicitud del cliente antes del despacho",
    });
    expect(cancelled.status).toBe("CANCELLED");
    expect(cancelled.paymentStatus).toBe("REFUNDED");
    expect(cancelled.stockRestored).toBe(true);

    const [stockAfterCancel] = await db
      .select()
      .from(catalogProductVariants)
      .where(eq(catalogProductVariants.id, multiUnitVariantId));
    expect(stockAfterCancel?.stockOnHand).toBe(6);

    const returnMovements = await db
      .select()
      .from(inventoryMovements)
      .where(
        and(
          eq(inventoryMovements.variantId, multiUnitVariantId),
          eq(inventoryMovements.reason, "RETURN"),
        ),
      );
    expect(returnMovements).toHaveLength(1);
    expect(returnMovements[0]?.deltaQuantity).toBe(2);
  });

  it("delivers 100% digital carts without shipping address (CB-03), links guest orders on buyer registration (CB-04), and isolates buyers & merchants across stores (RF-03)", async () => {
    const ordersSvc = new OrdersCheckoutService(db);
    const customersSvc = new CustomersService(db);

    // 1. CB-03 Guest places 100% digital order with NO shipping address
    const digitalOrder = await ordersSvc.placePublicOrder({
      storeSlug: storeASlug,
      idempotencyKey: "digital-guest-1",
      items: [{ variantId: digitalVariantId, quantity: 1 }],
      buyerEmail: "arquitecto@estudio.co",
      buyerName: "Lucas Arango",
      shippingAddress: null,
      paymentProvider: "STRIPE",
      sandboxOutcome: "INSTANT_APPROVED",
    });

    expect(digitalOrder.requiresShipping).toBe(false);
    expect(digitalOrder.shippingMinor).toBe(0);
    expect(digitalOrder.status).toBe("DELIVERED");

    // 2. CB-04 Guest later registers account with same email in Store A -> preserves prior order history
    const registered = await customersSvc.registerBuyer({
      storeSlug: storeASlug,
      fullName: "Lucas Arango",
      email: "arquitecto@estudio.co",
      password: "PasswordComprador#2026",
    });
    expect(registered.buyer.ordersCount).toBe(1);
    expect(registered.buyer.totalSpentMinor).toBe(4900);

    const buyerPortalA = await customersSvc.listOrdersForAuthenticatedBuyer({
      storeSlug: storeASlug,
      rawSessionToken: registered.rawSessionToken,
    });
    expect(buyerPortalA.orders).toHaveLength(1);
    expect(buyerPortalA.orders[0]?.orderNumber).toBe(digitalOrder.orderNumber);

    // 3. RF-03 Store A buyer token or credentials CANNOT authenticate in Store B
    const crossStoreSession = await customersSvc.resolveBuyerSession({
      storeSlug: storeBSlug,
      rawSessionToken: registered.rawSessionToken,
    });
    expect(crossStoreSession).toBeNull();

    await expect(
      customersSvc.loginBuyer({
        storeSlug: storeBSlug,
        email: "arquitecto@estudio.co",
        password: "PasswordComprador#2026",
      }),
    ).rejects.toThrowError(/incorrectos/i);

    // 4. Store B owner CANNOT access Store A orders or customers
    await expect(
      ordersSvc.getMerchantOrderDetail({
        actorUserId: ownerBId,
        storeSlug: storeASlug,
        orderId: digitalOrder.id,
      }),
    ).rejects.toThrowError(/acceso/i);

    await expect(
      customersSvc.getCustomerDetailForMerchant({
        actorUserId: ownerBId,
        storeSlug: storeASlug,
        customerId: registered.buyer.id,
      }),
    ).rejects.toThrowError(/permisos/i);
  });
});
