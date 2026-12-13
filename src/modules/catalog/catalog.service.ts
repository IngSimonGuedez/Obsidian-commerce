import { and, asc, desc, eq, ne } from "drizzle-orm";
import {
  canCreateAdditionalProduct,
  resolvePlanEntitlements,
} from "@/modules/billing/plan-entitlements";
import {
  MAX_IMAGES_PER_PRODUCT,
  MAX_PRODUCT_OPTION_AXES,
  MAX_VARIANTS_PER_PRODUCT,
  normalizeOptionAxes,
  slugifyCatalogText,
} from "@/modules/catalog/variant-matrix";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  catalogCategories,
  catalogProductImages,
  catalogProductVariants,
  catalogProducts,
  inventoryMovements,
  type CatalogProductOptionAxis,
  type ProductKind,
  type ProductStatus,
  type SaasPlanTier,
} from "@/shared/db/schema";
import {
  DigitalDeliverableRequiredError,
  DomainError,
  DuplicateSkuError,
  InvalidCompareAtPriceError,
  PlanProductLimitReachedError,
  ResourceNotFoundError,
} from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export interface ProductImageInput {
  readonly url: string;
  readonly storageKey?: string | null;
  readonly altText?: string;
}

export interface ProductVariantInput {
  readonly id?: string;
  readonly title: string;
  readonly sku: string;
  readonly optionValues: Record<string, string>;
  readonly priceMinor: number;
  readonly compareAtPriceMinor: number | null;
  readonly stockOnHand: number;
  readonly lowStockThreshold?: number;
  readonly weightGrams?: number | null;
  readonly isDefault?: boolean;
}

export interface SaveCatalogProductInput {
  readonly title: string;
  readonly slug?: string | null;
  readonly subtitle?: string | null;
  readonly description?: string;
  readonly brandName?: string | null;
  readonly categoryId?: string | null;
  readonly productKind: ProductKind;
  readonly status: ProductStatus;
  readonly trackInventory: boolean;
  readonly allowBackorder: boolean;
  readonly optionDefinitions: readonly CatalogProductOptionAxis[];
  readonly digitalAssetKey?: string | null;
  readonly digitalExternalUrl?: string | null;
  readonly digitalDownloadLimit?: number | null;
  readonly images: readonly ProductImageInput[];
  readonly variants: readonly ProductVariantInput[];
}

export interface CatalogVariantView {
  readonly id: string;
  readonly productId: string;
  readonly title: string;
  readonly sku: string;
  readonly optionValues: Record<string, string>;
  readonly priceMinor: number;
  readonly formattedPrice: string;
  readonly compareAtPriceMinor: number | null;
  readonly formattedCompareAtPrice: string | null;
  readonly stockOnHand: number;
  readonly lowStockThreshold: number;
  readonly weightGrams: number | null;
  readonly isDefault: boolean;
}

export interface CatalogImageView {
  readonly id: string;
  readonly url: string;
  readonly storageKey: string | null;
  readonly altText: string;
  readonly sortOrder: number;
}

export interface CatalogProductSummary {
  readonly id: string;
  readonly storeId: string;
  readonly categoryId: string | null;
  readonly categoryName: string | null;
  readonly title: string;
  readonly slug: string;
  readonly subtitle: string | null;
  readonly brandName: string | null;
  readonly productKind: ProductKind;
  readonly status: ProductStatus;
  readonly trackInventory: boolean;
  readonly allowBackorder: boolean;
  readonly hasHistoricalOrders: boolean;
  readonly leadImageUrl: string | null;
  readonly leadSku: string;
  readonly minPriceMinor: number;
  readonly formattedMinPrice: string;
  readonly totalStockOnHand: number;
  readonly variantCount: number;
  readonly updatedAt: Date;
}

export interface CatalogProductDetail {
  readonly id: string;
  readonly storeId: string;
  readonly categoryId: string | null;
  readonly categoryName: string | null;
  readonly title: string;
  readonly slug: string;
  readonly subtitle: string | null;
  readonly description: string;
  readonly brandName: string | null;
  readonly productKind: ProductKind;
  readonly status: ProductStatus;
  readonly trackInventory: boolean;
  readonly allowBackorder: boolean;
  readonly hasHistoricalOrders: boolean;
  readonly optionDefinitions: CatalogProductOptionAxis[];
  readonly digitalAssetKey: string | null;
  readonly digitalExternalUrl: string | null;
  readonly digitalDownloadLimit: number | null;
  readonly currencyCode: CurrencyCode;
  readonly images: CatalogImageView[];
  readonly variants: CatalogVariantView[];
  readonly updatedAt: Date;
}

export interface CatalogPlanUsageSummary {
  readonly planTier: SaasPlanTier;
  readonly usedProducts: number;
  readonly maxProducts: number | null;
  readonly canCreateMore: boolean;
}

/**
 * Multi-tenant Catalog Product, Gallery & Variant Matrix Service (`#031`–`#033`, `#036`).
 */
export class CatalogService {
  private readonly db: DatabaseClient;
  private readonly audit: AuditService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.audit = new AuditService(db);
  }

  public async listProductsForStore(params: {
    actorUserId: string;
    storeSlug: string;
    query?: string;
    status?: ProductStatus | "ALL";
    kind?: ProductKind | "ALL";
    categoryId?: string | "ALL";
  }): Promise<{
    products: CatalogProductSummary[];
    planUsage: CatalogPlanUsageSummary;
    currencyCode: CurrencyCode;
  }> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const [productRows, categoryRows, imageRows, variantRows] = await Promise.all([
      this.db
        .select()
        .from(catalogProducts)
        .where(eq(catalogProducts.storeId, store.id))
        .orderBy(desc(catalogProducts.updatedAt)),
      this.db
        .select()
        .from(catalogCategories)
        .where(eq(catalogCategories.storeId, store.id)),
      this.db
        .select()
        .from(catalogProductImages)
        .where(eq(catalogProductImages.storeId, store.id))
        .orderBy(asc(catalogProductImages.sortOrder)),
      this.db
        .select()
        .from(catalogProductVariants)
        .where(eq(catalogProductVariants.storeId, store.id))
        .orderBy(desc(catalogProductVariants.isDefault), asc(catalogProductVariants.createdAt)),
    ]);

    const categoryNameMap = new Map(categoryRows.map((c) => [c.id, c.name]));
    const leadImageByProduct = new Map<string, string>();
    for (const img of imageRows) {
      if (!leadImageByProduct.has(img.productId)) {
        leadImageByProduct.set(img.productId, img.url);
      }
    }

    const variantsByProduct = new Map<
      string,
      Array<typeof catalogProductVariants.$inferSelect>
    >();
    for (const v of variantRows) {
      const bucket = variantsByProduct.get(v.productId) ?? [];
      bucket.push(v);
      variantsByProduct.set(v.productId, bucket);
    }

    const nonArchivedCount = productRows.filter((p) => p.status !== "ARCHIVED").length;
    const quota = canCreateAdditionalProduct({
      planTier: store.planTier,
      currentNonArchivedCount: nonArchivedCount,
    });

    const normalizedQuery = params.query?.trim().toLowerCase() ?? "";

    const summaries: CatalogProductSummary[] = productRows
      .filter((p) => {
        if (params.status && params.status !== "ALL" && p.status !== params.status) {
          return false;
        }
        if (params.kind && params.kind !== "ALL" && p.productKind !== params.kind) {
          return false;
        }
        if (
          params.categoryId &&
          params.categoryId !== "ALL" &&
          p.categoryId !== params.categoryId
        ) {
          return false;
        }
        if (!normalizedQuery) return true;

        const pVariants = variantsByProduct.get(p.id) ?? [];
        const matchesProduct =
          p.title.toLowerCase().includes(normalizedQuery) ||
          p.slug.toLowerCase().includes(normalizedQuery) ||
          (p.brandName ?? "").toLowerCase().includes(normalizedQuery);
        const matchesSku = pVariants.some((v) =>
          v.sku.toLowerCase().includes(normalizedQuery),
        );
        return matchesProduct || matchesSku;
      })
      .map((p) => {
        const pVariants = variantsByProduct.get(p.id) ?? [];
        const minPriceMinor = pVariants.length
          ? Math.min(...pVariants.map((v) => v.priceMinor))
          : 0;
        const totalStockOnHand = pVariants.reduce(
          (acc, v) => acc + v.stockOnHand,
          0,
        );
        const leadSku = pVariants[0]?.sku ?? "SIN-SKU";

        return {
          id: p.id,
          storeId: p.storeId,
          categoryId: p.categoryId,
          categoryName: p.categoryId ? (categoryNameMap.get(p.categoryId) ?? null) : null,
          title: p.title,
          slug: p.slug,
          subtitle: p.subtitle,
          brandName: p.brandName,
          productKind: p.productKind,
          status: p.status,
          trackInventory: p.trackInventory,
          allowBackorder: p.allowBackorder,
          hasHistoricalOrders: p.hasHistoricalOrders,
          leadImageUrl: leadImageByProduct.get(p.id) ?? null,
          leadSku,
          minPriceMinor,
          formattedMinPrice: Money.fromMinor(
            minPriceMinor,
            store.defaultCurrencyCode as CurrencyCode,
          ).format("es-419"),
          totalStockOnHand,
          variantCount: pVariants.length,
          updatedAt: p.updatedAt,
        };
      });

    const currencyCode = store.defaultCurrencyCode as CurrencyCode;

    return {
      products: summaries,
      planUsage: {
        planTier: store.planTier,
        usedProducts: nonArchivedCount,
        maxProducts: quota.maxProducts,
        canCreateMore: quota.allowed,
      },
      currencyCode,
    };
  }

  public async getProductDetail(params: {
    actorUserId: string;
    storeSlug: string;
    productId: string;
  }): Promise<CatalogProductDetail> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const [product] = await this.db
      .select()
      .from(catalogProducts)
      .where(
        and(
          eq(catalogProducts.id, params.productId),
          eq(catalogProducts.storeId, store.id),
        ),
      );

    if (!product) {
      throw new ResourceNotFoundError("El producto");
    }

    const [images, variants, category] = await Promise.all([
      this.db
        .select()
        .from(catalogProductImages)
        .where(
          and(
            eq(catalogProductImages.productId, product.id),
            eq(catalogProductImages.storeId, store.id),
          ),
        )
        .orderBy(asc(catalogProductImages.sortOrder)),
      this.db
        .select()
        .from(catalogProductVariants)
        .where(
          and(
            eq(catalogProductVariants.productId, product.id),
            eq(catalogProductVariants.storeId, store.id),
          ),
        )
        .orderBy(desc(catalogProductVariants.isDefault), asc(catalogProductVariants.createdAt)),
      product.categoryId
        ? this.db
            .select({ name: catalogCategories.name })
            .from(catalogCategories)
            .where(
              and(
                eq(catalogCategories.id, product.categoryId),
                eq(catalogCategories.storeId, store.id),
              ),
            )
        : Promise.resolve([]),
    ]);

    return {
      id: product.id,
      storeId: product.storeId,
      categoryId: product.categoryId,
      categoryName: category[0]?.name ?? null,
      title: product.title,
      slug: product.slug,
      subtitle: product.subtitle,
      description: product.description,
      brandName: product.brandName,
      productKind: product.productKind,
      status: product.status,
      trackInventory: product.trackInventory,
      allowBackorder: product.allowBackorder,
      hasHistoricalOrders: product.hasHistoricalOrders,
      optionDefinitions: product.optionDefinitions,
      digitalAssetKey: product.digitalAssetKey,
      digitalExternalUrl: product.digitalExternalUrl,
      digitalDownloadLimit: product.digitalDownloadLimit,
      currencyCode: store.defaultCurrencyCode as CurrencyCode,
      images: images.map((img) => ({
        id: img.id,
        url: img.url,
        storageKey: img.storageKey,
        altText: img.altText,
        sortOrder: img.sortOrder,
      })),
      variants: variants.map((v) => ({
        id: v.id,
        productId: v.productId,
        title: v.title,
        sku: v.sku,
        optionValues: v.optionValues,
        priceMinor: v.priceMinor,
        formattedPrice: Money.fromMinor(
          v.priceMinor,
          store.defaultCurrencyCode as CurrencyCode,
        ).format("es-419"),
        compareAtPriceMinor: v.compareAtPriceMinor,
        formattedCompareAtPrice:
          v.compareAtPriceMinor !== null
            ? Money.fromMinor(
                v.compareAtPriceMinor,
                store.defaultCurrencyCode as CurrencyCode,
              ).format("es-419")
            : null,
        stockOnHand: v.stockOnHand,
        lowStockThreshold: v.lowStockThreshold,
        weightGrams: v.weightGrams,
        isDefault: v.isDefault,
      })),
      updatedAt: product.updatedAt,
    };
  }

  public async createProduct(
    params: {
      actorUserId: string;
      storeSlug: string;
    } & SaveCatalogProductInput,
  ): Promise<CatalogProductDetail> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const existingStoreProducts = await this.db
      .select({ id: catalogProducts.id, status: catalogProducts.status })
      .from(catalogProducts)
      .where(eq(catalogProducts.storeId, store.id));

    const nonArchivedCount = existingStoreProducts.filter(
      (p) => p.status !== "ARCHIVED",
    ).length;

    const quota = canCreateAdditionalProduct({
      planTier: store.planTier,
      currentNonArchivedCount: nonArchivedCount,
    });
    if (params.status !== "ARCHIVED" && !quota.allowed && quota.maxProducts !== null) {
      throw new PlanProductLimitReachedError(store.planTier, quota.maxProducts);
    }

    const validated = await this.validateAndNormalizePayload(store.id, store.planTier, params);
    const slug = await this.allocateUniqueProductSlug(
      store.id,
      params.slug?.trim() || validated.title,
    );

    const createdProductId = await this.db.transaction(async (tx) => {
      const [insertedProduct] = await tx
        .insert(catalogProducts)
        .values({
          storeId: store.id,
          categoryId: validated.categoryId,
          title: validated.title,
          slug,
          subtitle: validated.subtitle,
          description: validated.description,
          brandName: validated.brandName,
          productKind: validated.productKind,
          status: validated.status,
          trackInventory: validated.trackInventory,
          allowBackorder: validated.allowBackorder,
          optionDefinitions: validated.optionDefinitions,
          digitalAssetKey: validated.digitalAssetKey,
          digitalExternalUrl: validated.digitalExternalUrl,
          digitalDownloadLimit: validated.digitalDownloadLimit,
        })
        .returning();

      if (validated.images.length > 0) {
        await tx.insert(catalogProductImages).values(
          validated.images.map((img, idx) => ({
            productId: insertedProduct.id,
            storeId: store.id,
            url: img.url,
            storageKey: img.storageKey ?? null,
            altText: img.altText ?? "",
            sortOrder: idx,
          })),
        );
      }

      const insertedVariants = await tx
        .insert(catalogProductVariants)
        .values(
          validated.variants.map((v, idx) => ({
            productId: insertedProduct.id,
            storeId: store.id,
            title: v.title,
            sku: v.sku,
            optionValues: v.optionValues,
            priceMinor: v.priceMinor,
            compareAtPriceMinor: v.compareAtPriceMinor,
            stockOnHand: v.stockOnHand,
            lowStockThreshold: v.lowStockThreshold,
            weightGrams: v.weightGrams,
            isDefault: idx === 0,
          })),
        )
        .returning();

      const seedMovements = insertedVariants
        .filter((v) => v.stockOnHand !== 0)
        .map((v) => ({
          storeId: store.id,
          productId: insertedProduct.id,
          variantId: v.id,
          actorUserId: params.actorUserId,
          reason: "INITIAL_SEED" as const,
          deltaQuantity: v.stockOnHand,
          previousStock: 0,
          newStock: v.stockOnHand,
          note: "Inventario inicial al crear el producto",
        }));

      if (seedMovements.length > 0) {
        await tx.insert(inventoryMovements).values(seedMovements);
      }

      return insertedProduct.id;
    });

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "catalog.product_created",
      entityType: "catalog_product",
      entityId: createdProductId,
      metadata: {
        slug,
        kind: validated.productKind,
        variantCount: validated.variants.length,
      },
    });

    return this.getProductDetail({
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
      productId: createdProductId,
    });
  }

  public async updateProduct(
    params: {
      actorUserId: string;
      storeSlug: string;
      productId: string;
    } & SaveCatalogProductInput,
  ): Promise<CatalogProductDetail> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const [existing] = await this.db
      .select()
      .from(catalogProducts)
      .where(
        and(
          eq(catalogProducts.id, params.productId),
          eq(catalogProducts.storeId, store.id),
        ),
      );
    if (!existing) {
      throw new ResourceNotFoundError("El producto");
    }

    const validated = await this.validateAndNormalizePayload(
      store.id,
      store.planTier,
      params,
      existing.id,
    );
    const slug = await this.allocateUniqueProductSlug(
      store.id,
      params.slug?.trim() || validated.title,
      existing.id,
    );

    await this.db.transaction(async (tx) => {
      await tx
        .update(catalogProducts)
        .set({
          categoryId: validated.categoryId,
          title: validated.title,
          slug,
          subtitle: validated.subtitle,
          description: validated.description,
          brandName: validated.brandName,
          productKind: validated.productKind,
          status: validated.status,
          trackInventory: validated.trackInventory,
          allowBackorder: validated.allowBackorder,
          optionDefinitions: validated.optionDefinitions,
          digitalAssetKey: validated.digitalAssetKey,
          digitalExternalUrl: validated.digitalExternalUrl,
          digitalDownloadLimit: validated.digitalDownloadLimit,
          updatedAt: nowUtc(),
        })
        .where(
          and(
            eq(catalogProducts.id, existing.id),
            eq(catalogProducts.storeId, store.id),
          ),
        );

      await tx
        .delete(catalogProductImages)
        .where(
          and(
            eq(catalogProductImages.productId, existing.id),
            eq(catalogProductImages.storeId, store.id),
          ),
        );

      if (validated.images.length > 0) {
        await tx.insert(catalogProductImages).values(
          validated.images.map((img, idx) => ({
            productId: existing.id,
            storeId: store.id,
            url: img.url,
            storageKey: img.storageKey ?? null,
            altText: img.altText ?? "",
            sortOrder: idx,
          })),
        );
      }

      const currentVariants = await tx
        .select()
        .from(catalogProductVariants)
        .where(
          and(
            eq(catalogProductVariants.productId, existing.id),
            eq(catalogProductVariants.storeId, store.id),
          ),
        );
      const currentById = new Map(currentVariants.map((v) => [v.id, v]));
      const keptIds = new Set<string>();

      for (let idx = 0; idx < validated.variants.length; idx++) {
        const v = validated.variants[idx];
        const prev = v.id ? currentById.get(v.id) : undefined;

        if (prev) {
          keptIds.add(prev.id);
          await tx
            .update(catalogProductVariants)
            .set({
              title: v.title,
              sku: v.sku,
              optionValues: v.optionValues,
              priceMinor: v.priceMinor,
              compareAtPriceMinor: v.compareAtPriceMinor,
              stockOnHand: v.stockOnHand,
              lowStockThreshold: v.lowStockThreshold,
              weightGrams: v.weightGrams,
              isDefault: idx === 0,
              updatedAt: nowUtc(),
            })
            .where(
              and(
                eq(catalogProductVariants.id, prev.id),
                eq(catalogProductVariants.storeId, store.id),
              ),
            );

          if (prev.stockOnHand !== v.stockOnHand) {
            await tx.insert(inventoryMovements).values({
              storeId: store.id,
              productId: existing.id,
              variantId: prev.id,
              actorUserId: params.actorUserId,
              reason: "MANUAL_CORRECTION",
              deltaQuantity: v.stockOnHand - prev.stockOnHand,
              previousStock: prev.stockOnHand,
              newStock: v.stockOnHand,
              note: "Ajuste desde editor de producto",
            });
          }
        } else {
          const [insertedVariant] = await tx
            .insert(catalogProductVariants)
            .values({
              productId: existing.id,
              storeId: store.id,
              title: v.title,
              sku: v.sku,
              optionValues: v.optionValues,
              priceMinor: v.priceMinor,
              compareAtPriceMinor: v.compareAtPriceMinor,
              stockOnHand: v.stockOnHand,
              lowStockThreshold: v.lowStockThreshold,
              weightGrams: v.weightGrams,
              isDefault: idx === 0,
            })
            .returning();

          if (insertedVariant.stockOnHand !== 0) {
            await tx.insert(inventoryMovements).values({
              storeId: store.id,
              productId: existing.id,
              variantId: insertedVariant.id,
              actorUserId: params.actorUserId,
              reason: "INITIAL_SEED",
              deltaQuantity: insertedVariant.stockOnHand,
              previousStock: 0,
              newStock: insertedVariant.stockOnHand,
              note: "Variante añadida con stock inicial",
            });
          }
        }
      }

      for (const oldVariant of currentVariants) {
        if (!keptIds.has(oldVariant.id)) {
          await tx
            .delete(catalogProductVariants)
            .where(
              and(
                eq(catalogProductVariants.id, oldVariant.id),
                eq(catalogProductVariants.storeId, store.id),
              ),
            );
        }
      }
    });

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "catalog.product_updated",
      entityType: "catalog_product",
      entityId: existing.id,
      metadata: {
        slug,
        status: validated.status,
        variantCount: validated.variants.length,
      },
    });

    return this.getProductDetail({
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
      productId: existing.id,
    });
  }

  /**
   * Implements `CB-01`: physically deletes only if the product has no historical orders;
   * otherwise archives the product (`status = 'ARCHIVED'`) preserving order history intact.
   */
  public async deleteOrArchiveProduct(params: {
    actorUserId: string;
    storeSlug: string;
    productId: string;
  }): Promise<{ action: "DELETED" | "ARCHIVED"; productId: string }> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const [product] = await this.db
      .select()
      .from(catalogProducts)
      .where(
        and(
          eq(catalogProducts.id, params.productId),
          eq(catalogProducts.storeId, store.id),
        ),
      );

    if (!product) {
      throw new ResourceNotFoundError("El producto");
    }

    if (product.hasHistoricalOrders) {
      await this.db
        .update(catalogProducts)
        .set({ status: "ARCHIVED", updatedAt: nowUtc() })
        .where(
          and(
            eq(catalogProducts.id, product.id),
            eq(catalogProducts.storeId, store.id),
          ),
        );

      await this.audit.record({
        storeId: store.id,
        actorUserId: params.actorUserId,
        action: "catalog.product_archived_for_history",
        entityType: "catalog_product",
        entityId: product.id,
        metadata: { slug: product.slug },
      });

      return { action: "ARCHIVED", productId: product.id };
    }

    await this.db
      .delete(catalogProducts)
      .where(
        and(
          eq(catalogProducts.id, product.id),
          eq(catalogProducts.storeId, store.id),
        ),
      );

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "catalog.product_deleted",
      entityType: "catalog_product",
      entityId: product.id,
      metadata: { slug: product.slug },
    });

    return { action: "DELETED", productId: product.id };
  }

  /**
   * `#031` Fast status toggle (`ACTIVE` <-> `DRAFT` / `ARCHIVED`) from the catalog table
   * enforcing RBAC and `CB-03` digital deliverable requirement before activation.
   */
  public async updateProductStatus(params: {
    actorUserId: string;
    storeSlug: string;
    productId: string;
    status: ProductStatus;
  }): Promise<{ productId: string; status: ProductStatus }> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const [product] = await this.db
      .select()
      .from(catalogProducts)
      .where(
        and(
          eq(catalogProducts.id, params.productId),
          eq(catalogProducts.storeId, store.id),
        ),
      );
    if (!product) {
      throw new ResourceNotFoundError("El producto");
    }

    if (
      params.status === "ACTIVE" &&
      product.productKind === "DIGITAL" &&
      !product.digitalAssetKey &&
      !product.digitalExternalUrl
    ) {
      throw new DigitalDeliverableRequiredError();
    }

    await this.db
      .update(catalogProducts)
      .set({ status: params.status, updatedAt: nowUtc() })
      .where(
        and(
          eq(catalogProducts.id, product.id),
          eq(catalogProducts.storeId, store.id),
        ),
      );

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "catalog.product_status_toggled",
      entityType: "catalog_product",
      entityId: product.id,
      metadata: {
        previousStatus: product.status,
        nextStatus: params.status,
      },
    });

    return { productId: product.id, status: params.status };
  }

  /**
   * Lists every variant across the store for `#036` Variants Matrix & SKU Explorer.
   */
  public async listAllVariantsForStore(params: {
    actorUserId: string;
    storeSlug: string;
    query?: string;
  }): Promise<{
    currencyCode: CurrencyCode;
    variants: Array<{
      id: string;
      productId: string;
      productTitle: string;
      productStatus: ProductStatus;
      variantTitle: string;
      sku: string;
      optionValues: Record<string, string>;
      priceMinor: number;
      formattedPrice: string;
      compareAtPriceMinor: number | null;
      stockOnHand: number;
      lowStockThreshold: number;
      weightGrams: number | null;
      isDefault: boolean;
    }>;
  }> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const [products, variants] = await Promise.all([
      this.db
        .select()
        .from(catalogProducts)
        .where(eq(catalogProducts.storeId, store.id)),
      this.db
        .select()
        .from(catalogProductVariants)
        .where(eq(catalogProductVariants.storeId, store.id))
        .orderBy(asc(catalogProductVariants.sku)),
    ]);

    const productById = new Map(products.map((p) => [p.id, p]));
    const q = params.query?.trim().toLowerCase() ?? "";

    const items = variants
      .map((v) => {
        const p = productById.get(v.productId);
        if (!p) return null;
        return {
          id: v.id,
          productId: p.id,
          productTitle: p.title,
          productStatus: p.status,
          variantTitle: v.title,
          sku: v.sku,
          optionValues: v.optionValues,
          priceMinor: v.priceMinor,
          formattedPrice: Money.fromMinor(
            v.priceMinor,
            store.defaultCurrencyCode as CurrencyCode,
          ).format("es-419"),
          compareAtPriceMinor: v.compareAtPriceMinor,
          stockOnHand: v.stockOnHand,
          lowStockThreshold: v.lowStockThreshold,
          weightGrams: v.weightGrams,
          isDefault: v.isDefault,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)
      .filter((row) => {
        if (!q) return true;
        return (
          row.sku.toLowerCase().includes(q) ||
          row.productTitle.toLowerCase().includes(q) ||
          row.variantTitle.toLowerCase().includes(q)
        );
      });

    return {
      currencyCode: store.defaultCurrencyCode as CurrencyCode,
      variants: items,
    };
  }

  /**
   * Inline variant price/SKU/threshold editor for `#036` Variants Matrix View.
   */
  public async updateVariantInline(params: {
    actorUserId: string;
    storeSlug: string;
    variantId: string;
    sku: string;
    priceMinor: number;
    compareAtPriceMinor: number | null;
    lowStockThreshold: number;
    weightGrams: number | null;
  }) {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const [target] = await this.db
      .select()
      .from(catalogProductVariants)
      .where(
        and(
          eq(catalogProductVariants.id, params.variantId),
          eq(catalogProductVariants.storeId, store.id),
        ),
      );
    if (!target) {
      throw new ResourceNotFoundError("La variante");
    }

    const cleanSku = params.sku.trim().toUpperCase();
    if (cleanSku.length < 2) {
      throw new DomainError("INVALID_SKU", "El código SKU no puede quedar vacío.", 400);
    }

    if (!Number.isInteger(params.priceMinor) || params.priceMinor < 0) {
      throw new DomainError(
        "INVALID_PRICE",
        "El precio debe ser un entero no negativo en unidades menores.",
        400,
      );
    }

    if (
      params.compareAtPriceMinor !== null &&
      params.compareAtPriceMinor <= params.priceMinor
    ) {
      throw new InvalidCompareAtPriceError();
    }

    const collision = await this.db
      .select({ id: catalogProductVariants.id })
      .from(catalogProductVariants)
      .where(
        and(
          eq(catalogProductVariants.storeId, store.id),
          eq(catalogProductVariants.sku, cleanSku),
          ne(catalogProductVariants.id, target.id),
        ),
      );
    if (collision.length > 0) {
      throw new DuplicateSkuError(cleanSku);
    }

    const [updated] = await this.db
      .update(catalogProductVariants)
      .set({
        sku: cleanSku,
        priceMinor: params.priceMinor,
        compareAtPriceMinor: params.compareAtPriceMinor,
        lowStockThreshold: Math.max(0, Math.trunc(params.lowStockThreshold)),
        weightGrams:
          params.weightGrams !== null
            ? Math.max(0, Math.trunc(params.weightGrams))
            : null,
        updatedAt: nowUtc(),
      })
      .where(
        and(
          eq(catalogProductVariants.id, target.id),
          eq(catalogProductVariants.storeId, store.id),
        ),
      )
      .returning();

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "catalog.variant_updated",
      entityType: "catalog_variant",
      entityId: updated.id,
      metadata: { sku: updated.sku, priceMinor: updated.priceMinor },
    });

    return updated;
  }

  private async validateAndNormalizePayload(
    storeId: string,
    planTier: SaasPlanTier,
    input: SaveCatalogProductInput,
    updatingProductId?: string,
  ) {
    const limits = resolvePlanEntitlements(planTier);
    const title = input.title.trim();
    if (title.length < 2) {
      throw new DomainError(
        "INVALID_PRODUCT_TITLE",
        "El título del producto debe tener al menos 2 caracteres.",
        400,
      );
    }

    const categoryId = input.categoryId?.trim() || null;
    if (categoryId) {
      const [cat] = await this.db
        .select({ id: catalogCategories.id })
        .from(catalogCategories)
        .where(
          and(
            eq(catalogCategories.id, categoryId),
            eq(catalogCategories.storeId, storeId),
          ),
        );
      if (!cat) {
        throw new ResourceNotFoundError("La categoría asignada");
      }
    }

    if (input.images.length > Math.min(limits.maxImagesPerProduct, MAX_IMAGES_PER_PRODUCT)) {
      throw new DomainError(
        "MAX_IMAGES_EXCEEDED",
        `Cada producto acepta máximo ${MAX_IMAGES_PER_PRODUCT} imágenes en galería.`,
        400,
      );
    }

    const normalizedOptions = normalizeOptionAxes(input.optionDefinitions);
    if (
      normalizedOptions.length >
      Math.min(limits.maxOptionAxesPerProduct, MAX_PRODUCT_OPTION_AXES)
    ) {
      throw new DomainError(
        "MAX_OPTIONS_EXCEEDED",
        `Un producto admite máximo ${MAX_PRODUCT_OPTION_AXES} ejes de opciones.`,
        400,
      );
    }

    if (
      input.variants.length === 0 ||
      input.variants.length >
        Math.min(limits.maxVariantsPerProduct, MAX_VARIANTS_PER_PRODUCT)
    ) {
      throw new DomainError(
        "INVALID_VARIANT_COUNT",
        `Cada producto debe tener entre 1 y ${MAX_VARIANTS_PER_PRODUCT} variantes.`,
        400,
      );
    }

    const digitalAssetKey = input.digitalAssetKey?.trim() || null;
    const digitalExternalUrl = input.digitalExternalUrl?.trim() || null;

    if (
      input.productKind === "DIGITAL" &&
      input.status === "ACTIVE" &&
      !digitalAssetKey &&
      !digitalExternalUrl
    ) {
      throw new DigitalDeliverableRequiredError();
    }

    if (digitalExternalUrl && !/^https?:\/\//i.test(digitalExternalUrl)) {
      throw new DomainError(
        "INVALID_DIGITAL_URL",
        "La URL de entrega digital debe iniciar con https:// o http://.",
        400,
      );
    }

    const normalizedVariants = [];
    const seenSkusInPayload = new Set<string>();

    for (const rawVariant of input.variants) {
      const sku = rawVariant.sku.trim().toUpperCase();
      if (sku.length < 2) {
        throw new DomainError(
          "INVALID_SKU",
          "Todas las variantes deben definir un código SKU válido.",
          400,
        );
      }
      if (seenSkusInPayload.has(sku)) {
        throw new DuplicateSkuError(sku);
      }
      seenSkusInPayload.add(sku);

      if (!Number.isInteger(rawVariant.priceMinor) || rawVariant.priceMinor < 0) {
        throw new DomainError(
          "INVALID_PRICE",
          `El precio de la variante ${sku} debe ser un entero >= 0.`,
          400,
        );
      }

      if (
        rawVariant.compareAtPriceMinor !== null &&
        rawVariant.compareAtPriceMinor <= rawVariant.priceMinor
      ) {
        throw new InvalidCompareAtPriceError();
      }

      normalizedVariants.push({
        id: rawVariant.id,
        title: rawVariant.title.trim() || "Estándar",
        sku,
        optionValues: rawVariant.optionValues ?? {},
        priceMinor: rawVariant.priceMinor,
        compareAtPriceMinor: rawVariant.compareAtPriceMinor,
        stockOnHand: Math.max(0, Math.trunc(rawVariant.stockOnHand)),
        lowStockThreshold: Math.max(0, Math.trunc(rawVariant.lowStockThreshold ?? 5)),
        weightGrams:
          rawVariant.weightGrams !== undefined && rawVariant.weightGrams !== null
            ? Math.max(0, Math.trunc(rawVariant.weightGrams))
            : null,
      });
    }

    // Check store-level SKU uniqueness against OTHER products in the same tenant
    const storeVariants = await this.db
      .select({
        sku: catalogProductVariants.sku,
        productId: catalogProductVariants.productId,
      })
      .from(catalogProductVariants)
      .where(eq(catalogProductVariants.storeId, storeId));

    for (const existingVar of storeVariants) {
      if (updatingProductId && existingVar.productId === updatingProductId) {
        continue;
      }
      if (seenSkusInPayload.has(existingVar.sku.toUpperCase())) {
        throw new DuplicateSkuError(existingVar.sku);
      }
    }

    const sanitizedImages = input.images
      .map((img) => ({
        url: img.url.trim(),
        storageKey: img.storageKey ?? null,
        altText: (img.altText ?? "").trim(),
      }))
      .filter((img) => img.url.length > 0);

    return {
      title,
      subtitle: input.subtitle?.trim() || null,
      description: (input.description ?? "").trim(),
      brandName: input.brandName?.trim() || null,
      categoryId,
      productKind: input.productKind,
      status: input.status,
      trackInventory: input.productKind === "DIGITAL" ? false : input.trackInventory,
      allowBackorder: input.productKind === "DIGITAL" ? true : input.allowBackorder,
      optionDefinitions: normalizedOptions,
      digitalAssetKey,
      digitalExternalUrl,
      digitalDownloadLimit:
        input.digitalDownloadLimit !== undefined && input.digitalDownloadLimit !== null
          ? Math.max(1, Math.trunc(input.digitalDownloadLimit))
          : null,
      images: sanitizedImages,
      variants: normalizedVariants,
    };
  }

  private async allocateUniqueProductSlug(
    storeId: string,
    rawInput: string,
    excludeProductId?: string,
  ): Promise<string> {
    const base = slugifyCatalogText(rawInput);
    let candidate = base;
    let suffix = 2;

    while (suffix < 100) {
      const existing = await this.db
        .select({ id: catalogProducts.id })
        .from(catalogProducts)
        .where(
          excludeProductId
            ? and(
                eq(catalogProducts.storeId, storeId),
                eq(catalogProducts.slug, candidate),
                ne(catalogProducts.id, excludeProductId),
              )
            : and(
                eq(catalogProducts.storeId, storeId),
                eq(catalogProducts.slug, candidate),
              ),
        );

      if (existing.length === 0) return candidate;
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }

    return `${base}-${Date.now()}`;
  }
}
