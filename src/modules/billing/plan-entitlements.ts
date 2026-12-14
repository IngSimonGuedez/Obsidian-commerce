import type { SaasBillingInterval, SaasPlanTier } from "@/shared/db/schema";
import { Money } from "@/shared/domain/money";

export const DEFAULT_SAAS_TRIAL_DAYS = 14;
export const PAST_DUE_GRACE_DAYS = 7;

export interface PlanEntitlementLimits {
  readonly planTier: SaasPlanTier;
  readonly maxProducts: number | null;
  readonly maxImagesPerProduct: number;
  readonly maxOptionAxesPerProduct: number;
  readonly maxVariantsPerProduct: number;
  readonly maxTeamMembers: number;
  readonly maxStoresOwned: number;
  readonly customDomainAllowed: boolean;
}

export interface SaasCommercialPlanDefinition {
  readonly tier: SaasPlanTier;
  readonly code: string;
  readonly name: string;
  readonly tagline: string;
  readonly monthlyUsdMinor: number;
  readonly yearlyMonthlyEquivalentUsdMinor: number;
  readonly yearlyTotalUsdMinor: number;
  readonly annualSavingsPercent: number;
  readonly trialDays: number;
  readonly recommended?: boolean;
  readonly highlights: readonly string[];
  readonly limits: PlanEntitlementLimits;
}

export const PLAN_ENTITLEMENTS_MAP: Record<SaasPlanTier, PlanEntitlementLimits> = {
  FREE: {
    planTier: "FREE",
    maxProducts: 25,
    maxImagesPerProduct: 8,
    maxOptionAxesPerProduct: 3,
    maxVariantsPerProduct: 60,
    maxTeamMembers: 1,
    maxStoresOwned: 2,
    customDomainAllowed: false,
  },
  STARTER: {
    planTier: "STARTER",
    maxProducts: 250,
    maxImagesPerProduct: 8,
    maxOptionAxesPerProduct: 3,
    maxVariantsPerProduct: 60,
    maxTeamMembers: 3,
    maxStoresOwned: 3,
    customDomainAllowed: true,
  },
  PROFESSIONAL: {
    planTier: "PROFESSIONAL",
    maxProducts: 2500,
    maxImagesPerProduct: 8,
    maxOptionAxesPerProduct: 3,
    maxVariantsPerProduct: 60,
    maxTeamMembers: 10,
    maxStoresOwned: 10,
    customDomainAllowed: true,
  },
  ENTERPRISE: {
    planTier: "ENTERPRISE",
    maxProducts: null,
    maxImagesPerProduct: 8,
    maxOptionAxesPerProduct: 3,
    maxVariantsPerProduct: 60,
    maxTeamMembers: 50,
    maxStoresOwned: 50,
    customDomainAllowed: true,
  },
};

/**
 * Official Approved SaaS Commercial Matrix (`A5` — USD, 20% annual discount, 14-day free trial without card).
 */
export const SAAS_PLANS_CATALOG: readonly SaasCommercialPlanDefinition[] = [
  {
    tier: "FREE",
    code: "01",
    name: "Free",
    tagline: "Lanzamiento y validación sin costo fijo",
    monthlyUsdMinor: 0,
    yearlyMonthlyEquivalentUsdMinor: 0,
    yearlyTotalUsdMinor: 0,
    annualSavingsPercent: 0,
    trialDays: 0,
    highlights: [
      "Hasta 25 productos publicados",
      "Hasta 2 tiendas activas",
      "0% comisión propia del SaaS",
      "3 plantillas oficiales + SSL subdominio",
    ],
    limits: PLAN_ENTITLEMENTS_MAP.FREE,
  },
  {
    tier: "STARTER",
    code: "02",
    name: "Starter",
    tagline: "Marcas en crecimiento con catálogo amplio",
    monthlyUsdMinor: 1900, // US$ 19.00/mes
    yearlyMonthlyEquivalentUsdMinor: 1500, // US$ 15.00/mes
    yearlyTotalUsdMinor: 18000, // US$ 180.00/año (~21% ahorro)
    annualSavingsPercent: 20,
    trialDays: DEFAULT_SAAS_TRIAL_DAYS,
    highlights: [
      "Hasta 250 productos publicados",
      "Hasta 3 miembros de equipo",
      "Stripe + Mercado Pago + Transferencia",
      "14 días de prueba gratis sin tarjeta",
    ],
    limits: PLAN_ENTITLEMENTS_MAP.STARTER,
  },
  {
    tier: "PROFESSIONAL",
    code: "03",
    name: "Professional",
    tagline: "Escala regional y operación comercial completa",
    monthlyUsdMinor: 4900, // US$ 49.00/mes
    yearlyMonthlyEquivalentUsdMinor: 3900, // US$ 39.00/mes
    yearlyTotalUsdMinor: 46800, // US$ 468.00/año (~20% ahorro)
    annualSavingsPercent: 20,
    trialDays: DEFAULT_SAAS_TRIAL_DAYS,
    recommended: true,
    highlights: [
      "Hasta 2,500 productos y Kardex completo",
      "Hasta 10 miembros y 10 tiendas",
      "0% comisión propia de plataforma",
      "Soporte prioritario y reportes avanzados",
    ],
    limits: PLAN_ENTITLEMENTS_MAP.PROFESSIONAL,
  },
  {
    tier: "ENTERPRISE",
    code: "04",
    name: "Enterprise",
    tagline: "Operación internacional sin límite de catálogo",
    monthlyUsdMinor: 14900, // US$ 149.00/mes
    yearlyMonthlyEquivalentUsdMinor: 11900, // US$ 119.00/mes
    yearlyTotalUsdMinor: 142800, // US$ 1,428.00/año (~20% ahorro)
    annualSavingsPercent: 20,
    trialDays: DEFAULT_SAAS_TRIAL_DAYS,
    highlights: [
      "Catálogo de productos ilimitado",
      "Hasta 50 miembros y multi-tienda global",
      "SLA empresarial 99.95% garantizado",
      "Atención ejecutiva dedicada",
    ],
    limits: PLAN_ENTITLEMENTS_MAP.ENTERPRISE,
  },
];

export function resolvePlanDefinition(
  tier: SaasPlanTier,
): SaasCommercialPlanDefinition {
  return (
    SAAS_PLANS_CATALOG.find((p) => p.tier === tier) ?? SAAS_PLANS_CATALOG[0]!
  );
}

export function resolveCycleAmountUsdMinor(
  tier: SaasPlanTier,
  interval: SaasBillingInterval,
): number {
  const def = resolvePlanDefinition(tier);
  return interval === "YEARLY" ? def.yearlyTotalUsdMinor : def.monthlyUsdMinor;
}

export function formatUsdMinor(amountMinor: number): string {
  return Money.fromMinor(amountMinor, "USD").format("es-419");
}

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
  const remaining = Math.max(
    0,
    limits.maxProducts - params.currentNonArchivedCount,
  );
  return {
    allowed: params.currentNonArchivedCount < limits.maxProducts,
    maxProducts: limits.maxProducts,
    remaining,
  };
}

/**
 * `RF-01` / `CB-03` Non-destructive downgrade assessment:
 * Existing products are never deleted, only future additions above the new cap are locked.
 */
export function evaluatePlanDowngradeImpact(params: {
  targetTier: SaasPlanTier;
  currentActiveOrDraftProducts: number;
}): {
  exceedsProductCap: boolean;
  excessProductsCount: number;
  targetMaxProducts: number | null;
} {
  const limits = resolvePlanEntitlements(params.targetTier);
  if (limits.maxProducts === null) {
    return {
      exceedsProductCap: false,
      excessProductsCount: 0,
      targetMaxProducts: null,
    };
  }
  const excess = Math.max(
    0,
    params.currentActiveOrDraftProducts - limits.maxProducts,
  );
  return {
    exceedsProductCap: excess > 0,
    excessProductsCount: excess,
    targetMaxProducts: limits.maxProducts,
  };
}
