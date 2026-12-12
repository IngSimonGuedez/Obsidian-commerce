import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { canCreateAdditionalProduct } from "@/modules/billing/plan-entitlements";
import { inspectAssetBinary } from "@/modules/catalog/asset-storage";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { seedDemoCatalogForStore } from "@/modules/catalog/catalog-demo-seeder";
import { CategoryService } from "@/modules/catalog/category.service";
import { InventoryService } from "@/modules/catalog/inventory.service";
import { buildVariantMatrixFromOptions } from "@/modules/catalog/variant-matrix";
import { AuthService } from "@/modules/identity/auth.service";
import { MerchantNotificationService } from "@/modules/platform-ops/notifications.service";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import { applySqlMigrationsToPglite } from "@/shared/db/runtime";
import * as schema from "@/shared/db/schema";
import { catalogProducts } from "@/shared/db/schema";
import { seedFoundationalCurrencies } from "@/shared/db/seed-currencies";
import {
  CategoryHierarchyCycleError,
  DigitalDeliverableRequiredError,
  DuplicateSkuError,
  InvalidCompareAtPriceError,
  NegativeStockNotAllowedError,
  PlanProductLimitReachedError,
  ResourceNotFoundError,
  UnsafeAssetUploadError,
} from "@/shared/domain/errors";

describe("Epic 005 — Catalog, Category Tree, Variant Matrix, Plan Quota & Kardex (PGlite SQL)", () => {
  let pg: PGlite;
  let db: DatabaseClient;
  let ownerAId: string;
  let ownerBId: string;
  const storeASlug = "atelier-sur-005";
  const storeBSlug = "estudio-norte-005";

  beforeAll(async () => {
    pg = new PGlite();
    await applySqlMigrationsToPglite(pg);
    db = drizzle(pg, { schema }) as unknown as DatabaseClient;
    await seedFoundationalCurrencies(db);

    const auth = new AuthService(db);
    const onboarding = new OnboardingService(db);

    const regA = await auth.register({
      email: "owner-a-005@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Owner A Catalog",
    });
    ownerAId = regA.user.id;
    await onboarding.completeOnboarding(ownerAId, {
      companyName: "Atelier Sur SAS",
      storeName: "Atelier Sur 005",
      desiredSlug: storeASlug,
      countryCode: "CO",
      defaultCurrencyCode: "COP",
      timezone: "America/Bogota",
      businessType: "Marca propia / D2C",
      commercialCategory: "Diseño",
      productFocus: "HYBRID",
      themeTemplateId: "obsidian-monolith",
      paymentMethods: ["mercadopago"],
      shippingMethods: ["national-flat"],
    });

    const regB = await auth.register({
      email: "owner-b-005@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Owner B Catalog",
    });
    ownerBId = regB.user.id;
    await onboarding.completeOnboarding(ownerBId, {
      companyName: "Estudio Norte SA",
      storeName: "Estudio Norte 005",
      desiredSlug: storeBSlug,
      countryCode: "MX",
      defaultCurrencyCode: "MXN",
      timezone: "America/Mexico_City",
      businessType: "Marca propia / D2C",
      commercialCategory: "Hogar",
      productFocus: "PHYSICAL",
      themeTemplateId: "atelier-editorial",
      paymentMethods: ["stripe"],
      shippingMethods: ["express-courier"],
    });
  });

  afterAll(async () => {
    await pg.close();
  });

  it("enforces hierarchy cycle prevention on categories (#034) and unlinks products on deletion", async () => {
    const categories = new CategoryService(db);
    const catalog = new CatalogService(db);

    const rootCat = await categories.createCategory({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      name: "Iluminación",
      sortOrder: 1,
    });
    const childCat = await categories.createCategory({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      name: "Lámparas de Mesa",
      parentId: rootCat.id,
      sortOrder: 2,
    });

    await expect(
      categories.updateCategory({
        actorUserId: ownerAId,
        storeSlug: storeASlug,
        categoryId: rootCat.id,
        name: "Iluminación",
        parentId: childCat.id,
      }),
    ).rejects.toThrow(CategoryHierarchyCycleError);

    const product = await catalog.createProduct({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      title: "Lámpara Akari Obsidian",
      categoryId: childCat.id,
      productKind: "PHYSICAL",
      status: "ACTIVE",
      trackInventory: true,
      allowBackorder: false,
      optionDefinitions: [],
      images: [],
      variants: [
        {
          title: "Estándar",
          sku: "AKR-CO-001",
          optionValues: {},
          priceMinor: 25000000,
          compareAtPriceMinor: 31000000,
          stockOnHand: 12,
        },
      ],
    });

    await categories.deleteCategory({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      categoryId: childCat.id,
    });

    const refreshed = await catalog.getProductDetail({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      productId: product.id,
    });
    expect(refreshed.categoryId).toBeNull();
  });

  it("validates SKU uniqueness per tenant, CB-02 compareAtPrice, CB-03 digital delivery, and CB-01 history archiving", async () => {
    const catalog = new CatalogService(db);

    // Multi-tenant isolation: owner B cannot read owner A's products
    const listA = await catalog.listProductsForStore({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
    });
    const firstProductId = listA.products[0].id;
    await expect(
      catalog.getProductDetail({
        actorUserId: ownerBId,
        storeSlug: storeASlug,
        productId: firstProductId,
      }),
    ).rejects.toThrow(ResourceNotFoundError);

    // Owner B MAY reuse the exact same SKU in store B, while duplicate SKU in store A throws 409
    const storeBProduct = await catalog.createProduct({
      actorUserId: ownerBId,
      storeSlug: storeBSlug,
      title: "Lámpara Norte",
      productKind: "PHYSICAL",
      status: "ACTIVE",
      trackInventory: true,
      allowBackorder: false,
      optionDefinitions: [],
      images: [],
      variants: [
        {
          title: "Estándar",
          sku: "AKR-CO-001",
          optionValues: {},
          priceMinor: 199000,
          compareAtPriceMinor: null,
          stockOnHand: 5,
        },
      ],
    });
    expect(storeBProduct.variants[0].sku).toBe("AKR-CO-001");

    await expect(
      catalog.createProduct({
        actorUserId: ownerAId,
        storeSlug: storeASlug,
        title: "Duplicado SKU",
        productKind: "PHYSICAL",
        status: "DRAFT",
        trackInventory: true,
        allowBackorder: false,
        optionDefinitions: [],
        images: [],
        variants: [
          {
            title: "Estándar",
            sku: "akr-co-001",
            optionValues: {},
            priceMinor: 100000,
            compareAtPriceMinor: null,
            stockOnHand: 3,
          },
        ],
      }),
    ).rejects.toThrow(DuplicateSkuError);

    // CB-02: compareAtPriceMinor <= priceMinor fails
    await expect(
      catalog.createProduct({
        actorUserId: ownerAId,
        storeSlug: storeASlug,
        title: "Precio Comparación Inválido",
        productKind: "PHYSICAL",
        status: "DRAFT",
        trackInventory: true,
        allowBackorder: false,
        optionDefinitions: [],
        images: [],
        variants: [
          {
            title: "Estándar",
            sku: "CB02-TEST",
            optionValues: {},
            priceMinor: 50000,
            compareAtPriceMinor: 40000,
            stockOnHand: 2,
          },
        ],
      }),
    ).rejects.toThrow(InvalidCompareAtPriceError);

    // CB-03: active digital product requires file or URL
    await expect(
      catalog.createProduct({
        actorUserId: ownerAId,
        storeSlug: storeASlug,
        title: "Guía Editorial PDF",
        productKind: "DIGITAL",
        status: "ACTIVE",
        trackInventory: false,
        allowBackorder: true,
        optionDefinitions: [],
        images: [],
        variants: [
          {
            title: "Licencia Individual",
            sku: "DIG-001",
            optionValues: {},
            priceMinor: 95000,
            compareAtPriceMinor: null,
            stockOnHand: 0,
          },
        ],
      }),
    ).rejects.toThrow(DigitalDeliverableRequiredError);

    // CB-01: archiving instead of deleting when historical orders exist
    await db
      .update(catalogProducts)
      .set({ hasHistoricalOrders: true })
      .where(eq(catalogProducts.id, firstProductId));

    const archiveResult = await catalog.deleteOrArchiveProduct({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      productId: firstProductId,
    });
    expect(archiveResult.action).toBe("ARCHIVED");
    const archived = await catalog.getProductDetail({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      productId: firstProductId,
    });
    expect(archived.status).toBe("ARCHIVED");
  });

  it("blocks negative stock adjustments, records immutable Kardex movements, emits low-stock notification, and verifies Free plan product cap", async () => {
    const catalog = new CatalogService(db);
    const inventory = new InventoryService(db);
    const notifications = new MerchantNotificationService(db);

    const matrix = buildVariantMatrixFromOptions({
      baseSkuPrefix: "MONOLITO",
      basePriceMinor: 12000000,
      baseCompareAtPriceMinor: null,
      baseStockOnHand: 8,
      lowStockThreshold: 5,
      axes: [
        { name: "Color", values: ["Carbón", "Arena"] },
        { name: "Talla", values: ["M", "L"] },
      ],
    });
    expect(matrix.variants).toHaveLength(4);

    const created = await catalog.createProduct({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      title: "Chaqueta Monolito",
      productKind: "PHYSICAL",
      status: "ACTIVE",
      trackInventory: true,
      allowBackorder: false,
      optionDefinitions: matrix.axes,
      images: [],
      variants: matrix.variants,
    });

    const targetVariant = created.variants[0];

    await expect(
      inventory.adjustStock({
        actorUserId: ownerAId,
        storeSlug: storeASlug,
        variantId: targetVariant.id,
        mode: "DELTA",
        quantity: -20,
        reason: "DAMAGE_LOSS",
      }),
    ).rejects.toThrow(NegativeStockNotAllowedError);

    // Drop stock from 8 -> 3 crossing threshold 5 => triggers INVENTORY notification
    const movement = await inventory.adjustStock({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      variantId: targetVariant.id,
      mode: "DELTA",
      quantity: -5,
      reason: "DAMAGE_LOSS",
      note: "Merma en exhibición",
    });
    expect(movement.previousStock).toBe(8);
    expect(movement.newStock).toBe(3);

    const history = await inventory.listMovementsForVariant({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      variantId: targetVariant.id,
    });
    expect(history).toHaveLength(2); // INITIAL_SEED + DAMAGE_LOSS

    const feed = await notifications.listForStore({
      actorUserId: ownerAId,
      storeSlug: storeASlug,
      filter: "INVENTORY",
    });
    expect(feed.items.some((n) => n.title.includes(targetVariant.sku))).toBe(true);

    // Reject spoofed SVG upload at magic-byte guard
    expect(() =>
      inspectAssetBinary({
        scope: "product-image",
        originalName: "xss.svg",
        declaredMimeType: "image/svg+xml",
        bytes: Buffer.from("<svg><script>alert(1)</script></svg>"),
      }),
    ).toThrow(UnsafeAssetUploadError);

    // Verify Free plan 25-product cap check
    expect(
      canCreateAdditionalProduct({
        planTier: "FREE",
        currentNonArchivedCount: 25,
      }).allowed,
    ).toBe(false);

    // Force quota check on store B by creating 24 more products or testing error class directly
    for (let i = 1; i <= 24; i++) {
      await catalog.createProduct({
        actorUserId: ownerBId,
        storeSlug: storeBSlug,
        title: `Pieza Cupo ${i}`,
        productKind: "PHYSICAL",
        status: "DRAFT",
        trackInventory: true,
        allowBackorder: false,
        optionDefinitions: [],
        images: [],
        variants: [
          {
            title: "Estándar",
            sku: `CUPO-${i}`,
            optionValues: {},
            priceMinor: 10000,
            compareAtPriceMinor: null,
            stockOnHand: 1,
          },
        ],
      });
    }

    await expect(
      catalog.createProduct({
        actorUserId: ownerBId,
        storeSlug: storeBSlug,
        title: "Producto 26 Bloqueado",
        productKind: "PHYSICAL",
        status: "DRAFT",
        trackInventory: true,
        allowBackorder: false,
        optionDefinitions: [],
        images: [],
        variants: [
          {
            title: "Estándar",
            sku: "CUPO-26",
            optionValues: {},
            priceMinor: 10000,
            compareAtPriceMinor: null,
            stockOnHand: 1,
          },
        ],
      }),
    ).rejects.toThrow(PlanProductLimitReachedError);

    // Verify 20-piece demo catalog seeder & idempotency on a clean tenant
    const regC = await new AuthService(db).register({
      email: "owner-c-demo@obsidian.test",
      password: "PasswordSegura#2026",
      fullName: "Owner C Demo",
    });
    const storeC = await new OnboardingService(db).completeOnboarding(regC.user.id, {
      companyName: "Estudio Demo SAS",
      storeName: "Estudio Demo",
      countryCode: "US",
      defaultCurrencyCode: "USD",
      timezone: "America/New_York",
      businessType: "Marca propia / D2C",
      commercialCategory: "Diseño",
      productFocus: "HYBRID",
      themeTemplateId: "obsidian-monolith",
      paymentMethods: ["stripe"],
      shippingMethods: ["national-flat"],
    });

    const firstSeed = await seedDemoCatalogForStore({
      db,
      actorUserId: regC.user.id,
      storeSlug: storeC.store.slug,
    });
    expect(firstSeed.categoriesCreated).toBe(6);
    expect(firstSeed.productsCreated).toBe(20);

    const secondSeed = await seedDemoCatalogForStore({
      db,
      actorUserId: regC.user.id,
      storeSlug: storeC.store.slug,
    });
    expect(secondSeed.productsCreated).toBe(0);
    expect(secondSeed.skippedExisting).toBe(20);
  });
});
