import type { SaasPlanTier } from "@/shared/db/schema";

export interface PlanEntitlementLimits {
  readonly planTier: SaasPlanTier;
  readonly maxProducts: number | null;
  readonly maxImagesPerProduct: number;
  readonly maxOptionAxesPerProduct: number;
  readonly maxVariantsPerProduct: number;
}

export const PLAN_ENTITLEMENTS_MAP: Record<SaasPlanTier, PlanEntitlementLimits> = {
  FREE: {
    planTier: "FREE",
    maxProducts: 25,
    maxImagesPerProduct: 8,
    maxOptionAxesPerProduct: 3,
    maxVariantsPerProduct: 60,
  },
  STARTER: {
    planTier: "STARTER",
    maxProducts: 250,
    maxImagesPerProduct: 8,
    maxOptionAxesPerProduct: 3,
    maxVariantsPerProduct: 60,
  },
  PROFESSIONAL: {
    planTier: "PROFESSIONAL",
    maxProducts: 2500,
    maxImagesPerProduct: 8,
    maxOptionAxesPerProduct: 3,
    maxVariantsPerProduct: 60,
  },
  ENTERPRISE: {
    planTier: "ENTERPRISE",
    maxProducts: null,
    maxImagesPerProduct: 8,
    maxOptionAxesPerProduct: 3,
    maxVariantsPerProduct: 60,
  },
};

/**
 * Pure isomorphic resolver for per-plan SaaS limits (`#031`–`#036`, `#085`).
 */
export function resolvePlanEntitlements(
  planTier: SaasPlanTier,
): PlanEntitlementLimits {
  return PLAN_ENTITLEMENTS_MAP[planTier] ?? PLAN_ENTITLEMENTS_MAP.FREE;
}

export function canCreateAdditionalProduct(params: {
  planTier: SaasPlanTier;
  currentNonArchivedCount: number;
}): { allowed: boolean; maxProducts: number | null; remaining: number | null } {
  const limits = resolvePlanEntitlements(params.planTier);
  if (limits.maxProducts === null) {
    return { allowed: true, maxProducts: null, remaining: null };
  }
  const remaining = Math.max(0, limits.maxProducts - params.currentNonArchivedCount);
  return {
    allowed: params.currentNonArchivedCount < limits.maxProducts,
    maxProducts: limits.maxProducts,
    remaining,
  };
}
