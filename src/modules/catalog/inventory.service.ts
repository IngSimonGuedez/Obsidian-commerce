import { and, desc, eq } from "drizzle-orm";
import { AuditService } from "@/modules/platform-ops/audit.service";
import { MerchantNotificationService } from "@/modules/platform-ops/notifications.service";
import { requireAuthorizedStoreMembership } from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  catalogProductVariants,
  catalogProducts,
  inventoryMovements,
  type InventoryMovementReason,
  type ProductKind,
  type ProductStatus,
} from "@/shared/db/schema";
import {
  DomainError,
  NegativeStockNotAllowedError,
  ResourceNotFoundError,
} from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export type InventoryStockFilter = "ALL" | "LOW_STOCK" | "OUT_OF_STOCK";

export interface InventoryLedgerItem {
  readonly variantId: string;
  readonly productId: string;
  readonly productTitle: string;
  readonly productKind: ProductKind;
  readonly productStatus: ProductStatus;
  readonly variantTitle: string;
  readonly sku: string;
  readonly stockOnHand: number;
  readonly lowStockThreshold: number;
  readonly trackInventory: boolean;
  readonly allowBackorder: boolean;
  readonly isLowStock: boolean;
  readonly isOutOfStock: boolean;
  readonly formattedPrice: string;
}

export interface InventoryMovementRecord {
  readonly id: string;
  readonly variantId: string;
  readonly sku: string;
  readonly productTitle: string;
  readonly reason: InventoryMovementReason;
  readonly deltaQuantity: number;
  readonly previousStock: number;
  readonly newStock: number;
  readonly note: string | null;
  readonly createdAt: Date;
}

/**
 * Multi-tenant Transactional Inventory & Immutable Kardex Service (`#037`).
 * Automatically emits `INVENTORY` alerts into `merchant_notifications` on low-stock threshold crossing.
 */
export class InventoryService {
  private readonly db: DatabaseClient;
  private readonly audit: AuditService;
  private readonly notifications: MerchantNotificationService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.audit = new AuditService(db);
    this.notifications = new MerchantNotificationService(db);
  }

  public async listInventoryForStore(params: {
    actorUserId: string;
    storeSlug: string;
    query?: string;
    filter?: InventoryStockFilter;
  }): Promise<{
    items: InventoryLedgerItem[];
    recentMovements: InventoryMovementRecord[];
    summary: {
      totalSkus: number;
      totalUnits: number;
      lowStockCount: number;
      outOfStockCount: number;
    };
  }> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const [products, variants, movements] = await Promise.all([
      this.db
        .select()
        .from(catalogProducts)
        .where(eq(catalogProducts.storeId, store.id)),
      this.db
        .select()
        .from(catalogProductVariants)
        .where(eq(catalogProductVariants.storeId, store.id)),
      this.db
        .select()
        .from(inventoryMovements)
        .where(eq(inventoryMovements.storeId, store.id))
        .orderBy(desc(inventoryMovements.createdAt))
        .limit(40),
    ]);

    const productById = new Map(products.map((p) => [p.id, p]));
    const variantById = new Map(variants.map((v) => [v.id, v]));

    const allItems: InventoryLedgerItem[] = variants
      .map((v) => {
        const product = productById.get(v.productId);
        if (!product) return null;
        const isOutOfStock = product.trackInventory && v.stockOnHand <= 0;
        const isLowStock =
          product.trackInventory &&
          v.stockOnHand > 0 &&
          v.stockOnHand <= v.lowStockThreshold;

        return {
          variantId: v.id,
          productId: product.id,
          productTitle: product.title,
          productKind: product.productKind,
          productStatus: product.status,
          variantTitle: v.title,
          sku: v.sku,
          stockOnHand: v.stockOnHand,
          lowStockThreshold: v.lowStockThreshold,
          trackInventory: product.trackInventory,
          allowBackorder: product.allowBackorder,
          isLowStock,
          isOutOfStock,
          formattedPrice: Money.fromMinor(
            v.priceMinor,
            store.defaultCurrencyCode as CurrencyCode,
          ).format("es-419"),
        };
      })
      .filter((row): row is InventoryLedgerItem => row !== null);

    const summary = {
      totalSkus: allItems.length,
      totalUnits: allItems.reduce((sum, r) => sum + r.stockOnHand, 0),
      lowStockCount: allItems.filter((r) => r.isLowStock).length,
      outOfStockCount: allItems.filter((r) => r.isOutOfStock).length,
    };

    const q = params.query?.trim().toLowerCase() ?? "";
    const filter = params.filter ?? "ALL";

    const filteredItems = allItems.filter((item) => {
      if (filter === "LOW_STOCK" && !item.isLowStock) return false;
      if (filter === "OUT_OF_STOCK" && !item.isOutOfStock) return false;
      if (!q) return true;
      return (
        item.sku.toLowerCase().includes(q) ||
        item.productTitle.toLowerCase().includes(q) ||
        item.variantTitle.toLowerCase().includes(q)
      );
    });

    const recentMovements: InventoryMovementRecord[] = movements.map((m) => ({
      id: m.id,
      variantId: m.variantId,
      sku: variantById.get(m.variantId)?.sku ?? "SKU",
      productTitle: productById.get(m.productId)?.title ?? "Producto",
      reason: m.reason,
      deltaQuantity: m.deltaQuantity,
      previousStock: m.previousStock,
      newStock: m.newStock,
      note: m.note,
      createdAt: m.createdAt,
    }));

    return {
      items: filteredItems,
      recentMovements,
      summary,
    };
  }

  public async listMovementsForVariant(params: {
    actorUserId: string;
    storeSlug: string;
    variantId: string;
  }): Promise<InventoryMovementRecord[]> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const [variant] = await this.db
      .select()
      .from(catalogProductVariants)
      .where(
        and(
          eq(catalogProductVariants.id, params.variantId),
          eq(catalogProductVariants.storeId, store.id),
        ),
      );
    if (!variant) {
      throw new ResourceNotFoundError("La variante de inventario");
    }

    const [product] = await this.db
      .select({ title: catalogProducts.title })
      .from(catalogProducts)
      .where(
        and(
          eq(catalogProducts.id, variant.productId),
          eq(catalogProducts.storeId, store.id),
        ),
      );

    const rows = await this.db
      .select()
      .from(inventoryMovements)
      .where(
        and(
          eq(inventoryMovements.variantId, variant.id),
          eq(inventoryMovements.storeId, store.id),
        ),
      )
      .orderBy(desc(inventoryMovements.createdAt))
      .limit(50);

    return rows.map((m) => ({
      id: m.id,
      variantId: m.variantId,
      sku: variant.sku,
      productTitle: product?.title ?? "Producto",
      reason: m.reason,
      deltaQuantity: m.deltaQuantity,
      previousStock: m.previousStock,
      newStock: m.newStock,
      note: m.note,
      createdAt: m.createdAt,
    }));
  }

  public async adjustStock(params: {
    actorUserId: string;
    storeSlug: string;
    variantId: string;
    mode: "DELTA" | "ABSOLUTE_SET";
    quantity: number;
    reason: InventoryMovementReason;
    note?: string | null;
  }): Promise<InventoryMovementRecord> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    if (!Number.isInteger(params.quantity)) {
      throw new DomainError(
        "INVALID_STOCK_QUANTITY",
        "La cantidad de inventario debe ser un número entero.",
        400,
      );
    }

    if (params.mode === "DELTA" && params.quantity === 0) {
      throw new DomainError(
        "ZERO_STOCK_DELTA",
        "Un ajuste relativo no puede tener variación de 0 unidades.",
        400,
      );
    }

    if (params.mode === "ABSOLUTE_SET" && params.quantity < 0) {
      throw new DomainError(
        "INVALID_ABSOLUTE_STOCK",
        "El conteo absoluto de inventario debe ser >= 0.",
        400,
      );
    }

    const result = await this.db.transaction(async (tx) => {
      const [variant] = await tx
        .select()
        .from(catalogProductVariants)
        .where(
          and(
            eq(catalogProductVariants.id, params.variantId),
            eq(catalogProductVariants.storeId, store.id),
          ),
        );
      if (!variant) {
        throw new ResourceNotFoundError("La variante de inventario");
      }

      const [product] = await tx
        .select()
        .from(catalogProducts)
        .where(
          and(
            eq(catalogProducts.id, variant.productId),
            eq(catalogProducts.storeId, store.id),
          ),
        );
      if (!product) {
        throw new ResourceNotFoundError("El producto");
      }

      const previousStock = variant.stockOnHand;
      const newStock =
        params.mode === "DELTA"
          ? previousStock + params.quantity
          : params.quantity;
      const deltaQuantity = newStock - previousStock;

      if (product.trackInventory && !product.allowBackorder && newStock < 0) {
        throw new NegativeStockNotAllowedError(variant.sku, previousStock);
      }

      await tx
        .update(catalogProductVariants)
        .set({
          stockOnHand: newStock,
          updatedAt: nowUtc(),
        })
        .where(
          and(
            eq(catalogProductVariants.id, variant.id),
            eq(catalogProductVariants.storeId, store.id),
          ),
        );

      const [movement] = await tx
        .insert(inventoryMovements)
        .values({
          storeId: store.id,
          productId: product.id,
          variantId: variant.id,
          actorUserId: params.actorUserId,
          reason: params.reason,
          deltaQuantity,
          previousStock,
          newStock,
          note: params.note?.trim() || null,
        })
        .returning();

      return {
        movement,
        variant,
        product,
        crossedLowThreshold:
          product.trackInventory &&
          newStock <= variant.lowStockThreshold &&
          previousStock > variant.lowStockThreshold,
      };
    });

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "catalog.inventory_adjusted",
      entityType: "catalog_variant",
      entityId: result.variant.id,
      metadata: {
        sku: result.variant.sku,
        previousStock: result.movement.previousStock,
        newStock: result.movement.newStock,
        reason: result.movement.reason,
      },
    });

    if (result.crossedLowThreshold) {
      await this.notifications.emitForStore({
        storeId: store.id,
        category: "INVENTORY",
        title: `Stock bajo en ${result.product.title} (${result.variant.sku})`,
        body: `Quedan ${result.movement.newStock} unidades disponibles (umbral configurado: ${result.variant.lowStockThreshold}).`,
        actionHref: `/stores/${store.slug}/inventory`,
      });
    }

    return {
      id: result.movement.id,
      variantId: result.variant.id,
      sku: result.variant.sku,
      productTitle: result.product.title,
      reason: result.movement.reason,
      deltaQuantity: result.movement.deltaQuantity,
      previousStock: result.movement.previousStock,
      newStock: result.movement.newStock,
      note: result.movement.note,
      createdAt: result.movement.createdAt,
    };
  }
}
