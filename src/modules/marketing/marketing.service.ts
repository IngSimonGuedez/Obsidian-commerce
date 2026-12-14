import { and, desc, eq, sql } from "drizzle-orm";
import { formatUsdMinor } from "@/modules/billing/plan-entitlements";
import { CustomersService } from "@/modules/customers/customers.service";
import { classifyCustomerSegment } from "@/modules/marketing/promotion-evaluator";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  auditLogs,
  catalogProducts,
  catalogProductVariants,
  inventoryMovements,
  saasPlatformCoupons,
  storeAbandonedCarts,
  storeCampaigns,
  storeCoupons,
  storeCustomers,
  storeLoyaltyConfigs,
  storeMemberships,
  storeOrderEvents,
  storeOrderItems,
  storeOrders,
  storeProductReviews,
  storePromotions,
  storeReturnRequests,
  stores,
  type AbandonedCartRecoveryStatus,
  type BuyerSavedAddress,
  type CampaignStatus,
  type CouponDiscountType,
  type CustomerSegmentCode,
  type ProductReviewStatus,
  type PromotionRuleType,
  type ReturnRequestStatus,
  type SaasCouponDiscountType,
  type SaasPlanTier,
  type StoreMemberRole,
} from "@/shared/db/schema";
import { DomainError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";

export interface MarketingWorkspacePayload {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly currencyCode: CurrencyCode;
  };
  readonly role: StoreMemberRole;
  readonly summary: {
    readonly activeCouponsCount: number;
    readonly totalCouponRedemptions: number;
    readonly activePromotionsCount: number;
    readonly openAbandonedCartsCount: number;
    readonly recoverableCartValueFormatted: string;
    readonly sentCampaignsCount: number;
    readonly totalLoyaltyPointsIssued: number;
    readonly pendingReviewsCount: number;
    readonly openReturnsCount: number;
  };
  readonly coupons: ReadonlyArray<{
    readonly id: string;
    readonly code: string;
    readonly description: string;
    readonly discountType: CouponDiscountType;
    readonly discountValue: number;
    readonly discountLabel: string;
    readonly minOrderMinor: number;
    readonly minOrderFormatted: string;
    readonly maxUses: number | null;
    readonly usedCount: number;
    readonly isActive: boolean;
    readonly expiresAt: string | null;
    readonly createdAt: string;
  }>;
  readonly promotions: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly ruleType: PromotionRuleType;
    readonly thresholdValue: number;
    readonly rewardValue: number;
    readonly summaryLabel: string;
    readonly isActive: boolean;
    readonly createdAt: string;
  }>;
  readonly abandonedCarts: ReadonlyArray<{
    readonly id: string;
    readonly buyerName: string;
    readonly buyerEmail: string;
    readonly itemsCount: number;
    readonly cartValueMinor: number;
    readonly cartValueFormatted: string;
    readonly recoveryStatus: AbandonedCartRecoveryStatus;
    readonly reminderSentAt: string | null;
    readonly lastActivityAt: string;
  }>;
  readonly campaigns: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly targetSegment: CustomerSegmentCode;
    readonly subject: string;
    readonly bodyPreview: string;
    readonly status: CampaignStatus;
    readonly recipientsCount: number;
    readonly sentAt: string | null;
    readonly createdAt: string;
  }>;
  readonly loyalty: {
    readonly isEnabled: boolean;
    readonly pointsPerUnit: number;
    readonly unitAmountMinor: number;
    readonly unitAmountFormatted: string;
    readonly redemptionPointsStep: number;
    readonly redemptionDiscountMinor: number;
    readonly redemptionDiscountFormatted: string;
    readonly topMembers: ReadonlyArray<{
      readonly id: string;
      readonly fullName: string;
      readonly email: string;
      readonly loyaltyPointsBalance: number;
      readonly ordersCount: number;
    }>;
  };
  readonly segments: ReadonlyArray<{
    readonly code: Exclude<CustomerSegmentCode, "ALL_CUSTOMERS">;
    readonly label: string;
    readonly description: string;
    readonly customersCount: number;
    readonly totalLtvFormatted: string;
    readonly members: ReadonlyArray<{
      readonly id: string;
      readonly fullName: string;
      readonly email: string;
      readonly ordersCount: number;
      readonly totalSpentFormatted: string;
    }>;
  }>;
  readonly reviews: ReadonlyArray<{
    readonly id: string;
    readonly productId: string;
    readonly productTitle: string;
    readonly customerName: string;
    readonly customerEmail: string;
    readonly rating: number;
    readonly title: string;
    readonly body: string;
    readonly verifiedPurchase: boolean;
    readonly status: ProductReviewStatus;
    readonly merchantReply: string | null;
    readonly createdAt: string;
  }>;
  readonly returns: ReadonlyArray<{
    readonly id: string;
    readonly returnNumber: string;
    readonly orderId: string;
    readonly orderNumber: string;
    readonly buyerEmail: string;
    readonly reason: string;
    readonly refundAmountMinor: number;
    readonly refundAmountFormatted: string;
    readonly restockItems: boolean;
    readonly status: ReturnRequestStatus;
    readonly resolutionNote: string | null;
    readonly resolvedAt: string | null;
    readonly createdAt: string;
  }>;
  readonly recentOrdersForReturns: ReadonlyArray<{
    readonly id: string;
    readonly orderNumber: string;
    readonly buyerEmail: string;
    readonly totalMinor: number;
    readonly totalFormatted: string;
  }>;
}

export interface BuyerAccountPortalPayload {
  readonly buyer: {
    readonly id: string;
    readonly storeSlug: string;
    readonly storeName: string;
    readonly currencyCode: CurrencyCode;
    readonly fullName: string;
    readonly email: string;
    readonly phone: string | null;
    readonly ordersCount: number;
    readonly totalSpentFormatted: string;
    readonly loyaltyPointsBalance: number;
    readonly savedAddresses: ReadonlyArray<BuyerSavedAddress>;
  };
  readonly loyaltyProgram: {
    readonly isEnabled: boolean;
    readonly redemptionPointsStep: number;
    readonly redemptionDiscountFormatted: string;
  };
}

export interface SaasPlatformCouponRow {
  readonly id: string;
  readonly code: string;
  readonly description: string;
  readonly discountType: SaasCouponDiscountType;
  readonly discountValue: number;
  readonly discountLabel: string;
  readonly applicableTiers: readonly SaasPlanTier[];
  readonly maxRedemptions: number | null;
  readonly redeemedCount: number;
  readonly isActive: boolean;
  readonly createdAt: string;
}

/**
 * Multi-Tenant Marketing, Retention, Loyalty, Returns, Buyer Account & SaaS Coupons Service (Epic 010).
 */
export class MarketingService {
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
        "No tienes acceso a las herramientas de marketing de este comercio.",
        403,
      );
    }

    if (requireWrite && row.role === "STAFF") {
      throw new DomainError(
        "INSUFFICIENT_ROLE_PERMISSIONS",
        "El rol STAFF opera en modo lectura y no puede modificar campañas, cupones ni reembolsos.",
        403,
      );
    }

    return row;
  }

  private async ensureLoyaltyConfig(storeId: string, currency: CurrencyCode) {
    const [existing] = await this.db
      .select()
      .from(storeLoyaltyConfigs)
      .where(eq(storeLoyaltyConfigs.storeId, storeId))
      .limit(1);

    if (existing) return existing;

    const unitMinor = currency === "CLP" ? 1000 : currency === "COP" ? 500000 : 100;
    const rewardMinor =
      currency === "CLP" ? 5000 : currency === "COP" ? 2500000 : 500;

    const [created] = await this.db
      .insert(storeLoyaltyConfigs)
      .values({
        storeId,
        isEnabled: true,
        pointsPerUnit: 1,
        unitAmountMinor: unitMinor,
        redemptionPointsStep: 100,
        redemptionDiscountMinor: rewardMinor,
      })
      .returning();

    return created!;
  }

  private async ensureDemoMarketingSeedsIfEmpty(
    storeId: string,
    currency: CurrencyCode,
  ) {
    // Seed 2 realistic abandoned carts & 2 product reviews only if store has catalog products and 0 abandoned carts
    const [[{ abCount }], [{ revCount }], products] = await Promise.all([
      this.db
        .select({ abCount: sql<number>`count(*)::int` })
        .from(storeAbandonedCarts)
        .where(eq(storeAbandonedCarts.storeId, storeId)),
      this.db
        .select({ revCount: sql<number>`count(*)::int` })
        .from(storeProductReviews)
        .where(eq(storeProductReviews.storeId, storeId)),
      this.db
        .select({ id: catalogProducts.id })
        .from(catalogProducts)
        .where(eq(catalogProducts.storeId, storeId))
        .limit(2),
    ]);

    if ((abCount ?? 0) === 0 && products.length > 0) {
      const sampleValA =
        currency === "CLP" ? 145000 : currency === "COP" ? 68000000 : 18500;
      const sampleValB =
        currency === "CLP" ? 89000 : currency === "COP" ? 41000000 : 11200;

      await this.db.insert(storeAbandonedCarts).values([
        {
          storeId,
          buyerName: "Lucía Fernández",
          buyerEmail: "lucia.fernandez@estudio.lat",
          itemsCount: 2,
          cartValueMinor: sampleValA,
          recoveryStatus: "OPEN",
        },
        {
          storeId,
          buyerName: "Mateo Salgado",
          buyerEmail: "mateo@arquitectura.co",
          itemsCount: 1,
          cartValueMinor: sampleValB,
          recoveryStatus: "REMINDER_SENT",
          reminderSentAt: new Date(Date.now() - 3600 * 1000),
        },
      ]);
    }

    if ((revCount ?? 0) === 0 && products.length > 0) {
      await this.db.insert(storeProductReviews).values([
        {
          storeId,
          productId: products[0]!.id,
          customerName: "Sofía Restrepo",
          customerEmail: "sofia@atelier.co",
          rating: 5,
          title: "Acabado mineral impecable",
          body: "La pieza llegó perfectamente protegida y la textura en luz natural supera las fotografías.",
          verifiedPurchase: true,
          status: "APPROVED",
        },
        {
          storeId,
          productId: (products[1] ?? products[0])!.id,
          customerName: "Daniel Ibáñez",
          customerEmail: "daniel@diseno.mx",
          rating: 4,
          title: "Empaque sólido y envío puntual",
          body: "Excelente proporción para escritorio de estudio. Pendiente consultar accesorios adicionales.",
          verifiedPurchase: true,
          status: "PENDING",
        },
      ]);
    }
  }

  /**
   * Unified Multi-Tenant Marketing, Segments, Reviews & Returns Workspace (`#044`, `#048`–`#055`).
   */
  async getMarketingWorkspace(input: {
    actorUserId: string;
    storeSlug: string;
  }): Promise<MarketingWorkspacePayload> {
    const { store, role } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      false,
    );
    const currency = store.defaultCurrencyCode as CurrencyCode;

    const loyaltyCfg = await this.ensureLoyaltyConfig(store.id, currency);
    await this.ensureDemoMarketingSeedsIfEmpty(store.id, currency);

    const [
      couponsRows,
      promosRows,
      abandonedRows,
      campaignsRows,
      customersRows,
      reviewsRows,
      returnsRows,
      recentOrders,
    ] = await Promise.all([
      this.db
        .select()
        .from(storeCoupons)
        .where(eq(storeCoupons.storeId, store.id))
        .orderBy(desc(storeCoupons.createdAt)),
      this.db
        .select()
        .from(storePromotions)
        .where(eq(storePromotions.storeId, store.id))
        .orderBy(desc(storePromotions.createdAt)),
      this.db
        .select()
        .from(storeAbandonedCarts)
        .where(eq(storeAbandonedCarts.storeId, store.id))
        .orderBy(desc(storeAbandonedCarts.lastActivityAt)),
      this.db
        .select()
        .from(storeCampaigns)
        .where(eq(storeCampaigns.storeId, store.id))
        .orderBy(desc(storeCampaigns.createdAt)),
      this.db
        .select()
        .from(storeCustomers)
        .where(eq(storeCustomers.storeId, store.id))
        .orderBy(desc(storeCustomers.totalSpentMinor)),
      this.db
        .select({
          review: storeProductReviews,
          productTitle: catalogProducts.title,
        })
        .from(storeProductReviews)
        .innerJoin(
          catalogProducts,
          eq(catalogProducts.id, storeProductReviews.productId),
        )
        .where(eq(storeProductReviews.storeId, store.id))
        .orderBy(desc(storeProductReviews.createdAt)),
      this.db
        .select({
          ret: storeReturnRequests,
          orderNumber: storeOrders.orderNumber,
        })
        .from(storeReturnRequests)
        .innerJoin(storeOrders, eq(storeOrders.id, storeReturnRequests.orderId))
        .where(eq(storeReturnRequests.storeId, store.id))
        .orderBy(desc(storeReturnRequests.createdAt)),
      this.db
        .select()
        .from(storeOrders)
        .where(
          and(
            eq(storeOrders.storeId, store.id),
            eq(storeOrders.paymentStatus, "PAID"),
          ),
        )
        .orderBy(desc(storeOrders.createdAt))
        .limit(15),
    ]);

    const fmt = (minor: number) =>
      Money.fromMinor(minor, currency).format("es-419");

    const vipThreshold =
      currency === "CLP" ? 250000 : currency === "COP" ? 120000000 : 35000;

    const segmentBuckets: Record<
      Exclude<CustomerSegmentCode, "ALL_CUSTOMERS">,
      {
        label: string;
        description: string;
        totalMinor: number;
        members: Array<{
          id: string;
          fullName: string;
          email: string;
          ordersCount: number;
          totalSpentFormatted: string;
        }>;
      }
    > = {
      VIP: {
        label: "Clientes VIP",
        description: "3+ compras pagadas o alto valor acumulado en la tienda",
        totalMinor: 0,
        members: [],
      },
      REPEAT: {
        label: "Compradores recurrentes",
        description: "2 compras confirmadas con actividad reciente",
        totalMinor: 0,
        members: [],
      },
      FIRST_TIME: {
        label: "Primera compra / Nuevos",
        description: "Clientes con 1 pedido inicial o cuenta recién creada",
        totalMinor: 0,
        members: [],
      },
      AT_RISK: {
        label: "En riesgo / Inactivos (+45 días)",
        description: "Compradores sin actividad reciente candidatos a reactivación",
        totalMinor: 0,
        members: [],
      },
    };

    let totalLoyaltyPointsIssued = 0;
    for (const c of customersRows) {
      totalLoyaltyPointsIssued += c.loyaltyPointsBalance;
      const seg = classifyCustomerSegment({
        ordersCount: c.ordersCount,
        totalSpentMinor: c.totalSpentMinor,
        vipThresholdMinor: vipThreshold,
        lastOrderAt: c.lastOrderAt,
      });
      segmentBuckets[seg].totalMinor += c.totalSpentMinor;
      segmentBuckets[seg].members.push({
        id: c.id,
        fullName: c.fullName,
        email: c.email,
        ordersCount: c.ordersCount,
        totalSpentFormatted: fmt(c.totalSpentMinor),
      });
    }

    const openAbandoned = abandonedRows.filter(
      (a) => a.recoveryStatus !== "RECOVERED",
    );
    const recoverableMinor = openAbandoned.reduce(
      (acc, a) => acc + a.cartValueMinor,
      0,
    );

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        currencyCode: currency,
      },
      role,
      summary: {
        activeCouponsCount: couponsRows.filter((c) => c.isActive).length,
        totalCouponRedemptions: couponsRows.reduce(
          (acc, c) => acc + c.usedCount,
          0,
        ),
        activePromotionsCount: promosRows.filter((p) => p.isActive).length,
        openAbandonedCartsCount: openAbandoned.length,
        recoverableCartValueFormatted: fmt(recoverableMinor),
        sentCampaignsCount: campaignsRows.filter((c) => c.status === "SENT")
          .length,
        totalLoyaltyPointsIssued,
        pendingReviewsCount: reviewsRows.filter(
          (r) => r.review.status === "PENDING",
        ).length,
        openReturnsCount: returnsRows.filter(
          (r) => r.ret.status === "REQUESTED",
        ).length,
      },
      coupons: couponsRows.map((c) => ({
        id: c.id,
        code: c.code,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        discountLabel:
          c.discountType === "PERCENTAGE"
            ? `${(c.discountValue / 100).toFixed(0)}% dto.`
            : `${fmt(c.discountValue)} dto.`,
        minOrderMinor: c.minOrderMinor,
        minOrderFormatted: fmt(c.minOrderMinor),
        maxUses: c.maxUses,
        usedCount: c.usedCount,
        isActive: c.isActive,
        expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
        createdAt: c.createdAt.toISOString(),
      })),
      promotions: promosRows.map((p) => ({
        id: p.id,
        name: p.name,
        ruleType: p.ruleType,
        thresholdValue: p.thresholdValue,
        rewardValue: p.rewardValue,
        summaryLabel:
          p.ruleType === "FREE_SHIPPING_THRESHOLD"
            ? `Envío gratis desde ${fmt(p.thresholdValue)}`
            : p.ruleType === "VOLUME_QUANTITY_PERCENT"
              ? `${(p.rewardValue / 100).toFixed(0)}% dto. comprando ${p.thresholdValue}+ unidades`
              : `${(p.rewardValue / 100).toFixed(0)}% dto. en pedidos desde ${fmt(p.thresholdValue)}`,
        isActive: p.isActive,
        createdAt: p.createdAt.toISOString(),
      })),
      abandonedCarts: abandonedRows.map((a) => ({
        id: a.id,
        buyerName: a.buyerName,
        buyerEmail: a.buyerEmail,
        itemsCount: a.itemsCount,
        cartValueMinor: a.cartValueMinor,
        cartValueFormatted: fmt(a.cartValueMinor),
        recoveryStatus: a.recoveryStatus,
        reminderSentAt: a.reminderSentAt
          ? a.reminderSentAt.toISOString()
          : null,
        lastActivityAt: a.lastActivityAt.toISOString(),
      })),
      campaigns: campaignsRows.map((c) => ({
        id: c.id,
        name: c.name,
        targetSegment: c.targetSegment,
        subject: c.subject,
        bodyPreview: c.bodyPreview,
        status: c.status,
        recipientsCount: c.recipientsCount,
        sentAt: c.sentAt ? c.sentAt.toISOString() : null,
        createdAt: c.createdAt.toISOString(),
      })),
      loyalty: {
        isEnabled: loyaltyCfg.isEnabled,
        pointsPerUnit: loyaltyCfg.pointsPerUnit,
        unitAmountMinor: loyaltyCfg.unitAmountMinor,
        unitAmountFormatted: fmt(loyaltyCfg.unitAmountMinor),
        redemptionPointsStep: loyaltyCfg.redemptionPointsStep,
        redemptionDiscountMinor: loyaltyCfg.redemptionDiscountMinor,
        redemptionDiscountFormatted: fmt(loyaltyCfg.redemptionDiscountMinor),
        topMembers: [...customersRows]
          .sort((a, b) => b.loyaltyPointsBalance - a.loyaltyPointsBalance)
          .slice(0, 8)
          .map((m) => ({
            id: m.id,
            fullName: m.fullName,
            email: m.email,
            loyaltyPointsBalance: m.loyaltyPointsBalance,
            ordersCount: m.ordersCount,
          })),
      },
      segments: (
        ["VIP", "REPEAT", "FIRST_TIME", "AT_RISK"] as const
      ).map((code) => ({
        code,
        label: segmentBuckets[code].label,
        description: segmentBuckets[code].description,
        customersCount: segmentBuckets[code].members.length,
        totalLtvFormatted: fmt(segmentBuckets[code].totalMinor),
        members: segmentBuckets[code].members.slice(0, 10),
      })),
      reviews: reviewsRows.map(({ review, productTitle }) => ({
        id: review.id,
        productId: review.productId,
        productTitle,
        customerName: review.customerName,
        customerEmail: review.customerEmail,
        rating: review.rating,
        title: review.title,
        body: review.body,
        verifiedPurchase: review.verifiedPurchase,
        status: review.status,
        merchantReply: review.merchantReply,
        createdAt: review.createdAt.toISOString(),
      })),
      returns: returnsRows.map(({ ret, orderNumber }) => ({
        id: ret.id,
        returnNumber: ret.returnNumber,
        orderId: ret.orderId,
        orderNumber,
        buyerEmail: ret.buyerEmail,
        reason: ret.reason,
        refundAmountMinor: ret.refundAmountMinor,
        refundAmountFormatted: fmt(ret.refundAmountMinor),
        restockItems: ret.restockItems,
        status: ret.status,
        resolutionNote: ret.resolutionNote,
        resolvedAt: ret.resolvedAt ? ret.resolvedAt.toISOString() : null,
        createdAt: ret.createdAt.toISOString(),
      })),
      recentOrdersForReturns: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        buyerEmail: o.buyerEmail,
        totalMinor: o.totalMinor,
        totalFormatted: fmt(o.totalMinor),
      })),
    };
  }

  /**
   * `#051` Creates a store coupon enforcing store-scoped code uniqueness (`CB-03`).
   */
  async createStoreCoupon(input: {
    actorUserId: string;
    storeSlug: string;
    code: string;
    description?: string;
    discountType: CouponDiscountType;
    discountValue: number;
    minOrderMinor?: number;
    maxUses?: number | null;
    expiresAt?: string | null;
  }): Promise<MarketingWorkspacePayload> {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );
    const normalizedCode = input.code.trim().toUpperCase();

    const [dup] = await this.db
      .select({ id: storeCoupons.id })
      .from(storeCoupons)
      .where(
        and(
          eq(storeCoupons.storeId, store.id),
          eq(storeCoupons.code, normalizedCode),
        ),
      )
      .limit(1);

    if (dup) {
      throw new DomainError(
        "COUPON_CODE_ALREADY_EXISTS",
        `El código ${normalizedCode} ya existe en este comercio.`,
        409,
      );
    }

    await this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(storeCoupons)
        .values({
          storeId: store.id,
          code: normalizedCode,
          description: (input.description ?? "").trim(),
          discountType: input.discountType,
          discountValue: input.discountValue,
          minOrderMinor: input.minOrderMinor ?? 0,
          maxUses: input.maxUses ?? null,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
          isActive: true,
        })
        .returning();

      await tx.insert(auditLogs).values({
        storeId: store.id,
        actorUserId: input.actorUserId,
        action: "STORE_COUPON_CREATED",
        entityType: "store_coupons",
        entityId: created!.id,
        metadata: { code: normalizedCode, discountType: input.discountType },
      });
    });

    return this.getMarketingWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  async toggleStoreCoupon(input: {
    actorUserId: string;
    storeSlug: string;
    couponId: string;
    isActive: boolean;
  }): Promise<MarketingWorkspacePayload> {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    await this.db
      .update(storeCoupons)
      .set({ isActive: input.isActive })
      .where(
        and(
          eq(storeCoupons.id, input.couponId),
          eq(storeCoupons.storeId, store.id),
        ),
      );

    return this.getMarketingWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `#052` Creates an automatic promotional rule.
   */
  async createStorePromotion(input: {
    actorUserId: string;
    storeSlug: string;
    name: string;
    ruleType: PromotionRuleType;
    thresholdValue: number;
    rewardValue: number;
  }): Promise<MarketingWorkspacePayload> {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    await this.db.insert(storePromotions).values({
      storeId: store.id,
      name: input.name.trim(),
      ruleType: input.ruleType,
      thresholdValue: input.thresholdValue,
      rewardValue: input.rewardValue,
      isActive: true,
    });

    return this.getMarketingWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  async toggleStorePromotion(input: {
    actorUserId: string;
    storeSlug: string;
    promotionId: string;
    isActive: boolean;
  }): Promise<MarketingWorkspacePayload> {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    await this.db
      .update(storePromotions)
      .set({ isActive: input.isActive })
      .where(
        and(
          eq(storePromotions.id, input.promotionId),
          eq(storePromotions.storeId, store.id),
        ),
      );

    return this.getMarketingWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `#053` Dispatches an abandoned cart recovery reminder.
   */
  async sendAbandonedCartReminder(input: {
    actorUserId: string;
    storeSlug: string;
    cartId: string;
  }): Promise<MarketingWorkspacePayload> {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    await this.db
      .update(storeAbandonedCarts)
      .set({
        recoveryStatus: "REMINDER_SENT",
        reminderSentAt: new Date(),
      })
      .where(
        and(
          eq(storeAbandonedCarts.id, input.cartId),
          eq(storeAbandonedCarts.storeId, store.id),
        ),
      );

    return this.getMarketingWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `#054` Creates and optionally dispatches a segmented customer campaign.
   */
  async createCampaign(input: {
    actorUserId: string;
    storeSlug: string;
    name: string;
    targetSegment: CustomerSegmentCode;
    subject: string;
    bodyPreview: string;
    sendNow?: boolean;
  }): Promise<MarketingWorkspacePayload> {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    const [{ custCount }] = await this.db
      .select({ custCount: sql<number>`count(*)::int` })
      .from(storeCustomers)
      .where(eq(storeCustomers.storeId, store.id));

    const sendImmediately = input.sendNow !== false;

    await this.db.insert(storeCampaigns).values({
      storeId: store.id,
      name: input.name.trim(),
      targetSegment: input.targetSegment,
      subject: input.subject.trim(),
      bodyPreview: input.bodyPreview.trim(),
      status: sendImmediately ? "SENT" : "DRAFT",
      recipientsCount: sendImmediately ? Math.max(1, custCount ?? 0) : 0,
      sentAt: sendImmediately ? new Date() : null,
    });

    return this.getMarketingWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `#055` Updates per-store loyalty points rules.
   */
  async updateLoyaltyConfig(input: {
    actorUserId: string;
    storeSlug: string;
    isEnabled: boolean;
    pointsPerUnit: number;
    unitAmountMinor: number;
    redemptionPointsStep: number;
    redemptionDiscountMinor: number;
  }): Promise<MarketingWorkspacePayload> {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );
    await this.ensureLoyaltyConfig(
      store.id,
      store.defaultCurrencyCode as CurrencyCode,
    );

    await this.db
      .update(storeLoyaltyConfigs)
      .set({
        isEnabled: input.isEnabled,
        pointsPerUnit: input.pointsPerUnit,
        unitAmountMinor: input.unitAmountMinor,
        redemptionPointsStep: input.redemptionPointsStep,
        redemptionDiscountMinor: input.redemptionDiscountMinor,
        updatedAt: new Date(),
      })
      .where(eq(storeLoyaltyConfigs.storeId, store.id));

    return this.getMarketingWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `#049` Moderates a buyer product review (`APPROVED` / `HIDDEN` / `PENDING` + official merchant reply).
   */
  async moderateProductReview(input: {
    actorUserId: string;
    storeSlug: string;
    reviewId: string;
    status: ProductReviewStatus;
    merchantReply?: string | null;
  }): Promise<MarketingWorkspacePayload> {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    await this.db
      .update(storeProductReviews)
      .set({
        status: input.status,
        merchantReply:
          input.merchantReply && input.merchantReply.trim().length > 0
            ? input.merchantReply.trim()
            : null,
      })
      .where(
        and(
          eq(storeProductReviews.id, input.reviewId),
          eq(storeProductReviews.storeId, store.id),
        ),
      );

    return this.getMarketingWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `#044` Registers a post-sale return request against an existing store order.
   */
  async createReturnRequest(input: {
    actorUserId: string;
    storeSlug: string;
    orderId: string;
    reason: string;
    refundAmountMinor: number;
    restockItems: boolean;
  }): Promise<MarketingWorkspacePayload> {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    const [order] = await this.db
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
        "El pedido indicado no pertenece a este comercio.",
        404,
      );
    }

    const [{ retCount }] = await this.db
      .select({ retCount: sql<number>`count(*)::int` })
      .from(storeReturnRequests)
      .where(eq(storeReturnRequests.storeId, store.id));

    const returnNumber = `RMA-${new Date().getUTCFullYear()}-${String((retCount ?? 0) + 1).padStart(4, "0")}`;
    const cappedRefund = Math.min(order.totalMinor, input.refundAmountMinor);

    await this.db.insert(storeReturnRequests).values({
      storeId: store.id,
      orderId: order.id,
      returnNumber,
      buyerEmail: order.buyerEmail,
      reason: input.reason.trim(),
      refundAmountMinor: cappedRefund,
      restockItems: input.restockItems,
      status: "REQUESTED",
    });

    return this.getMarketingWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  /**
   * `#044` (`RF-02` / `CB-02`) Resolves a return request:
   * On `APPROVE_REFUND` with `restockItems = true`, atomically restores physical stock in Kardex (`RETURN`)
   * and marks `store_orders.paymentStatus = 'REFUNDED'`. Blocks double execution (`CB-02`).
   */
  async resolveReturnRequest(input: {
    actorUserId: string;
    storeSlug: string;
    returnId: string;
    decision: "APPROVE_REFUND" | "REJECT";
    resolutionNote: string;
  }): Promise<MarketingWorkspacePayload> {
    const { store } = await this.assertMerchantAccess(
      input.actorUserId,
      input.storeSlug,
      true,
    );

    const [ret] = await this.db
      .select()
      .from(storeReturnRequests)
      .where(
        and(
          eq(storeReturnRequests.id, input.returnId),
          eq(storeReturnRequests.storeId, store.id),
        ),
      )
      .limit(1);

    if (!ret) {
      throw new DomainError(
        "RETURN_REQUEST_NOT_FOUND",
        "Solicitud de devolución no encontrada.",
        404,
      );
    }

    // CB-02: Prevent double restock / double refund
    if (ret.status !== "REQUESTED") {
      throw new DomainError(
        "RETURN_ALREADY_RESOLVED",
        "Esta solicitud de devolución ya fue procesada anteriormente.",
        409,
      );
    }

    const now = new Date();
    const nextStatus: ReturnRequestStatus =
      input.decision === "APPROVE_REFUND" ? "APPROVED_REFUNDED" : "REJECTED";

    await this.db.transaction(async (tx) => {
      await tx
        .update(storeReturnRequests)
        .set({
          status: nextStatus,
          resolutionNote: input.resolutionNote.trim(),
          resolvedAt: now,
        })
        .where(eq(storeReturnRequests.id, ret.id));

      if (input.decision === "APPROVE_REFUND") {
        await tx
          .update(storeOrders)
          .set({
            paymentStatus: "REFUNDED",
            updatedAt: now,
          })
          .where(eq(storeOrders.id, ret.orderId));

        await tx.insert(storeOrderEvents).values({
          orderId: ret.orderId,
          storeId: store.id,
          actorType: "MERCHANT",
          title: `Devolución ${ret.returnNumber} aprobada y reembolsada`,
          detail: input.resolutionNote.trim(),
        });

        if (ret.restockItems) {
          const orderItems = await tx
            .select()
            .from(storeOrderItems)
            .where(eq(storeOrderItems.orderId, ret.orderId));

          for (const item of orderItems) {
            if (
              item.productKind === "PHYSICAL" &&
              item.variantId &&
              item.productId
            ) {
              const [variant] = await tx
                .select()
                .from(catalogProductVariants)
                .where(
                  and(
                    eq(catalogProductVariants.id, item.variantId),
                    eq(catalogProductVariants.storeId, store.id),
                  ),
                )
                .limit(1);

              if (variant) {
                const prevStock = variant.stockOnHand;
                const nextStock = prevStock + item.quantity;

                await tx
                  .update(catalogProductVariants)
                  .set({ stockOnHand: nextStock, updatedAt: now })
                  .where(eq(catalogProductVariants.id, variant.id));

                await tx.insert(inventoryMovements).values({
                  storeId: store.id,
                  productId: item.productId,
                  variantId: variant.id,
                  actorUserId: input.actorUserId,
                  reason: "RETURN",
                  deltaQuantity: item.quantity,
                  previousStock: prevStock,
                  newStock: nextStock,
                  note: `Reingreso por devolución ${ret.returnNumber}`,
                });
              }
            }
          }
        }
      }

      await tx.insert(auditLogs).values({
        storeId: store.id,
        actorUserId: input.actorUserId,
        action:
          input.decision === "APPROVE_REFUND"
            ? "STORE_RETURN_APPROVED_REFUNDED"
            : "STORE_RETURN_REJECTED",
        entityType: "store_return_requests",
        entityId: ret.id,
        metadata: {
          returnNumber: ret.returnNumber,
          restocked: input.decision === "APPROVE_REFUND" && ret.restockItems,
        },
      });
    });

    return this.getMarketingWorkspace({
      actorUserId: input.actorUserId,
      storeSlug: input.storeSlug,
    });
  }

  // ---------------------------------------------------------------------------
  // PUBLIC BUYER ACCOUNT PORTAL (`#106` Profile + Loyalty & `#109` Saved Addresses)
  // ---------------------------------------------------------------------------

  async getAuthenticatedBuyerPortal(input: {
    storeSlug: string;
    rawSessionToken: string | null;
  }): Promise<BuyerAccountPortalPayload> {
    const buyer = await new CustomersService(this.db).resolveBuyerSession(input);
    if (!buyer) {
      throw new DomainError(
        "BUYER_UNAUTHORIZED",
        "Inicia sesión como comprador para acceder a tu cuenta.",
        401,
      );
    }

    const [[store], [customerRow]] = await Promise.all([
      this.db
        .select()
        .from(stores)
        .where(eq(stores.id, buyer.storeId))
        .limit(1),
      this.db
        .select()
        .from(storeCustomers)
        .where(
          and(
            eq(storeCustomers.id, buyer.id),
            eq(storeCustomers.storeId, buyer.storeId),
          ),
        )
        .limit(1),
    ]);

    if (!store || !customerRow) {
      throw new DomainError("BUYER_NOT_FOUND", "Cuenta no encontrada.", 404);
    }

    const currency = store.defaultCurrencyCode as CurrencyCode;
    const loyaltyCfg = await this.ensureLoyaltyConfig(store.id, currency);
    const fmt = (minor: number) =>
      Money.fromMinor(minor, currency).format("es-419");

    // Seed initial defaultShippingAddress into savedAddresses if empty
    let savedAddresses = customerRow.savedAddresses ?? [];
    if (savedAddresses.length === 0 && customerRow.defaultShippingAddress) {
      savedAddresses = [
        {
          id: "addr-default",
          label: "Principal",
          recipientName: customerRow.fullName,
          phone: customerRow.phone ?? "",
          ...customerRow.defaultShippingAddress,
          isDefault: true,
        },
      ];
    }

    return {
      buyer: {
        id: customerRow.id,
        storeSlug: store.slug,
        storeName: store.name,
        currencyCode: currency,
        fullName: customerRow.fullName,
        email: customerRow.email,
        phone: customerRow.phone,
        ordersCount: customerRow.ordersCount,
        totalSpentFormatted: fmt(customerRow.totalSpentMinor),
        loyaltyPointsBalance: customerRow.loyaltyPointsBalance,
        savedAddresses,
      },
      loyaltyProgram: {
        isEnabled: loyaltyCfg.isEnabled,
        redemptionPointsStep: loyaltyCfg.redemptionPointsStep,
        redemptionDiscountFormatted: fmt(loyaltyCfg.redemptionDiscountMinor),
      },
    };
  }

  async updateBuyerProfile(input: {
    storeSlug: string;
    rawSessionToken: string | null;
    fullName: string;
    phone?: string | null;
  }): Promise<BuyerAccountPortalPayload> {
    const current = await this.getAuthenticatedBuyerPortal({
      storeSlug: input.storeSlug,
      rawSessionToken: input.rawSessionToken,
    });

    await this.db
      .update(storeCustomers)
      .set({
        fullName: input.fullName.trim(),
        phone:
          input.phone && input.phone.trim().length > 0
            ? input.phone.trim()
            : null,
        updatedAt: new Date(),
      })
      .where(eq(storeCustomers.id, current.buyer.id));

    return this.getAuthenticatedBuyerPortal({
      storeSlug: input.storeSlug,
      rawSessionToken: input.rawSessionToken,
    });
  }

  async upsertBuyerSavedAddress(input: {
    storeSlug: string;
    rawSessionToken: string | null;
    address: Omit<BuyerSavedAddress, "id"> & { id?: string };
  }): Promise<BuyerAccountPortalPayload> {
    const current = await this.getAuthenticatedBuyerPortal({
      storeSlug: input.storeSlug,
      rawSessionToken: input.rawSessionToken,
    });

    const existing = [...current.buyer.savedAddresses];
    const addrId =
      input.address.id && input.address.id.trim().length > 0
        ? input.address.id.trim()
        : `addr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

    const makeDefault = existing.length === 0 || Boolean(input.address.isDefault);
    const normalized: BuyerSavedAddress = {
      id: addrId,
      label: input.address.label.trim(),
      recipientName: input.address.recipientName.trim(),
      phone: input.address.phone?.trim() ?? "",
      addressLine1: input.address.addressLine1.trim(),
      addressLine2: input.address.addressLine2?.trim() ?? "",
      city: input.address.city.trim(),
      region: input.address.region.trim(),
      postalCode: input.address.postalCode?.trim() ?? "",
      countryCode: input.address.countryCode.trim().toUpperCase(),
      isDefault: makeDefault,
    };

    const nextList = existing.some((a) => a.id === addrId)
      ? existing.map((a) =>
          a.id === addrId
            ? normalized
            : makeDefault
              ? { ...a, isDefault: false }
              : a,
        )
      : [
          ...(makeDefault
            ? existing.map((a) => ({ ...a, isDefault: false }))
            : existing),
          normalized,
        ];

    const defaultAddr = nextList.find((a) => a.isDefault) ?? nextList[0] ?? null;

    await this.db
      .update(storeCustomers)
      .set({
        savedAddresses: nextList,
        defaultShippingAddress: defaultAddr
          ? {
              addressLine1: defaultAddr.addressLine1,
              addressLine2: defaultAddr.addressLine2,
              city: defaultAddr.city,
              region: defaultAddr.region,
              postalCode: defaultAddr.postalCode,
              countryCode: defaultAddr.countryCode,
            }
          : null,
        updatedAt: new Date(),
      })
      .where(eq(storeCustomers.id, current.buyer.id));

    return this.getAuthenticatedBuyerPortal({
      storeSlug: input.storeSlug,
      rawSessionToken: input.rawSessionToken,
    });
  }

  async removeBuyerSavedAddress(input: {
    storeSlug: string;
    rawSessionToken: string | null;
    addressId: string;
  }): Promise<BuyerAccountPortalPayload> {
    const current = await this.getAuthenticatedBuyerPortal({
      storeSlug: input.storeSlug,
      rawSessionToken: input.rawSessionToken,
    });

    let remaining = current.buyer.savedAddresses.filter(
      (a) => a.id !== input.addressId,
    );
    if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
      remaining = remaining.map((a, idx) =>
        idx === 0 ? { ...a, isDefault: true } : a,
      );
    }

    const defaultAddr = remaining.find((a) => a.isDefault) ?? null;

    await this.db
      .update(storeCustomers)
      .set({
        savedAddresses: remaining,
        defaultShippingAddress: defaultAddr
          ? {
              addressLine1: defaultAddr.addressLine1,
              addressLine2: defaultAddr.addressLine2,
              city: defaultAddr.city,
              region: defaultAddr.region,
              postalCode: defaultAddr.postalCode,
              countryCode: defaultAddr.countryCode,
            }
          : null,
        updatedAt: new Date(),
      })
      .where(eq(storeCustomers.id, current.buyer.id));

    return this.getAuthenticatedBuyerPortal({
      storeSlug: input.storeSlug,
      rawSessionToken: input.rawSessionToken,
    });
  }

  // ---------------------------------------------------------------------------
  // SUPERADMIN GLOBAL SAAS COUPONS (`#124` · `RF-05`)
  // ---------------------------------------------------------------------------

  async listSaasPlatformCoupons(
    actorUserId: string,
  ): Promise<ReadonlyArray<SaasPlatformCouponRow>> {
    await new SuperadminService(this.db).assertSuperadmin(actorUserId);

    const rows = await this.db
      .select()
      .from(saasPlatformCoupons)
      .orderBy(desc(saasPlatformCoupons.createdAt));

    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      description: r.description,
      discountType: r.discountType,
      discountValue: r.discountValue,
      discountLabel:
        r.discountType === "PERCENTAGE"
          ? `${(r.discountValue / 100).toFixed(0)}% dto.`
          : `${formatUsdMinor(r.discountValue)} dto.`,
      applicableTiers: r.applicableTiers,
      maxRedemptions: r.maxRedemptions,
      redeemedCount: r.redeemedCount,
      isActive: r.isActive,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async createSaasPlatformCoupon(input: {
    actorUserId: string;
    code: string;
    description?: string;
    discountType: SaasCouponDiscountType;
    discountValue: number;
    applicableTiers: SaasPlanTier[];
    maxRedemptions?: number | null;
  }): Promise<ReadonlyArray<SaasPlatformCouponRow>> {
    await new SuperadminService(this.db).assertSuperadmin(input.actorUserId);
    const normalizedCode = input.code.trim().toUpperCase();

    const [dup] = await this.db
      .select({ id: saasPlatformCoupons.id })
      .from(saasPlatformCoupons)
      .where(eq(saasPlatformCoupons.code, normalizedCode))
      .limit(1);

    if (dup) {
      throw new DomainError(
        "SAAS_COUPON_ALREADY_EXISTS",
        `El cupón SaaS ${normalizedCode} ya existe en la plataforma.`,
        409,
      );
    }

    await this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(saasPlatformCoupons)
        .values({
          code: normalizedCode,
          description: (input.description ?? "").trim(),
          discountType: input.discountType,
          discountValue: input.discountValue,
          applicableTiers: input.applicableTiers,
          maxRedemptions: input.maxRedemptions ?? null,
          isActive: true,
        })
        .returning();

      await tx.insert(auditLogs).values({
        storeId: null,
        actorUserId: input.actorUserId,
        action: "SUPERADMIN_SAAS_COUPON_CREATED",
        entityType: "saas_platform_coupons",
        entityId: created!.id,
        metadata: {
          code: normalizedCode,
          discountType: input.discountType,
          discountValue: input.discountValue,
        },
      });
    });

    return this.listSaasPlatformCoupons(input.actorUserId);
  }

  async toggleSaasPlatformCoupon(input: {
    actorUserId: string;
    couponId: string;
    isActive: boolean;
  }): Promise<ReadonlyArray<SaasPlatformCouponRow>> {
    await new SuperadminService(this.db).assertSuperadmin(input.actorUserId);

    await this.db.transaction(async (tx) => {
      await tx
        .update(saasPlatformCoupons)
        .set({ isActive: input.isActive })
        .where(eq(saasPlatformCoupons.id, input.couponId));

      await tx.insert(auditLogs).values({
        storeId: null,
        actorUserId: input.actorUserId,
        action: "SUPERADMIN_SAAS_COUPON_TOGGLED",
        entityType: "saas_platform_coupons",
        entityId: input.couponId,
        metadata: { isActive: input.isActive },
      });
    });

    return this.listSaasPlatformCoupons(input.actorUserId);
  }
}
