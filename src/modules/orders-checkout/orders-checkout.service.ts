import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { seedDemoCatalogForStore } from "@/modules/catalog/catalog-demo-seeder";
import { generateOpaqueToken } from "@/modules/identity/password";
import {
  calculateCheckoutTotals,
  type CheckoutTotalsBreakdown,
} from "@/modules/orders-checkout/checkout-calculator";
import {
  buildDefaultShippingMethodsForCurrency,
  DEFAULT_STORE_PAYMENT_CONFIGS,
  resolvePaymentAdapter,
  type SandboxPaymentOutcome,
} from "@/modules/orders-checkout/payment-adapters";
import type { DatabaseClient } from "@/shared/db/client";
import {
  auditLogs,
  catalogProductImages,
  catalogProducts,
  catalogProductVariants,
  inventoryMovements,
  merchantNotifications,
  storeCustomers,
  storeDailyMetrics,
  storeMemberships,
  storeOrderEvents,
  storeOrderItems,
  storeOrders,
  storePaymentConfigs,
  storePaymentWebhookEvents,
  stores,
  storeSettings,
  storeShippingMethods,
  type OrderFulfillmentStatus,
  type OrderPaymentStatus,
  type PaymentConfigMode,
  type PaymentProviderCode,
  type ProductKind,
  type ShippingAddressSnapshot,
  type ShippingMethodType,
  type StoreMemberRole,
  type StoreOrderStatus,
} from "@/shared/db/schema";
import { DomainError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";

export interface HydratedCheckoutLine {
  readonly variantId: string;
  readonly productId: string;
  readonly productSlug: string;
  readonly productTitle: string;
  readonly variantTitle: string;
  readonly sku: string;
  readonly productKind: ProductKind;
  readonly imageUrl: string | null;
  readonly digitalDeliveryUrl: string | null;
  readonly unitPriceMinor: number;
  readonly unitPriceFormatted: string;
  readonly quantity: number;
  readonly lineTotalMinor: number;
  readonly lineTotalFormatted: string;
  readonly stockOnHand: number;
  readonly trackInventory: boolean;
  readonly allowBackorder: boolean;
}

export interface UnavailableCartItemNotice {
  readonly variantId: string;
  readonly title: string;
  readonly reason: string;
  readonly availableStock: number;
}

export interface PublicCartQuoteResult {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly countryCode: string;
    readonly currencyCode: CurrencyCode;
  };
  readonly lines: readonly HydratedCheckoutLine[];
  readonly unavailableItems: readonly UnavailableCartItemNotice[];
  readonly shippingMethods: ReadonlyArray<{
    readonly id: string;
    readonly code: string;
    readonly name: string;
    readonly description: string;
    readonly methodType: ShippingMethodType;
    readonly flatRateMinor: number;
    readonly flatRateFormatted: string;
    readonly freeOverMinor: number | null;
    readonly freeOverFormatted: string | null;
    readonly estimatedMinDays: number;
    readonly estimatedMaxDays: number;
  }>;
  readonly selectedShippingCode: string | null;
  readonly paymentProviders: ReadonlyArray<{
    readonly provider: PaymentProviderCode;
    readonly mode: PaymentConfigMode;
    readonly displayName: string;
    readonly instructions: string;
  }>;
  readonly totals: CheckoutTotalsBreakdown | null;
}

export interface OrderDetailPayload {
  readonly id: string;
  readonly orderNumber: string;
  readonly lookupToken: string;
  readonly status: StoreOrderStatus;
  readonly paymentStatus: OrderPaymentStatus;
  readonly fulfillmentStatus: OrderFulfillmentStatus;
  readonly currencyCode: CurrencyCode;
  readonly subtotalMinor: number;
  readonly netMinor: number;
  readonly taxMinor: number;
  readonly taxRateBps: number;
  readonly taxLabel: string;
  readonly taxInclusive: boolean;
  readonly shippingMinor: number;
  readonly platformFeeMinor: number;
  readonly totalMinor: number;
  readonly formatted: {
    readonly subtotal: string;
    readonly net: string;
    readonly tax: string;
    readonly shipping: string;
    readonly total: string;
  };
  readonly requiresShipping: boolean;
  readonly shippingMethodName: string | null;
  readonly shippingAddress: ShippingAddressSnapshot | null;
  readonly buyerEmail: string;
  readonly buyerName: string;
  readonly buyerPhone: string | null;
  readonly buyerNotes: string | null;
  readonly customerId: string;
  readonly paymentProvider: PaymentProviderCode;
  readonly paymentReference: string | null;
  readonly paymentInstructions: string | null;
  readonly trackingCompany: string | null;
  readonly trackingNumber: string | null;
  readonly stockDeducted: boolean;
  readonly stockRestored: boolean;
  readonly paidAt: string | null;
  readonly shippedAt: string | null;
  readonly deliveredAt: string | null;
  readonly cancelledAt: string | null;
  readonly createdAt: string;
  readonly items: ReadonlyArray<{
    readonly id: string;
    readonly productId: string | null;
    readonly variantId: string | null;
    readonly productTitle: string;
    readonly variantTitle: string;
    readonly sku: string;
    readonly productKind: ProductKind;
    readonly imageUrl: string | null;
    readonly digitalDeliveryUrl: string | null;
    readonly unitPriceMinor: number;
    readonly unitPriceFormatted: string;
    readonly quantity: number;
    readonly lineTotalMinor: number;
    readonly lineTotalFormatted: string;
  }>;
  readonly events: ReadonlyArray<{
    readonly id: string;
    readonly actorType: string;
    readonly title: string;
    readonly detail: string;
    readonly createdAt: string;
  }>;
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Multi-tenant Orders, Checkout, Payments & Shipping Service (Epic 007).
 * Guarantees ACID inventory deductions, 0% platform transaction fee, jurisdictional tax accuracy,
 * idempotent payment webhooks, and strict row-level isolation by `store_id`.
 */
export class OrdersCheckoutService {
  constructor(private readonly db: DatabaseClient) {}

  private async assertMerchantAccess(
    actorUserId: string,
    storeSlug: string,
    requireWrite = false,
  ) {
    const [row] = await this.db
      .select({
        store: stores,
        role: storeMemberships.role,
      })
      .from(storeMemberships)
      .innerJoin(stores, eq(stores.id, storeMemberships.storeId))
      .where(
        and(
          eq(storeMemberships.userId, actorUserId),
          eq(stores.slug, storeSlug),
        ),
      )
      .limit(1);

    if (!row) {
      throw new DomainError(
        "FORBIDDEN_STORE_ACCESS",
        "No tienes acceso operativo a este comercio.",
        403,
      );
    }

    if (requireWrite && row.role === "STAFF") {
      throw new DomainError(
        "INSUFFICIENT_ROLE_PERMISSIONS",
        "Tu rol de lectura (STAFF) no permite modificar pedidos ni configuraciones financieras.",
        403,
      );
    }

    return row;
  }

  private async resolveStoreForPublicCheckout(storeSlug: string) {
    const [store] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.slug, storeSlug))
      .limit(1);

    if (!store || store.status === "SUSPENDED") {
      throw new DomainError(
        "STORE_UNAVAILABLE",
        "Esta tienda no se encuentra disponible para procesar compras.",
        404,
      );
    }
    return store;
  }

  async ensureDefaultPaymentConfigs(storeId: string) {
    const existing = await this.db
      .select()
      .from(storePaymentConfigs)
      .where(eq(storePaymentConfigs.storeId, storeId))
      .orderBy(asc(storePaymentConfigs.sortOrder));

    if (existing.length > 0) return existing;

    for (const seed of DEFAULT_STORE_PAYMENT_CONFIGS) {
      await this.db
        .insert(storePaymentConfigs)
        .values({
          storeId,
          provider: seed.provider,
          isEnabled: seed.isEnabled,
          mode: seed.mode,
          displayName: seed.displayName,
          instructions: seed.instructions,
          sortOrder: seed.sortOrder,
        })
        .onConflictDoNothing();
    }

    return this.db
      .select()
      .from(storePaymentConfigs)
      .where(eq(storePaymentConfigs.storeId, storeId))
      .orderBy(asc(storePaymentConfigs.sortOrder));
  }

  async ensureDefaultShippingMethods(
    storeId: string,
    currencyCode: CurrencyCode,
  ) {
    const existing = await this.db
      .select()
      .from(storeShippingMethods)
      .where(eq(storeShippingMethods.storeId, storeId))
      .orderBy(asc(storeShippingMethods.sortOrder));

    if (existing.length > 0) return existing;

    const defaults = buildDefaultShippingMethodsForCurrency(currencyCode);
    for (const seed of defaults) {
      await this.db
        .insert(storeShippingMethods)
        .values({
          storeId,
          code: seed.code,
          name: seed.name,
          description: seed.description,
          methodType: seed.methodType,
          flatRateMinor: seed.flatRateMinor,
          freeOverMinor: seed.freeOverMinor,
          estimatedMinDays: seed.estimatedMinDays,
          estimatedMaxDays: seed.estimatedMaxDays,
          isActive: true,
          sortOrder: seed.sortOrder,
        })
        .onConflictDoNothing();
    }

    return this.db
      .select()
      .from(storeShippingMethods)
      .where(eq(storeShippingMethods.storeId, storeId))
      .orderBy(asc(storeShippingMethods.sortOrder));
  }

  /**
   * `#064` Reads payment gateway settings for the Merchant Admin panel.
   */
  async getMerchantPaymentSettings(input: {
    actorUserId: string;
    storeSlug: string;
  }) {
    const { store, role } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
    );
    const configs = await this.ensureDefaultPaymentConfigs(store.id);

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        currencyCode: store.defaultCurrencyCode as CurrencyCode,
        countryCode: store.countryCode,
      },
      role,
      platformFeePercent: 0,
      configs: configs.map((c) => ({
        id: c.id,
        provider: c.provider,
        isEnabled: c.isEnabled,
        mode: c.mode,
        displayName: c.displayName,
        publicKey: c.publicKey ?? "",
        instructions: c.instructions,
      })),
    };
  }

  /**
   * `#064` Saves payment gateway settings and records an audit entry.
   */
  async updateMerchantPaymentSettings(input: {
    actorUserId: string;
    storeSlug: string;
    configs: ReadonlyArray<{
      provider: PaymentProviderCode;
      isEnabled: boolean;
      mode: PaymentConfigMode;
      displayName: string;
      publicKey?: string;
      instructions: string;
    }>;
  }) {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    if (!input.configs.some((c) => c.isEnabled)) {
      throw new DomainError(
        "AT_LEAST_ONE_PAYMENT_PROVIDER_REQUIRED",
        "Debes mantener al menos un método de pago habilitado para el checkout.",
        400,
      );
    }

    await this.ensureDefaultPaymentConfigs(store.id);

    await this.db.transaction(async (tx) => {
      for (const cfg of input.configs) {
        await tx
          .update(storePaymentConfigs)
          .set({
            isEnabled: cfg.isEnabled,
            mode: cfg.mode,
            displayName: cfg.displayName.trim(),
            publicKey: cfg.publicKey?.trim() || null,
            instructions: cfg.instructions.trim(),
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(storePaymentConfigs.storeId, store.id),
              eq(storePaymentConfigs.provider, cfg.provider),
            ),
          );
      }

      await tx.insert(auditLogs).values({
        storeId: store.id,
        actorUserId: input.actorUserId,
        action: "STORE_PAYMENTS_UPDATED",
        entityType: "store_payment_configs",
        entityId: store.id,
        metadata: {
          enabledProviders: input.configs
            .filter((c) => c.isEnabled)
            .map((c) => c.provider),
        },
      });
    });

    return this.getMerchantPaymentSettings({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `#065` Reads shipping methods and free-shipping thresholds for Merchant Admin.
   */
  async getMerchantShippingSettings(input: {
    actorUserId: string;
    storeSlug: string;
  }) {
    const { store, role } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
    );
    const currencyCode = store.defaultCurrencyCode as CurrencyCode;
    const methods = await this.ensureDefaultShippingMethods(
      store.id,
      currencyCode,
    );
    const fmt = (minor: number) =>
      Money.fromMinor(minor, currencyCode).format("es-419");

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        currencyCode,
      },
      role,
      methods: methods.map((m) => ({
        id: m.id,
        code: m.code,
        name: m.name,
        description: m.description,
        methodType: m.methodType,
        flatRateMinor: m.flatRateMinor,
        flatRateFormatted: m.flatRateMinor === 0 ? "Gratis" : fmt(m.flatRateMinor),
        freeOverMinor: m.freeOverMinor,
        freeOverFormatted:
          m.freeOverMinor !== null ? fmt(m.freeOverMinor) : null,
        estimatedMinDays: m.estimatedMinDays,
        estimatedMaxDays: m.estimatedMaxDays,
        isActive: m.isActive,
      })),
    };
  }

  /**
   * `#065` Creates or updates a shipping tariff for a store.
   */
  async upsertShippingMethod(input: {
    actorUserId: string;
    storeSlug: string;
    method: {
      id?: string;
      code: string;
      name: string;
      description: string;
      methodType: ShippingMethodType;
      flatRateMinor: number;
      freeOverMinor?: number | null;
      estimatedMinDays: number;
      estimatedMaxDays: number;
      isActive: boolean;
    };
  }) {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );
    const currencyCode = store.defaultCurrencyCode as CurrencyCode;
    await this.ensureDefaultShippingMethods(store.id, currencyCode);

    if (input.method.estimatedMaxDays < input.method.estimatedMinDays) {
      throw new DomainError(
        "INVALID_DELIVERY_WINDOW",
        "El plazo máximo en días no puede ser menor al plazo mínimo.",
        400,
      );
    }

    const effectiveRate =
      input.method.methodType === "PICKUP" ? 0 : input.method.flatRateMinor;

    if (input.method.id) {
      await this.db
        .update(storeShippingMethods)
        .set({
          name: input.method.name.trim(),
          description: input.method.description.trim(),
          methodType: input.method.methodType,
          flatRateMinor: effectiveRate,
          freeOverMinor: input.method.freeOverMinor ?? null,
          estimatedMinDays: input.method.estimatedMinDays,
          estimatedMaxDays: input.method.estimatedMaxDays,
          isActive: input.method.isActive,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(storeShippingMethods.id, input.method.id),
            eq(storeShippingMethods.storeId, store.id),
          ),
        );
    } else {
      await this.db.insert(storeShippingMethods).values({
        storeId: store.id,
        code: input.method.code.trim(),
        name: input.method.name.trim(),
        description: input.method.description.trim(),
        methodType: input.method.methodType,
        flatRateMinor: effectiveRate,
        freeOverMinor: input.method.freeOverMinor ?? null,
        estimatedMinDays: input.method.estimatedMinDays,
        estimatedMaxDays: input.method.estimatedMaxDays,
        isActive: input.method.isActive,
        sortOrder: 10,
      });
    }

    await this.db.insert(auditLogs).values({
      storeId: store.id,
      actorUserId: input.actorUserId,
      action: "STORE_SHIPPING_METHOD_UPSERTED",
      entityType: "store_shipping_methods",
      entityId: input.method.code,
      metadata: {
        name: input.method.name,
        flatRateMinor: effectiveRate,
      },
    });

    return this.getMerchantShippingSettings({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  async deleteShippingMethod(input: {
    actorUserId: string;
    storeSlug: string;
    methodId: string;
  }) {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    const all = await this.db
      .select()
      .from(storeShippingMethods)
      .where(eq(storeShippingMethods.storeId, store.id));

    if (all.length <= 1) {
      throw new DomainError(
        "LAST_SHIPPING_METHOD",
        "La tienda debe conservar al menos un método de entrega configurado.",
        400,
      );
    }

    await this.db
      .delete(storeShippingMethods)
      .where(
        and(
          eq(storeShippingMethods.id, input.methodId),
          eq(storeShippingMethods.storeId, store.id),
        ),
      );

    return this.getMerchantShippingSettings({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `#100` / `#101` Authoritative server-side cart quote for public storefront buyers.
   */
  async quotePublicCart(input: {
    storeSlug: string;
    items: ReadonlyArray<{ variantId: string; quantity: number }>;
    shippingMethodCode?: string | null;
  }): Promise<PublicCartQuoteResult> {
    const store = await this.resolveStoreForPublicCheckout(input.storeSlug);
    const currencyCode = store.defaultCurrencyCode as CurrencyCode;
    const fmt = (minor: number) =>
      Money.fromMinor(minor, currencyCode).format("es-419");

    const [paymentRows, shippingRows, [settingsRow]] = await Promise.all([
      this.ensureDefaultPaymentConfigs(store.id),
      this.ensureDefaultShippingMethods(store.id, currencyCode),
      this.db
        .select()
        .from(storeSettings)
        .where(eq(storeSettings.storeId, store.id))
        .limit(1),
    ]);

    const activeShipping = shippingRows.filter((s) => s.isActive);
    const activePayments = paymentRows.filter((p) => p.isEnabled);

    const requestedIds = Array.from(
      new Set(input.items.map((i) => i.variantId)),
    );

    const variantRows =
      requestedIds.length > 0
        ? await this.db
            .select({
              variant: catalogProductVariants,
              product: catalogProducts,
            })
            .from(catalogProductVariants)
            .innerJoin(
              catalogProducts,
              eq(catalogProducts.id, catalogProductVariants.productId),
            )
            .where(
              and(
                eq(catalogProductVariants.storeId, store.id),
                inArray(catalogProductVariants.id, requestedIds),
              ),
            )
        : [];

    const productIds = Array.from(
      new Set(variantRows.map((r) => r.product.id)),
    );
    const images =
      productIds.length > 0
        ? await this.db
            .select()
            .from(catalogProductImages)
            .where(
              and(
                eq(catalogProductImages.storeId, store.id),
                inArray(catalogProductImages.productId, productIds),
              ),
            )
            .orderBy(asc(catalogProductImages.sortOrder))
        : [];

    const firstImageByProduct = new Map<string, string>();
    for (const img of images) {
      if (!firstImageByProduct.has(img.productId)) {
        firstImageByProduct.set(img.productId, img.url);
      }
    }

    const byVariantId = new Map(variantRows.map((r) => [r.variant.id, r]));
    const lines: HydratedCheckoutLine[] = [];
    const unavailableItems: UnavailableCartItemNotice[] = [];

    for (const reqItem of input.items) {
      const found = byVariantId.get(reqItem.variantId);
      if (!found || found.product.status !== "ACTIVE") {
        unavailableItems.push({
          variantId: reqItem.variantId,
          title: found?.product.title ?? "Pieza no disponible",
          reason: "Esta pieza ya no está publicada en el catálogo.",
          availableStock: 0,
        });
        continue;
      }

      const { variant, product } = found;
      if (
        product.trackInventory &&
        !product.allowBackorder &&
        variant.stockOnHand < reqItem.quantity
      ) {
        unavailableItems.push({
          variantId: variant.id,
          title: `${product.title} (${variant.title})`,
          reason:
            variant.stockOnHand === 0
              ? "Pieza agotada en este momento."
              : `Solo quedan ${variant.stockOnHand} unidades disponibles.`,
          availableStock: variant.stockOnHand,
        });
        if (variant.stockOnHand <= 0) continue;
      }

      const effectiveQty =
        product.trackInventory && !product.allowBackorder
          ? Math.min(reqItem.quantity, variant.stockOnHand)
          : reqItem.quantity;

      const lineTotalMinor = variant.priceMinor * effectiveQty;
      lines.push({
        variantId: variant.id,
        productId: product.id,
        productSlug: product.slug,
        productTitle: product.title,
        variantTitle: variant.title,
        sku: variant.sku,
        productKind: product.productKind,
        imageUrl: firstImageByProduct.get(product.id) ?? null,
        digitalDeliveryUrl:
          product.digitalExternalUrl ??
          (product.digitalAssetKey ? `/s/${store.slug}/catalog` : null),
        unitPriceMinor: variant.priceMinor,
        unitPriceFormatted: fmt(variant.priceMinor),
        quantity: effectiveQty,
        lineTotalMinor,
        lineTotalFormatted: fmt(lineTotalMinor),
        stockOnHand: variant.stockOnHand,
        trackInventory: product.trackInventory,
        allowBackorder: product.allowBackorder,
      });
    }

    const chosenShipping =
      activeShipping.find((s) => s.code === input.shippingMethodCode) ??
      activeShipping[0] ??
      null;

    const totals =
      lines.length > 0
        ? calculateCheckoutTotals({
            lines: lines.map((l) => ({
              variantId: l.variantId,
              productKind: l.productKind,
              unitPriceMinor: l.unitPriceMinor,
              quantity: l.quantity,
            })),
            currencyCode,
            taxRateBasisPoints: settingsRow?.taxRateBasisPoints ?? 0,
            taxLabel: settingsRow?.taxLabel ?? "IVA",
            taxInclusive: settingsRow?.taxInclusive ?? true,
            selectedShipping: chosenShipping
              ? {
                  code: chosenShipping.code,
                  name: chosenShipping.name,
                  methodType: chosenShipping.methodType,
                  flatRateMinor: chosenShipping.flatRateMinor,
                  freeOverMinor: chosenShipping.freeOverMinor,
                }
              : null,
          })
        : null;

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        countryCode: store.countryCode,
        currencyCode,
      },
      lines,
      unavailableItems,
      shippingMethods: activeShipping.map((m) => ({
        id: m.id,
        code: m.code,
        name: m.name,
        description: m.description,
        methodType: m.methodType,
        flatRateMinor: m.flatRateMinor,
        flatRateFormatted: m.flatRateMinor === 0 ? "Gratis" : fmt(m.flatRateMinor),
        freeOverMinor: m.freeOverMinor,
        freeOverFormatted:
          m.freeOverMinor !== null ? fmt(m.freeOverMinor) : null,
        estimatedMinDays: m.estimatedMinDays,
        estimatedMaxDays: m.estimatedMaxDays,
      })),
      selectedShippingCode: totals?.requiresShipping
        ? (chosenShipping?.code ?? null)
        : null,
      paymentProviders: activePayments.map((p) => ({
        provider: p.provider,
        mode: p.mode,
        displayName: p.displayName,
        instructions: p.instructions,
      })),
      totals,
    };
  }

  /**
   * `#101` Atomic ACID Checkout Execution (`RF-01`, `RNF-01`, `CB-01`, `CB-02`, `CB-03`).
   */
  async placePublicOrder(input: {
    storeSlug: string;
    idempotencyKey: string;
    items: ReadonlyArray<{ variantId: string; quantity: number }>;
    buyerEmail: string;
    buyerName: string;
    buyerPhone?: string;
    buyerNotes?: string;
    shippingMethodCode?: string | null;
    shippingAddress?: ShippingAddressSnapshot | null;
    paymentProvider: PaymentProviderCode;
    sandboxOutcome?: SandboxPaymentOutcome;
    expectedTotalMinor?: number;
  }): Promise<OrderDetailPayload> {
    const store = await this.resolveStoreForPublicCheckout(input.storeSlug);
    const currencyCode = store.defaultCurrencyCode as CurrencyCode;

    // Ensure defaults exist before entering transaction
    await Promise.all([
      this.ensureDefaultPaymentConfigs(store.id),
      this.ensureDefaultShippingMethods(store.id, currencyCode),
    ]);

    const orderId = await this.db.transaction(async (tx) => {
      // 1. Idempotency check (`RF-01`)
      const [existingOrder] = await tx
        .select({ id: storeOrders.id })
        .from(storeOrders)
        .where(
          and(
            eq(storeOrders.storeId, store.id),
            eq(storeOrders.idempotencyKey, input.idempotencyKey),
          ),
        )
        .limit(1);

      if (existingOrder) {
        return existingOrder.id;
      }

      // 2. Verify active payment config
      const [paymentConfig] = await tx
        .select()
        .from(storePaymentConfigs)
        .where(
          and(
            eq(storePaymentConfigs.storeId, store.id),
            eq(storePaymentConfigs.provider, input.paymentProvider),
          ),
        )
        .limit(1);

      if (!paymentConfig || !paymentConfig.isEnabled) {
        throw new DomainError(
          "PAYMENT_PROVIDER_DISABLED",
          "El método de pago elegido no está habilitado en esta tienda.",
          400,
        );
      }

      // 3. Aggregate duplicate variant lines if any and fetch authoritative catalog state
      const qtyByVariant = new Map<string, number>();
      for (const line of input.items) {
        qtyByVariant.set(
          line.variantId,
          (qtyByVariant.get(line.variantId) ?? 0) + line.quantity,
        );
      }
      const variantIds = Array.from(qtyByVariant.keys());

      const variantRows = await tx
        .select({
          variant: catalogProductVariants,
          product: catalogProducts,
        })
        .from(catalogProductVariants)
        .innerJoin(
          catalogProducts,
          eq(catalogProducts.id, catalogProductVariants.productId),
        )
        .where(
          and(
            eq(catalogProductVariants.storeId, store.id),
            inArray(catalogProductVariants.id, variantIds),
          ),
        );

      if (variantRows.length !== variantIds.length) {
        throw new DomainError(
          "CHECKOUT_ITEM_UNAVAILABLE",
          "Una o más piezas de tu carrito ya no existen en este catálogo.",
          409,
        );
      }

      const productIds = Array.from(
        new Set(variantRows.map((r) => r.product.id)),
      );
      const images = await tx
        .select()
        .from(catalogProductImages)
        .where(
          and(
            eq(catalogProductImages.storeId, store.id),
            inArray(catalogProductImages.productId, productIds),
          ),
        )
        .orderBy(asc(catalogProductImages.sortOrder));

      const imageByProduct = new Map<string, string>();
      for (const img of images) {
        if (!imageByProduct.has(img.productId)) {
          imageByProduct.set(img.productId, img.url);
        }
      }

      for (const row of variantRows) {
        if (row.product.status !== "ACTIVE") {
          throw new DomainError(
            "CHECKOUT_ITEM_UNAVAILABLE",
            `La pieza "${row.product.title}" ya no está activa para la venta.`,
            409,
          );
        }
        const needed = qtyByVariant.get(row.variant.id) ?? 0;
        if (
          row.product.trackInventory &&
          !row.product.allowBackorder &&
          row.variant.stockOnHand < needed
        ) {
          throw new DomainError(
            "INSUFFICIENT_STOCK",
            `Stock insuficiente para "${row.product.title} (${row.variant.title})". Disponibles: ${row.variant.stockOnHand}.`,
            409,
          );
        }
      }

      // 4. Fetch shipping & tax settings inside transaction
      const [[settingsRow], shippingRows] = await Promise.all([
        tx
          .select()
          .from(storeSettings)
          .where(eq(storeSettings.storeId, store.id))
          .limit(1),
        tx
          .select()
          .from(storeShippingMethods)
          .where(
            and(
              eq(storeShippingMethods.storeId, store.id),
              eq(storeShippingMethods.isActive, true),
            ),
          )
          .orderBy(asc(storeShippingMethods.sortOrder)),
      ]);

      const requiresPhysicalShipping = variantRows.some(
        (r) => r.product.productKind === "PHYSICAL",
      );

      let chosenShipping = null;
      if (requiresPhysicalShipping) {
        chosenShipping =
          shippingRows.find((s) => s.code === input.shippingMethodCode) ??
          shippingRows[0] ??
          null;

        if (!chosenShipping) {
          throw new DomainError(
            "SHIPPING_METHOD_REQUIRED",
            "Esta tienda no tiene métodos de envío activos configurados.",
            400,
          );
        }

        if (chosenShipping.methodType !== "PICKUP" && !input.shippingAddress) {
          throw new DomainError(
            "SHIPPING_ADDRESS_REQUIRED",
            "Ingresa la dirección postal de entrega para despachar tus productos físicos.",
            400,
          );
        }
      }

      const totals = calculateCheckoutTotals({
        lines: variantRows.map((r) => ({
          variantId: r.variant.id,
          productKind: r.product.productKind,
          unitPriceMinor: r.variant.priceMinor,
          quantity: qtyByVariant.get(r.variant.id) ?? 1,
        })),
        currencyCode,
        taxRateBasisPoints: settingsRow?.taxRateBasisPoints ?? 0,
        taxLabel: settingsRow?.taxLabel ?? "IVA",
        taxInclusive: settingsRow?.taxInclusive ?? true,
        selectedShipping: chosenShipping
          ? {
              code: chosenShipping.code,
              name: chosenShipping.name,
              methodType: chosenShipping.methodType,
              flatRateMinor: chosenShipping.flatRateMinor,
              freeOverMinor: chosenShipping.freeOverMinor,
            }
          : null,
      });

      // 5. CB-01 Price/Tax Drift Guard
      if (
        input.expectedTotalMinor !== undefined &&
        input.expectedTotalMinor !== totals.totalMinor
      ) {
        throw new DomainError(
          "CHECKOUT_PRICE_DRIFT",
          `El importe actualizado del pedido es ${totals.formatted.total}. Revisa el nuevo resumen antes de confirmar.`,
          409,
        );
      }

      // 6. Generate sequential readable order number per store (`ORD-YYYY-XXXX`)
      const [{ count }] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(storeOrders)
        .where(eq(storeOrders.storeId, store.id));
      const year = new Date().getUTCFullYear();
      const seq = String((count ?? 0) + 1).padStart(4, "0");
      const orderNumber = `ORD-${year}-${seq}`;

      // 7. Execute decoupled Payment Provider Adapter (throws 402 if DECLINED, aborting transaction cleanly)
      const paymentResult = resolvePaymentAdapter(
        input.paymentProvider,
      ).executePayment({
        orderNumber,
        storeName: store.name,
        totalMinor: totals.totalMinor,
        currencyCode,
        buyerEmail: input.buyerEmail,
        mode: paymentConfig.mode,
        merchantInstructions: paymentConfig.instructions,
        sandboxOutcome: input.sandboxOutcome,
      });

      // 8. Atomic Stock Deduction + Kardex Ledger (`RNF-01`)
      for (const row of variantRows) {
        const qty = qtyByVariant.get(row.variant.id) ?? 1;
        if (row.product.trackInventory) {
          const condition = row.product.allowBackorder
            ? and(
                eq(catalogProductVariants.id, row.variant.id),
                eq(catalogProductVariants.storeId, store.id),
              )
            : and(
                eq(catalogProductVariants.id, row.variant.id),
                eq(catalogProductVariants.storeId, store.id),
                gte(catalogProductVariants.stockOnHand, qty),
              );

          const updatedVariants = await tx
            .update(catalogProductVariants)
            .set({
              stockOnHand: sql`${catalogProductVariants.stockOnHand} - ${qty}`,
              updatedAt: new Date(),
            })
            .where(condition)
            .returning();

          if (updatedVariants.length === 0) {
            throw new DomainError(
              "INSUFFICIENT_STOCK",
              `La última unidad de "${row.product.title}" acaba de agotarse.`,
              409,
            );
          }

          const updatedVar = updatedVariants[0];
          const prevStock = updatedVar.stockOnHand + qty;

          await tx.insert(inventoryMovements).values({
            storeId: store.id,
            productId: row.product.id,
            variantId: row.variant.id,
            reason: "ORDER_RESERVATION",
            deltaQuantity: -qty,
            previousStock: prevStock,
            newStock: updatedVar.stockOnHand,
            note: `Reserva automática checkout ${orderNumber}`,
          });

          if (
            updatedVar.stockOnHand <= updatedVar.lowStockThreshold &&
            prevStock > updatedVar.lowStockThreshold
          ) {
            await tx.insert(merchantNotifications).values({
              storeId: store.id,
              category: "INVENTORY",
              title: `Alerta de stock bajo · ${row.product.title}`,
              body: `La variante ${updatedVar.sku} quedó en ${updatedVar.stockOnHand} uds. tras el pedido ${orderNumber}.`,
              actionHref: `/stores/${store.slug}/inventory`,
            });
          }
        }

        if (!row.product.hasHistoricalOrders) {
          await tx
            .update(catalogProducts)
            .set({ hasHistoricalOrders: true, updatedAt: new Date() })
            .where(eq(catalogProducts.id, row.product.id));
        }
      }

      // 9. Upsert Store-Isolated Customer Profile (`RF-03`)
      const normalizedEmail = input.buyerEmail.trim().toLowerCase();
      const [existingCustomer] = await tx
        .select()
        .from(storeCustomers)
        .where(
          and(
            eq(storeCustomers.storeId, store.id),
            eq(storeCustomers.email, normalizedEmail),
          ),
        )
        .limit(1);

      let customerId: string;
      let isNewCustomer = false;
      const now = new Date();
      const paidIncrement = paymentResult.paidNow ? totals.totalMinor : 0;

      if (existingCustomer) {
        customerId = existingCustomer.id;
        await tx
          .update(storeCustomers)
          .set({
            fullName: input.buyerName.trim() || existingCustomer.fullName,
            phone: input.buyerPhone?.trim() || existingCustomer.phone,
            defaultShippingAddress:
              input.shippingAddress ?? existingCustomer.defaultShippingAddress,
            ordersCount: existingCustomer.ordersCount + 1,
            totalSpentMinor: existingCustomer.totalSpentMinor + paidIncrement,
            lastOrderAt: now,
            updatedAt: now,
          })
          .where(eq(storeCustomers.id, existingCustomer.id));
      } else {
        isNewCustomer = true;
        const [createdCustomer] = await tx
          .insert(storeCustomers)
          .values({
            storeId: store.id,
            email: normalizedEmail,
            fullName: input.buyerName.trim(),
            phone: input.buyerPhone?.trim() || null,
            defaultShippingAddress: input.shippingAddress ?? null,
            ordersCount: 1,
            totalSpentMinor: paidIncrement,
            lastOrderAt: now,
          })
          .returning({ id: storeCustomers.id });
        customerId = createdCustomer.id;
      }

      // 10. Persist Order, Order Items & Initial Timeline Event
      const fulfillmentStatus: OrderFulfillmentStatus = !totals.requiresShipping
        ? paymentResult.paidNow
          ? "DELIVERED"
          : "NOT_REQUIRED"
        : "UNFULFILLED";

      const effectiveOrderStatus: StoreOrderStatus =
        !totals.requiresShipping && paymentResult.paidNow
          ? "DELIVERED"
          : paymentResult.orderStatus;

      const lookupToken = generateOpaqueToken(18).rawToken;

      const [insertedOrder] = await tx
        .insert(storeOrders)
        .values({
          storeId: store.id,
          customerId,
          orderNumber,
          lookupToken,
          idempotencyKey: input.idempotencyKey,
          status: effectiveOrderStatus,
          paymentStatus: paymentResult.paymentStatus,
          fulfillmentStatus,
          currencyCode,
          subtotalMinor: totals.subtotalMinor,
          netMinor: totals.netMinor,
          taxMinor: totals.taxMinor,
          taxRateBps: totals.taxRateBps,
          taxLabel: totals.taxLabel,
          taxInclusive: totals.taxInclusive,
          shippingMinor: totals.shippingMinor,
          platformFeeMinor: 0,
          totalMinor: totals.totalMinor,
          requiresShipping: totals.requiresShipping,
          shippingMethodCode: totals.requiresShipping
            ? (chosenShipping?.code ?? null)
            : null,
          shippingMethodName: totals.requiresShipping
            ? (chosenShipping?.name ?? null)
            : "Entrega Digital Inmediata",
          shippingAddress: totals.requiresShipping
            ? (input.shippingAddress ?? null)
            : null,
          buyerEmail: normalizedEmail,
          buyerName: input.buyerName.trim(),
          buyerPhone: input.buyerPhone?.trim() || null,
          buyerNotes: input.buyerNotes?.trim() || null,
          paymentProvider: input.paymentProvider,
          paymentReference: paymentResult.paymentReference,
          paymentInstructions: paymentResult.instructions,
          stockDeducted: true,
          stockRestored: false,
          paidAt: paymentResult.paidNow ? now : null,
          deliveredAt:
            !totals.requiresShipping && paymentResult.paidNow ? now : null,
        })
        .returning({ id: storeOrders.id });

      await tx.insert(storeOrderItems).values(
        variantRows.map((r) => {
          const qty = qtyByVariant.get(r.variant.id) ?? 1;
          return {
            orderId: insertedOrder.id,
            storeId: store.id,
            productId: r.product.id,
            variantId: r.variant.id,
            productTitle: r.product.title,
            variantTitle: r.variant.title,
            sku: r.variant.sku,
            productKind: r.product.productKind,
            imageUrl: imageByProduct.get(r.product.id) ?? null,
            digitalDeliveryUrl:
              r.product.digitalExternalUrl ??
              (r.product.digitalAssetKey
                ? `/s/${store.slug}/products/${r.product.slug}`
                : null),
            unitPriceMinor: r.variant.priceMinor,
            quantity: qty,
            lineTotalMinor: r.variant.priceMinor * qty,
          };
        }),
      );

      await tx.insert(storeOrderEvents).values({
        orderId: insertedOrder.id,
        storeId: store.id,
        actorType: "BUYER",
        title: paymentResult.paidNow
          ? "Pedido confirmado y pago acreditado"
          : "Pedido registrado en espera de acreditación de pago",
        detail: `${paymentResult.paymentReference} · ${paymentResult.instructions}`,
      });

      // 11. Update Dashboard Telemetry & Merchant Notification (`#028`, `#029`)
      if (paymentResult.paidNow) {
        await tx
          .update(stores)
          .set({
            paidOrdersCount: sql`${stores.paidOrdersCount} + 1`,
            updatedAt: now,
          })
          .where(eq(stores.id, store.id));
      }

      const metricDay = todayIsoDate();
      await tx
        .insert(storeDailyMetrics)
        .values({
          storeId: store.id,
          metricDate: metricDay,
          grossSalesMinor: paymentResult.paidNow ? totals.totalMinor : 0,
          netRevenueMinor: paymentResult.paidNow ? totals.netMinor : 0,
          ordersCount: 1,
          pendingOrdersCount: paymentResult.paidNow ? 0 : 1,
          newCustomersCount: isNewCustomer ? 1 : 0,
          visitsCount: 1,
        })
        .onConflictDoUpdate({
          target: [storeDailyMetrics.storeId, storeDailyMetrics.metricDate],
          set: {
            grossSalesMinor: sql`${storeDailyMetrics.grossSalesMinor} + ${paymentResult.paidNow ? totals.totalMinor : 0}`,
            netRevenueMinor: sql`${storeDailyMetrics.netRevenueMinor} + ${paymentResult.paidNow ? totals.netMinor : 0}`,
            ordersCount: sql`${storeDailyMetrics.ordersCount} + 1`,
            pendingOrdersCount: sql`${storeDailyMetrics.pendingOrdersCount} + ${paymentResult.paidNow ? 0 : 1}`,
            newCustomersCount: sql`${storeDailyMetrics.newCustomersCount} + ${isNewCustomer ? 1 : 0}`,
          },
        });

      await tx.insert(merchantNotifications).values({
        storeId: store.id,
        category: "ORDERS",
        title: `Nuevo pedido ${orderNumber} · ${totals.formatted.total}`,
        body: `${input.buyerName} (${normalizedEmail}) — ${paymentResult.paidNow ? "Pago acreditado" : "Pendiente de pago"}.`,
        actionHref: `/stores/${store.slug}/orders/${insertedOrder.id}`,
      });

      return insertedOrder.id;
    });

    return this.getOrderDetailByIdInternal(store.id, orderId);
  }

  private async getOrderDetailByIdInternal(
    storeId: string,
    orderId: string,
  ): Promise<OrderDetailPayload> {
    const [order] = await this.db
      .select()
      .from(storeOrders)
      .where(and(eq(storeOrders.id, orderId), eq(storeOrders.storeId, storeId)))
      .limit(1);

    if (!order) {
      throw new DomainError(
        "ORDER_NOT_FOUND",
        "El pedido solicitado no existe en esta tienda.",
        404,
      );
    }

    const [items, events] = await Promise.all([
      this.db
        .select()
        .from(storeOrderItems)
        .where(
          and(
            eq(storeOrderItems.orderId, order.id),
            eq(storeOrderItems.storeId, storeId),
          ),
        ),
      this.db
        .select()
        .from(storeOrderEvents)
        .where(
          and(
            eq(storeOrderEvents.orderId, order.id),
            eq(storeOrderEvents.storeId, storeId),
          ),
        )
        .orderBy(desc(storeOrderEvents.createdAt)),
    ]);

    const currencyCode = order.currencyCode as CurrencyCode;
    const fmt = (minor: number) =>
      Money.fromMinor(minor, currencyCode).format("es-419");

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      lookupToken: order.lookupToken,
      status: order.status,
      paymentStatus: order.paymentStatus,
      fulfillmentStatus: order.fulfillmentStatus,
      currencyCode,
      subtotalMinor: order.subtotalMinor,
      netMinor: order.netMinor,
      taxMinor: order.taxMinor,
      taxRateBps: order.taxRateBps,
      taxLabel: order.taxLabel,
      taxInclusive: order.taxInclusive,
      shippingMinor: order.shippingMinor,
      platformFeeMinor: order.platformFeeMinor,
      totalMinor: order.totalMinor,
      formatted: {
        subtotal: fmt(order.subtotalMinor),
        net: fmt(order.netMinor),
        tax: fmt(order.taxMinor),
        shipping:
          order.shippingMinor === 0 ? "Gratis" : fmt(order.shippingMinor),
        total: fmt(order.totalMinor),
      },
      requiresShipping: order.requiresShipping,
      shippingMethodName: order.shippingMethodName,
      shippingAddress: order.shippingAddress ?? null,
      buyerEmail: order.buyerEmail,
      buyerName: order.buyerName,
      buyerPhone: order.buyerPhone,
      buyerNotes: order.buyerNotes,
      customerId: order.customerId,
      paymentProvider: order.paymentProvider,
      paymentReference: order.paymentReference,
      paymentInstructions: order.paymentInstructions,
      trackingCompany: order.trackingCompany,
      trackingNumber: order.trackingNumber,
      stockDeducted: order.stockDeducted,
      stockRestored: order.stockRestored,
      paidAt: order.paidAt ? order.paidAt.toISOString() : null,
      shippedAt: order.shippedAt ? order.shippedAt.toISOString() : null,
      deliveredAt: order.deliveredAt ? order.deliveredAt.toISOString() : null,
      cancelledAt: order.cancelledAt ? order.cancelledAt.toISOString() : null,
      createdAt: order.createdAt.toISOString(),
      items: items.map((it) => ({
        id: it.id,
        productId: it.productId,
        variantId: it.variantId,
        productTitle: it.productTitle,
        variantTitle: it.variantTitle,
        sku: it.sku,
        productKind: it.productKind,
        imageUrl: it.imageUrl,
        digitalDeliveryUrl: it.digitalDeliveryUrl,
        unitPriceMinor: it.unitPriceMinor,
        unitPriceFormatted: fmt(it.unitPriceMinor),
        quantity: it.quantity,
        lineTotalMinor: it.lineTotalMinor,
        lineTotalFormatted: fmt(it.lineTotalMinor),
      })),
      events: events.map((ev) => ({
        id: ev.id,
        actorType: ev.actorType,
        title: ev.title,
        detail: ev.detail,
        createdAt: ev.createdAt.toISOString(),
      })),
    };
  }

  /**
   * `#039`, `#041`–`#043`, `#045` Lists orders for Merchant Admin with pipeline metrics.
   */
  async listOrdersForMerchant(input: {
    actorUserId: string;
    storeSlug: string;
    filter?: "all" | "pending" | "shipped" | "cancelled" | "receipts";
    search?: string;
  }) {
    const { store, role } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
    );
    const currencyCode = store.defaultCurrencyCode as CurrencyCode;
    const fmt = (minor: number) =>
      Money.fromMinor(minor, currencyCode).format("es-419");

    const orders = await this.db
      .select()
      .from(storeOrders)
      .where(eq(storeOrders.storeId, store.id))
      .orderBy(desc(storeOrders.createdAt));

    const orderIds = orders.map((o) => o.id);
    const allItems =
      orderIds.length > 0
        ? await this.db
            .select()
            .from(storeOrderItems)
            .where(
              and(
                eq(storeOrderItems.storeId, store.id),
                inArray(storeOrderItems.orderId, orderIds),
              ),
            )
        : [];

    const itemsByOrder = new Map<string, typeof allItems>();
    for (const it of allItems) {
      const list = itemsByOrder.get(it.orderId) ?? [];
      list.push(it);
      itemsByOrder.set(it.orderId, list);
    }

    let paidRevenueMinor = 0;
    let pendingCount = 0;
    let shippedOrDeliveredCount = 0;
    let cancelledCount = 0;

    for (const o of orders) {
      if (o.paymentStatus === "PAID") {
        paidRevenueMinor += o.totalMinor;
      }
      if (
        o.status === "AWAITING_PAYMENT" ||
        o.status === "PAID" ||
        o.status === "PROCESSING"
      ) {
        pendingCount += 1;
      }
      if (o.status === "SHIPPED" || o.status === "DELIVERED") {
        shippedOrDeliveredCount += 1;
      }
      if (o.status === "CANCELLED") {
        cancelledCount += 1;
      }
    }

    const activeFilter = input.filter ?? "all";
    const q = input.search?.trim().toLowerCase() ?? "";

    const filtered = orders.filter((o) => {
      if (
        activeFilter === "pending" &&
        o.status !== "AWAITING_PAYMENT" &&
        o.status !== "PAID" &&
        o.status !== "PROCESSING"
      ) {
        return false;
      }
      if (
        activeFilter === "shipped" &&
        o.status !== "SHIPPED" &&
        o.status !== "DELIVERED"
      ) {
        return false;
      }
      if (activeFilter === "cancelled" && o.status !== "CANCELLED") {
        return false;
      }
      if (activeFilter === "receipts" && o.paymentStatus !== "PAID") {
        return false;
      }

      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerEmail.toLowerCase().includes(q)
      );
    });

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        currencyCode,
      },
      role,
      metrics: {
        totalOrders: orders.length,
        paidRevenueMinor,
        paidRevenueFormatted: fmt(paidRevenueMinor),
        pendingCount,
        shippedOrDeliveredCount,
        cancelledCount,
      },
      orders: filtered.map((o) => {
        const lines = itemsByOrder.get(o.id) ?? [];
        const totalUnits = lines.reduce((acc, l) => acc + l.quantity, 0);
        return {
          id: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          paymentStatus: o.paymentStatus,
          fulfillmentStatus: o.fulfillmentStatus,
          buyerName: o.buyerName,
          buyerEmail: o.buyerEmail,
          paymentProvider: o.paymentProvider,
          totalMinor: o.totalMinor,
          totalFormatted: fmt(o.totalMinor),
          itemsCount: totalUnits,
          leadItemTitle: lines[0]?.productTitle ?? "Pedido",
          leadItemImageUrl: lines[0]?.imageUrl ?? null,
          trackingNumber: o.trackingNumber,
          createdAt: o.createdAt.toISOString(),
        };
      }),
    };
  }

  /**
   * `#040` / `#045` Retrieves complete order + fiscal invoice snapshot for Merchant Admin.
   */
  async getMerchantOrderDetail(input: {
    actorUserId: string;
    storeSlug: string;
    orderId: string;
  }) {
    const { store, role } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
    );
    const [order, [fiscal]] = await Promise.all([
      this.getOrderDetailByIdInternal(store.id, input.orderId),
      this.db
        .select()
        .from(storeSettings)
        .where(eq(storeSettings.storeId, store.id))
        .limit(1),
    ]);

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        countryCode: store.countryCode,
        currencyCode: store.defaultCurrencyCode as CurrencyCode,
      },
      fiscal: {
        legalName: fiscal?.legalName || store.name,
        taxId: fiscal?.taxId || "NIT / RFC / RUT Comercial",
        fiscalAddress: fiscal?.fiscalAddress || "",
        city: fiscal?.city || "",
        region: fiscal?.region || "",
        contactEmail: fiscal?.contactEmail || "",
      },
      role,
      order,
    };
  }

  /**
   * `#040` State machine transitions + optional Kardex stock restitution (`RF-02`).
   */
  async transitionMerchantOrder(input: {
    actorUserId: string;
    storeSlug: string;
    orderId: string;
    action:
      | "MARK_PAID"
      | "START_PROCESSING"
      | "MARK_SHIPPED"
      | "MARK_DELIVERED"
      | "CANCEL_ORDER"
      | "REFUND_ORDER";
    trackingCompany?: string;
    trackingNumber?: string;
    restoreStock?: boolean;
    note?: string;
  }): Promise<OrderDetailPayload> {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    await this.db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(storeOrders)
        .where(
          and(
            eq(storeOrders.id, input.orderId),
            eq(storeOrders.storeId, store.id),
          ),
        )
        .limit(1);

      if (!order) {
        throw new DomainError(
          "ORDER_NOT_FOUND",
          "El pedido solicitado no existe en este comercio.",
          404,
        );
      }

      const now = new Date();

      if (input.action === "MARK_PAID") {
        if (order.paymentStatus === "PAID") {
          throw new DomainError(
            "ORDER_ALREADY_PAID",
            "Este pedido ya se encuentra marcado como pagado.",
            400,
          );
        }
        const nextStatus: StoreOrderStatus = order.requiresShipping
          ? "PAID"
          : "DELIVERED";
        const nextFulfillment: OrderFulfillmentStatus = order.requiresShipping
          ? order.fulfillmentStatus
          : "DELIVERED";

        await tx
          .update(storeOrders)
          .set({
            status: nextStatus,
            paymentStatus: "PAID",
            fulfillmentStatus: nextFulfillment,
            paidAt: now,
            deliveredAt: order.requiresShipping ? order.deliveredAt : now,
            updatedAt: now,
          })
          .where(eq(storeOrders.id, order.id));

        await tx
          .update(storeCustomers)
          .set({
            totalSpentMinor: sql`${storeCustomers.totalSpentMinor} + ${order.totalMinor}`,
            updatedAt: now,
          })
          .where(eq(storeCustomers.id, order.customerId));

        await tx
          .update(stores)
          .set({
            paidOrdersCount: sql`${stores.paidOrdersCount} + 1`,
            updatedAt: now,
          })
          .where(eq(stores.id, store.id));

        await tx.insert(storeOrderEvents).values({
          orderId: order.id,
          storeId: store.id,
          actorType: "MERCHANT",
          title: "Pago verificado y acreditado manualmente",
          detail: input.note?.trim() || "Comprobante confirmado por el comercio.",
        });
      } else if (input.action === "START_PROCESSING") {
        if (order.status === "CANCELLED" || order.status === "DELIVERED") {
          throw new DomainError(
            "INVALID_ORDER_TRANSITION",
            "No se puede pasar a preparación un pedido cancelado o ya entregado.",
            400,
          );
        }
        await tx
          .update(storeOrders)
          .set({
            status: "PROCESSING",
            fulfillmentStatus: "PROCESSING",
            updatedAt: now,
          })
          .where(eq(storeOrders.id, order.id));

        await tx.insert(storeOrderEvents).values({
          orderId: order.id,
          storeId: store.id,
          actorType: "MERCHANT",
          title: "Pedido en preparación y empaque",
          detail: input.note?.trim() || "Equipo preparando las piezas para despacho.",
        });
      } else if (input.action === "MARK_SHIPPED") {
        if (order.status === "CANCELLED") {
          throw new DomainError(
            "INVALID_ORDER_TRANSITION",
            "No se puede despachar un pedido cancelado.",
            400,
          );
        }
        await tx
          .update(storeOrders)
          .set({
            status: "SHIPPED",
            fulfillmentStatus: "SHIPPED",
            trackingCompany:
              input.trackingCompany?.trim() || order.trackingCompany || "Courier",
            trackingNumber:
              input.trackingNumber?.trim() || order.trackingNumber || null,
            shippedAt: now,
            updatedAt: now,
          })
          .where(eq(storeOrders.id, order.id));

        await tx.insert(storeOrderEvents).values({
          orderId: order.id,
          storeId: store.id,
          actorType: "MERCHANT",
          title: "Pedido despachado al comprador",
          detail: input.trackingNumber
            ? `Transportista: ${input.trackingCompany || "Courier"} · Guía: ${input.trackingNumber}`
            : input.note?.trim() || "Despacho confirmado.",
        });
      } else if (input.action === "MARK_DELIVERED") {
        if (order.status === "CANCELLED") {
          throw new DomainError(
            "INVALID_ORDER_TRANSITION",
            "No se puede marcar como entregado un pedido cancelado.",
            400,
          );
        }
        await tx
          .update(storeOrders)
          .set({
            status: "DELIVERED",
            fulfillmentStatus: "DELIVERED",
            deliveredAt: now,
            updatedAt: now,
          })
          .where(eq(storeOrders.id, order.id));

        await tx.insert(storeOrderEvents).values({
          orderId: order.id,
          storeId: store.id,
          actorType: "MERCHANT",
          title: "Pedido entregado satisfactoriamente",
          detail: input.note?.trim() || "Entrega finalizada.",
        });
      } else if (
        input.action === "CANCEL_ORDER" ||
        input.action === "REFUND_ORDER"
      ) {
        if (order.status === "CANCELLED" && order.paymentStatus === "REFUNDED") {
          throw new DomainError(
            "ORDER_ALREADY_CANCELLED",
            "Este pedido ya fue cancelado y reembolsado.",
            400,
          );
        }

        const wasPaid = order.paymentStatus === "PAID";
        const nextPaymentStatus: OrderPaymentStatus = wasPaid
          ? "REFUNDED"
          : order.paymentStatus;

        let didRestoreStock = order.stockRestored;
        if (
          (input.restoreStock ?? true) &&
          order.stockDeducted &&
          !order.stockRestored
        ) {
          const items = await tx
            .select()
            .from(storeOrderItems)
            .where(
              and(
                eq(storeOrderItems.orderId, order.id),
                eq(storeOrderItems.storeId, store.id),
              ),
            );

          for (const item of items) {
            if (!item.variantId || !item.productId) continue;
            const [prod] = await tx
              .select({ trackInventory: catalogProducts.trackInventory })
              .from(catalogProducts)
              .where(eq(catalogProducts.id, item.productId))
              .limit(1);

            if (!prod?.trackInventory) continue;

            const [restoredVariant] = await tx
              .update(catalogProductVariants)
              .set({
                stockOnHand: sql`${catalogProductVariants.stockOnHand} + ${item.quantity}`,
                updatedAt: now,
              })
              .where(
                and(
                  eq(catalogProductVariants.id, item.variantId),
                  eq(catalogProductVariants.storeId, store.id),
                ),
              )
              .returning();

            if (restoredVariant) {
              await tx.insert(inventoryMovements).values({
                storeId: store.id,
                productId: item.productId,
                variantId: item.variantId,
                actorUserId: input.actorUserId,
                reason: "RETURN",
                deltaQuantity: item.quantity,
                previousStock: restoredVariant.stockOnHand - item.quantity,
                newStock: restoredVariant.stockOnHand,
                note: `Restitución por cancelación de ${order.orderNumber}`,
              });
            }
          }
          didRestoreStock = true;
        }

        if (wasPaid) {
          await tx
            .update(storeCustomers)
            .set({
              totalSpentMinor: sql`GREATEST(0, ${storeCustomers.totalSpentMinor} - ${order.totalMinor})`,
              updatedAt: now,
            })
            .where(eq(storeCustomers.id, order.customerId));
        }

        await tx
          .update(storeOrders)
          .set({
            status: "CANCELLED",
            paymentStatus: nextPaymentStatus,
            stockRestored: didRestoreStock,
            cancelledAt: order.cancelledAt ?? now,
            updatedAt: now,
          })
          .where(eq(storeOrders.id, order.id));

        await tx.insert(storeOrderEvents).values({
          orderId: order.id,
          storeId: store.id,
          actorType: "MERCHANT",
          title: wasPaid
            ? "Pedido cancelado y pago reembolsado"
            : "Pedido cancelado",
          detail: `${didRestoreStock ? "Unidades restituidas al inventario Kardex." : "Sin restitución de stock."} ${input.note?.trim() ?? ""}`.trim(),
        });
      }

      await tx.insert(auditLogs).values({
        storeId: store.id,
        actorUserId: input.actorUserId,
        action: `ORDER_${input.action}`,
        entityType: "store_orders",
        entityId: order.id,
        metadata: {
          orderNumber: order.orderNumber,
          restoreStock: input.restoreStock,
          trackingNumber: input.trackingNumber,
        },
      });
    });

    return this.getOrderDetailByIdInternal(store.id, input.orderId);
  }

  /**
   * `RF-01` Idempotent Payment Gateway Webhook Processor.
   */
  async processPaymentWebhook(input: {
    storeSlug: string;
    provider: PaymentProviderCode;
    providerEventId: string;
    orderNumber: string;
    eventType: "PAYMENT_SUCCEEDED" | "PAYMENT_REFUNDED";
    paymentReference?: string;
  }): Promise<{ duplicate: boolean; order: OrderDetailPayload }> {
    const store = await this.resolveStoreForPublicCheckout(input.storeSlug);

    const outcome = await this.db.transaction(async (tx) => {
      const [already] = await tx
        .select()
        .from(storePaymentWebhookEvents)
        .where(
          and(
            eq(storePaymentWebhookEvents.storeId, store.id),
            eq(storePaymentWebhookEvents.provider, input.provider),
            eq(storePaymentWebhookEvents.providerEventId, input.providerEventId),
          ),
        )
        .limit(1);

      const [order] = await tx
        .select()
        .from(storeOrders)
        .where(
          and(
            eq(storeOrders.storeId, store.id),
            eq(storeOrders.orderNumber, input.orderNumber),
          ),
        )
        .limit(1);

      if (!order) {
        throw new DomainError(
          "ORDER_NOT_FOUND",
          "El pedido referenciado por el webhook no existe en esta tienda.",
          404,
        );
      }

      if (already) {
        return { duplicate: true, orderId: order.id };
      }

      await tx.insert(storePaymentWebhookEvents).values({
        storeId: store.id,
        provider: input.provider,
        providerEventId: input.providerEventId,
        orderId: order.id,
      });

      const now = new Date();
      if (
        input.eventType === "PAYMENT_SUCCEEDED" &&
        order.paymentStatus !== "PAID"
      ) {
        const nextStatus: StoreOrderStatus = order.requiresShipping
          ? "PAID"
          : "DELIVERED";
        const nextFulfillment: OrderFulfillmentStatus = order.requiresShipping
          ? order.fulfillmentStatus
          : "DELIVERED";

        await tx
          .update(storeOrders)
          .set({
            status: nextStatus,
            paymentStatus: "PAID",
            fulfillmentStatus: nextFulfillment,
            paymentReference: input.paymentReference ?? order.paymentReference,
            paidAt: now,
            deliveredAt: order.requiresShipping ? order.deliveredAt : now,
            updatedAt: now,
          })
          .where(eq(storeOrders.id, order.id));

        await tx
          .update(storeCustomers)
          .set({
            totalSpentMinor: sql`${storeCustomers.totalSpentMinor} + ${order.totalMinor}`,
            updatedAt: now,
          })
          .where(eq(storeCustomers.id, order.customerId));

        await tx
          .update(stores)
          .set({
            paidOrdersCount: sql`${stores.paidOrdersCount} + 1`,
            updatedAt: now,
          })
          .where(eq(stores.id, store.id));

        await tx.insert(storeOrderEvents).values({
          orderId: order.id,
          storeId: store.id,
          actorType: "WEBHOOK",
          title: `Pago acreditado vía webhook (${input.provider})`,
          detail: `Evento ${input.providerEventId}`,
        });
      } else if (
        input.eventType === "PAYMENT_REFUNDED" &&
        order.paymentStatus === "PAID"
      ) {
        await tx
          .update(storeOrders)
          .set({
            status: "CANCELLED",
            paymentStatus: "REFUNDED",
            cancelledAt: order.cancelledAt ?? now,
            updatedAt: now,
          })
          .where(eq(storeOrders.id, order.id));

        await tx
          .update(storeCustomers)
          .set({
            totalSpentMinor: sql`GREATEST(0, ${storeCustomers.totalSpentMinor} - ${order.totalMinor})`,
            updatedAt: now,
          })
          .where(eq(storeCustomers.id, order.customerId));

        await tx.insert(storeOrderEvents).values({
          orderId: order.id,
          storeId: store.id,
          actorType: "WEBHOOK",
          title: `Reembolso confirmado vía webhook (${input.provider})`,
          detail: `Evento ${input.providerEventId}`,
        });
      }

      return { duplicate: false, orderId: order.id };
    });

    const detail = await this.getOrderDetailByIdInternal(
      store.id,
      outcome.orderId,
    );
    return { duplicate: outcome.duplicate, order: detail };
  }

  /**
   * `#102` & `#108` Public Order Confirmation and Tracking Lookup.
   * Authorizes access when either:
   * - `lookupToken` matches the cryptographic order lookup token,
   * - `authenticatedCustomerId` owns the order inside this `store_id`, or
   * - `verifyEmail` matches `order.buyerEmail`.
   */
  async getPublicOrderTracking(input: {
    storeSlug: string;
    orderNumber: string;
    lookupToken?: string | null;
    verifyEmail?: string | null;
    authenticatedCustomerId?: string | null;
  }): Promise<OrderDetailPayload> {
    const store = await this.resolveStoreForPublicCheckout(input.storeSlug);

    const [order] = await this.db
      .select()
      .from(storeOrders)
      .where(
        and(
          eq(storeOrders.storeId, store.id),
          eq(storeOrders.orderNumber, input.orderNumber),
        ),
      )
      .limit(1);

    if (!order) {
      throw new DomainError(
        "ORDER_NOT_FOUND",
        "No encontramos un pedido con ese número en esta tienda.",
        404,
      );
    }

    const tokenMatches =
      Boolean(input.lookupToken) && input.lookupToken === order.lookupToken;
    const customerMatches =
      Boolean(input.authenticatedCustomerId) &&
      input.authenticatedCustomerId === order.customerId;
    const emailMatches =
      Boolean(input.verifyEmail) &&
      input.verifyEmail!.trim().toLowerCase() === order.buyerEmail;

    if (!tokenMatches && !customerMatches && !emailMatches) {
      throw new DomainError(
        "ORDER_VERIFICATION_REQUIRED",
        "Ingresa el correo electrónico con el que realizaste la compra para consultar el seguimiento.",
        403,
      );
    }

    return this.getOrderDetailByIdInternal(store.id, order.id);
  }

  /**
   * One-click realistic order & customer demo seeder using the store's real 20 studio product photos.
   */
  async seedDemoOrdersForStore(input: {
    actorUserId: string;
    storeSlug: string;
  }) {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    let variants = await this.db
      .select({
        variant: catalogProductVariants,
        product: catalogProducts,
      })
      .from(catalogProductVariants)
      .innerJoin(
        catalogProducts,
        eq(catalogProducts.id, catalogProductVariants.productId),
      )
      .where(
        and(
          eq(catalogProductVariants.storeId, store.id),
          eq(catalogProducts.status, "ACTIVE"),
        ),
      )
      .limit(12);

    if (variants.length < 4) {
      await seedDemoCatalogForStore({
        db: this.db,
        actorUserId: input.actorUserId,
        storeSlug: store.slug,
      });
      variants = await this.db
        .select({
          variant: catalogProductVariants,
          product: catalogProducts,
        })
        .from(catalogProductVariants)
        .innerJoin(
          catalogProducts,
          eq(catalogProducts.id, catalogProductVariants.productId),
        )
        .where(
          and(
            eq(catalogProductVariants.storeId, store.id),
            eq(catalogProducts.status, "ACTIVE"),
          ),
        )
        .limit(12);
    }

    if (variants.length === 0) {
      throw new DomainError(
        "NO_ACTIVE_PRODUCTS_FOR_DEMO",
        "Publica al menos un producto activo antes de generar pedidos de demostración.",
        400,
      );
    }

    const demoBlueprints = [
      {
        key: "demo-ord-01",
        buyerName: "Valentina Mendoza",
        buyerEmail: "valentina.mendoza@estudioforma.co",
        buyerPhone: "+57 310 482 1900",
        city: "Bogotá",
        region: "Cundinamarca",
        addressLine1: "Calle 85 # 12-44 Apto 602",
        provider: "MERCADO_PAGO" as const,
        outcome: "INSTANT_APPROVED" as const,
        postTransitions: [
          { action: "START_PROCESSING" as const },
          {
            action: "MARK_SHIPPED" as const,
            trackingCompany: "DHL Express",
            trackingNumber: "DHL-984512039",
          },
          { action: "MARK_DELIVERED" as const },
        ],
        picks: [0, 1],
      },
      {
        key: "demo-ord-02",
        buyerName: "Mateo Salvatierra",
        buyerEmail: "mateo@salvatierralab.mx",
        buyerPhone: "+52 55 4190 8821",
        city: "Ciudad de México",
        region: "CDMX",
        addressLine1: "Av. Álvaro Obregón 185, Roma Norte",
        provider: "STRIPE" as const,
        outcome: "INSTANT_APPROVED" as const,
        postTransitions: [
          { action: "START_PROCESSING" as const },
          {
            action: "MARK_SHIPPED" as const,
            trackingCompany: "FedEx Priority",
            trackingNumber: "FDX-771029384",
          },
        ],
        picks: [2 % variants.length],
      },
      {
        key: "demo-ord-03",
        buyerName: "Camila Ferraro",
        buyerEmail: "cferraro@arquitecturasur.cl",
        buyerPhone: "+56 9 8234 5510",
        city: "Santiago",
        region: "Región Metropolitana",
        addressLine1: " Alonso de Córdova 3788, Vitacura",
        provider: "STRIPE" as const,
        outcome: "INSTANT_APPROVED" as const,
        postTransitions: [{ action: "START_PROCESSING" as const }],
        picks: [3 % variants.length, 0],
      },
      {
        key: "demo-ord-04",
        buyerName: "Valentina Mendoza",
        buyerEmail: "valentina.mendoza@estudioforma.co",
        buyerPhone: "+57 310 482 1900",
        city: "Bogotá",
        region: "Cundinamarca",
        addressLine1: "Calle 85 # 12-44 Apto 602",
        provider: "MERCADO_PAGO" as const,
        outcome: "ASYNC_PENDING" as const,
        postTransitions: [],
        picks: [1 % variants.length],
      },
      {
        key: "demo-ord-05",
        buyerName: "Andrés Villalobos",
        buyerEmail: "avillalobos@monolito.pe",
        buyerPhone: "+51 998 221 740",
        city: "Lima",
        region: "Miraflores",
        addressLine1: "Malecón Cisneros 1240",
        provider: "MANUAL_TRANSFER" as const,
        outcome: "ASYNC_PENDING" as const,
        postTransitions: [],
        picks: [(4 % variants.length)],
      },
      {
        key: "demo-ord-06",
        buyerName: "Sofía Duarte",
        buyerEmail: "sofia.duarte@nordica.uy",
        buyerPhone: "+598 99 310 442",
        city: "Montevideo",
        region: "Montevideo",
        addressLine1: "Bulevar España 2610",
        provider: "STRIPE" as const,
        outcome: "INSTANT_APPROVED" as const,
        postTransitions: [{ action: "CANCEL_ORDER" as const }],
        picks: [(5 % variants.length)],
      },
    ];

    let createdCount = 0;
    for (const bp of demoBlueprints) {
      const items = bp.picks.map((idx) => ({
        variantId: variants[idx]!.variant.id,
        quantity: 1,
      }));

      const placed = await this.placePublicOrder({
        storeSlug: store.slug,
        idempotencyKey: `${store.id}-${bp.key}`,
        items,
        buyerEmail: bp.buyerEmail,
        buyerName: bp.buyerName,
        buyerPhone: bp.buyerPhone,
        shippingAddress: {
          addressLine1: bp.addressLine1,
          city: bp.city,
          region: bp.region,
          countryCode: store.countryCode,
        },
        paymentProvider: bp.provider,
        sandboxOutcome: bp.outcome,
      });

      if (placed.events.length <= 1) {
        createdCount += 1;
        for (const step of bp.postTransitions) {
          await this.transitionMerchantOrder({
            actorUserId: input.actorUserId,
            storeSlug: store.slug,
            orderId: placed.id,
            action: step.action,
            trackingCompany:
              "trackingCompany" in step ? step.trackingCompany : undefined,
            trackingNumber:
              "trackingNumber" in step ? step.trackingNumber : undefined,
            restoreStock: true,
          });
        }
      }
    }

    return { createdCount };
  }
}
