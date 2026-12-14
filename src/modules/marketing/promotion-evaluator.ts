import type {
  CouponDiscountType,
  CustomerSegmentCode,
  PromotionRuleType,
} from "@/shared/db/schema";

export interface EvaluatableCoupon {
  readonly code: string;
  readonly discountType: CouponDiscountType;
  readonly discountValue: number;
  readonly minOrderMinor: number;
  readonly maxUses: number | null;
  readonly usedCount: number;
  readonly isActive: boolean;
  readonly expiresAt: Date | null;
}

export interface CouponEvaluationOutcome {
  readonly valid: boolean;
  readonly discountMinor: number;
  readonly finalSubtotalMinor: number;
  readonly rejectionReason: string | null;
}

/**
 * Pure integer minor-unit coupon evaluator (`RF-01` / `CB-01`).
 * Never generates floating-point drift and always caps discount at `subtotalMinor` (`total >= 0`).
 */
export function evaluateStoreCoupon(params: {
  coupon: EvaluatableCoupon;
  subtotalMinor: number;
  now?: Date;
}): CouponEvaluationOutcome {
  const { coupon } = params;
  const subtotal = Math.max(0, Math.trunc(params.subtotalMinor));
  const now = params.now ?? new Date();

  if (!coupon.isActive) {
    return {
      valid: false,
      discountMinor: 0,
      finalSubtotalMinor: subtotal,
      rejectionReason: "Este cupón se encuentra pausado.",
    };
  }

  if (coupon.expiresAt && coupon.expiresAt.getTime() <= now.getTime()) {
    return {
      valid: false,
      discountMinor: 0,
      finalSubtotalMinor: subtotal,
      rejectionReason: "La vigencia de este cupón ha expirado.",
    };
  }

  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return {
      valid: false,
      discountMinor: 0,
      finalSubtotalMinor: subtotal,
      rejectionReason: "Este cupón alcanzó su límite máximo de canjes.",
    };
  }

  if (subtotal < coupon.minOrderMinor) {
    return {
      valid: false,
      discountMinor: 0,
      finalSubtotalMinor: subtotal,
      rejectionReason: "El carrito no alcanza el monto mínimo requerido por el cupón.",
    };
  }

  let rawDiscount = 0;
  if (coupon.discountType === "PERCENTAGE") {
    // `discountValue` in basis points: 1500 = 15.00%
    const bps = Math.min(10000, Math.max(0, Math.trunc(coupon.discountValue)));
    rawDiscount = Math.round((subtotal * bps) / 10000);
  } else {
    rawDiscount = Math.max(0, Math.trunc(coupon.discountValue));
  }

  // CB-01: Cap discount at subtotal so order never goes negative
  const discountMinor = Math.min(subtotal, rawDiscount);
  return {
    valid: true,
    discountMinor,
    finalSubtotalMinor: subtotal - discountMinor,
    rejectionReason: null,
  };
}

export interface EvaluatableAutoPromotion {
  readonly name: string;
  readonly ruleType: PromotionRuleType;
  readonly thresholdValue: number;
  readonly rewardValue: number;
  readonly isActive: boolean;
}

export function evaluateAutomaticPromotions(params: {
  promotions: readonly EvaluatableAutoPromotion[];
  subtotalMinor: number;
  totalQuantity: number;
}): {
  readonly discountMinor: number;
  readonly freeShippingUnlocked: boolean;
  readonly appliedPromotionNames: readonly string[];
} {
  const subtotal = Math.max(0, Math.trunc(params.subtotalMinor));
  let bestDiscount = 0;
  let freeShippingUnlocked = false;
  const applied: string[] = [];

  for (const promo of params.promotions) {
    if (!promo.isActive) continue;

    if (
      promo.ruleType === "MIN_SUBTOTAL_PERCENT" &&
      subtotal >= promo.thresholdValue
    ) {
      const bps = Math.min(10000, Math.max(0, promo.rewardValue));
      const candidate = Math.round((subtotal * bps) / 10000);
      if (candidate > bestDiscount) {
        bestDiscount = candidate;
      }
      applied.push(promo.name);
    } else if (
      promo.ruleType === "VOLUME_QUANTITY_PERCENT" &&
      params.totalQuantity >= promo.thresholdValue
    ) {
      const bps = Math.min(10000, Math.max(0, promo.rewardValue));
      const candidate = Math.round((subtotal * bps) / 10000);
      if (candidate > bestDiscount) {
        bestDiscount = candidate;
      }
      applied.push(promo.name);
    } else if (
      promo.ruleType === "FREE_SHIPPING_THRESHOLD" &&
      subtotal >= promo.thresholdValue
    ) {
      freeShippingUnlocked = true;
      applied.push(promo.name);
    }
  }

  return {
    discountMinor: Math.min(subtotal, bestDiscount),
    freeShippingUnlocked,
    appliedPromotionNames: applied,
  };
}

/**
 * `#048` Dynamic Customer Segment Classifier (`VIP`, `REPEAT`, `FIRST_TIME`, `AT_RISK`).
 */
export function classifyCustomerSegment(params: {
  ordersCount: number;
  totalSpentMinor: number;
  vipThresholdMinor: number;
  lastOrderAt: Date | null;
  now?: Date;
}): Exclude<CustomerSegmentCode, "ALL_CUSTOMERS"> {
  const now = params.now ?? new Date();
  const inactiveCutoffMs = 45 * 24 * 60 * 60 * 1000;

  if (
    params.ordersCount >= 3 ||
    (params.vipThresholdMinor > 0 &&
      params.totalSpentMinor >= params.vipThresholdMinor)
  ) {
    return "VIP";
  }

  if (
    params.lastOrderAt &&
    now.getTime() - params.lastOrderAt.getTime() > inactiveCutoffMs
  ) {
    return "AT_RISK";
  }

  if (params.ordersCount >= 2) {
    return "REPEAT";
  }

  return "FIRST_TIME";
}
