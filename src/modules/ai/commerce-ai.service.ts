import { and, asc, desc, eq, gte } from "drizzle-orm";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  aiContentGenerations,
  aiRecommendationRules,
  catalogProducts,
  catalogProductVariants,
  logisticsCarrierConnections,
  storeCustomDomains,
  storeOrderItems,
  stores,
  storeSeoSettings,
  storeSettings,
  type AiCopyTone,
  type AiGenerationKind,
  type AiRecommendationStrategy,
  type SaasPlanTier,
  type SupportedPanelLocale,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export const AI_MONTHLY_QUOTA_BY_PLAN: Record<SaasPlanTier, number> = {
  FREE: 5,
  STARTER: 50,
  PROFESSIONAL: 250,
  ENTERPRISE: 2000,
};

export type StockoutRiskLevel = "CRITICAL" | "WARNING" | "HEALTHY";

export interface SkuDemandForecastResult {
  readonly dailyVelocityMilli: number;
  readonly daysOfCover: number;
  readonly stockoutRisk: StockoutRiskLevel;
  readonly recommendedReorderQty: number;
  readonly projected30dRevenueMinor: number;
}

/**
 * Pure integer (`milli-units`) demand velocity & stockout risk forecast.
 */
export function computeSkuDemandForecast(params: {
  stockOnHand: number;
  unitsSold30d: number;
  unitPriceMinor: number;
}): SkuDemandForecastResult {
  const stock = Math.max(0, Math.trunc(params.stockOnHand));
  const sold = Math.max(0, Math.trunc(params.unitsSold30d));
  const unitPrice = Math.max(0, Math.trunc(params.unitPriceMinor));

  const dailyVelocityMilli = Math.trunc((sold * 1000) / 30);

  if (dailyVelocityMilli === 0) {
    return {
      dailyVelocityMilli: 0,
      daysOfCover: stock > 0 ? 999 : 0,
      stockoutRisk: stock === 0 ? "CRITICAL" : "HEALTHY",
      recommendedReorderQty: stock === 0 ? 10 : 0,
      projected30dRevenueMinor: 0,
    };
  }

  const daysOfCover = Math.floor((stock * 1000) / dailyVelocityMilli);
  const stockoutRisk: StockoutRiskLevel =
    daysOfCover <= 7 ? "CRITICAL" : daysOfCover <= 21 ? "WARNING" : "HEALTHY";
  const target30dUnits = Math.ceil((dailyVelocityMilli * 30) / 1000);
  const recommendedReorderQty = Math.max(0, target30dUnits - stock);
  const projected30dRevenueMinor = target30dUnits * unitPrice;

  return {
    dailyVelocityMilli,
    daysOfCover,
    stockoutRisk,
    recommendedReorderQty,
    projected30dRevenueMinor,
  };
}

export function buildStructuredProductCopy(params: {
  productTitle: string;
  categoryHint?: string;
  tone: AiCopyTone;
  locale: SupportedPanelLocale;
  brandName?: string | null;
}): {
  generatedTitle: string;
  generatedDescription: string;
  generatedVisualPrompt: string;
  highlights: string[];
} {
  const title = params.productTitle.trim();
  const brand = params.brandName?.trim() || "OBSIDIAN Atelier";
  const category = params.categoryHint?.trim() || "Colección Curada";

  const toneLeadMap: Record<AiCopyTone, Record<SupportedPanelLocale, string>> = {
    EDITORIAL: {
      "es-419": `${title} une arquitectura minimalista y materiales calibrados para elevar tu rutina diaria con la firma de ${brand}.`,
      "es-ES": `${title} combina diseño atemporal y acabados de precisión bajo la dirección editorial de ${brand}.`,
      "pt-BR": `${title} une arquitetura minimalista e materiais selecionados com a assinatura editorial de ${brand}.`,
      "en-US": `${title} pairs minimalist geometry with precision materials curated by ${brand}.`,
    },
    CONVERSATIONAL: {
      "es-419": `Descubre ${title}: pensado para acompañarte todos los días con comodidad real, detalle limpio y despacho ágil.`,
      "es-ES": `Conoce ${title}, diseñado para ofrecerte comodidad inmediata, versatilidad y envío verificado.`,
      "pt-BR": `Conheça ${title}: pensado para o seu dia a dia com conforto imediato e envio garantido.`,
      "en-US": `Meet ${title} — crafted for effortless everyday use, clean comfort, and fast dispatch.`,
    },
    TECHNICAL: {
      "es-419": `${title} (${category}) fabricado bajo tolerancias estrictas, control de lote por SKU y trazabilidad completa de calidad.`,
      "es-ES": `${title} (${category}) desarrollado con especificaciones verificadas, resistencia comprobada y trazabilidad por lote.`,
      "pt-BR": `${title} (${category}) desenvolvido com especificações verificadas e controle rigoroso de qualidade por lote.`,
      "en-US": `${title} (${category}) engineered with verified material tolerances and lot-level quality traceability.`,
    },
    LUXURY: {
      "es-419": `Edición selecta ${title} de ${brand}: proporciones sobrias, tacto refinado y presencia inconfundible en cada detalle.`,
      "es-ES": `Pieza de autor ${title} por ${brand}: sobriedad contemporánea, manufactura cuidada y presencia atemporal.`,
      "pt-BR": `Edição seleta ${title} por ${brand}: proporções sóbrias, acabamento refinado e presença atemporal.`,
      "en-US": `Signature edition ${title} by ${brand}: restrained proportions, refined tactile finish, and enduring presence.`,
    },
  };

  const generatedTitle =
    params.tone === "LUXURY"
      ? `${title} · Edición ${brand}`
      : params.tone === "TECHNICAL"
        ? `${title} — Especificación ${category}`
        : title;

  const generatedDescription = toneLeadMap[params.tone][params.locale];

  const generatedVisualPrompt = `Fotografía editorial de estudio sobre fondo piedra neutra (#F3F5F7) y acento carbón (#161A1C), luz lateral suave 45°, primer plano nítido de ${title} (${category}) mostrando textura real, sombra arquitectónica limpia, sin texto ni marcas de agua, relación 4:5.`;

  const highlights =
    params.locale === "en-US"
      ? [
          `Curated finish by ${brand}`,
          `Verified SKU quality in ${category}`,
          "Ready for immediate dispatch",
        ]
      : params.locale === "pt-BR"
        ? [
            `Acabamento selecionado por ${brand}`,
            `Controle de qualidade verificado (${category})`,
            "Estoque sincronizado para envio rápido",
          ]
        : [
            `Acabado seleccionado por ${brand}`,
            `Control de calidad verificado (${category})`,
            "Stock sincronizado para despacho inmediato",
          ];

  return {
    generatedTitle,
    generatedDescription,
    generatedVisualPrompt,
    highlights,
  };
}

export interface SetupReadinessStep {
  readonly key: string;
  readonly title: string;
  readonly completed: boolean;
  readonly href: string;
  readonly hint: string;
}

export interface AiGenerationView {
  readonly id: string;
  readonly productId: string | null;
  readonly productTitle: string | null;
  readonly kind: AiGenerationKind;
  readonly tone: AiCopyTone;
  readonly locale: SupportedPanelLocale;
  readonly generatedTitle: string;
  readonly generatedDescription: string;
  readonly generatedVisualPrompt: string;
  readonly highlights: readonly string[];
  readonly appliedAt: string | null;
  readonly createdAt: string;
}

export interface SkuForecastItemView {
  readonly variantId: string;
  readonly sku: string;
  readonly label: string;
  readonly stockOnHand: number;
  readonly unitsSold30d: number;
  readonly dailyVelocityDisplay: string;
  readonly daysOfCover: number;
  readonly stockoutRisk: StockoutRiskLevel;
  readonly recommendedReorderQty: number;
  readonly projected30dRevenueFormatted: string;
}

export interface RecommendationRuleView {
  readonly id: string;
  readonly sourceProductId: string;
  readonly sourceTitle: string;
  readonly targetProductId: string;
  readonly targetTitle: string;
  readonly strategy: AiRecommendationStrategy;
  readonly priority: number;
  readonly isActive: boolean;
}

export interface AiWorkspaceView {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly planTier: SaasPlanTier;
    readonly currencyCode: CurrencyCode;
  };
  readonly quota: {
    readonly usedThisMonth: number;
    readonly monthlyQuota: number;
    readonly remaining: number;
  };
  readonly readiness: {
    readonly score: number;
    readonly completedCount: number;
    readonly totalCount: number;
    readonly steps: readonly SetupReadinessStep[];
  };
  readonly generations: readonly AiGenerationView[];
  readonly forecasts: readonly SkuForecastItemView[];
  readonly recommendations: readonly RecommendationRuleView[];
  readonly products: ReadonlyArray<{
    readonly id: string;
    readonly title: string;
    readonly slug: string;
    readonly status: string;
    readonly brandName: string | null;
  }>;
}

export class CommerceAiService {
  private readonly audit: AuditService;

  constructor(private readonly db: DatabaseClient) {
    this.audit = new AuditService(db);
  }

  private async countMonthGenerations(storeId: string): Promise<number> {
    const now = nowUtc();
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0),
    );
    const rows = await this.db
      .select({ id: aiContentGenerations.id })
      .from(aiContentGenerations)
      .where(
        and(
          eq(aiContentGenerations.storeId, storeId),
          gte(aiContentGenerations.createdAt, monthStart),
        ),
      );
    return rows.length;
  }

  async getWorkspace(
    actorUserId: string,
    storeSlug: string,
  ): Promise<AiWorkspaceView> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    const currency = auth.store.defaultCurrencyCode as CurrencyCode;
    const monthlyQuota = AI_MONTHLY_QUOTA_BY_PLAN[auth.store.planTier];
    const usedThisMonth = await this.countMonthGenerations(auth.store.id);

    const productRows = await this.db
      .select()
      .from(catalogProducts)
      .where(eq(catalogProducts.storeId, auth.store.id))
      .orderBy(asc(catalogProducts.title));
    const productTitleMap = new Map(productRows.map((p) => [p.id, p.title]));

    const variantRows = await this.db
      .select()
      .from(catalogProductVariants)
      .where(eq(catalogProductVariants.storeId, auth.store.id));

    const thirtyDaysAgo = new Date(nowUtc().getTime() - 30 * 86_400_000);
    const orderItemRows = await this.db
      .select({
        variantId: storeOrderItems.variantId,
        quantity: storeOrderItems.quantity,
      })
      .from(storeOrderItems)
      .where(eq(storeOrderItems.storeId, auth.store.id));

    const soldByVariant = new Map<string, number>();
    for (const item of orderItemRows) {
      if (!item.variantId) continue;
      soldByVariant.set(
        item.variantId,
        (soldByVariant.get(item.variantId) ?? 0) + item.quantity,
      );
    }

    const [settingsRow] = await this.db
      .select()
      .from(storeSettings)
      .where(eq(storeSettings.storeId, auth.store.id))
      .limit(1);

    const carrierRows = await this.db
      .select({ id: logisticsCarrierConnections.id })
      .from(logisticsCarrierConnections)
      .where(
        and(
          eq(logisticsCarrierConnections.storeId, auth.store.id),
          eq(logisticsCarrierConnections.isActive, true),
        ),
      )
      .limit(1);

    const domainRows = await this.db
      .select({ id: storeCustomDomains.id })
      .from(storeCustomDomains)
      .where(eq(storeCustomDomains.storeId, auth.store.id))
      .limit(1);

    const [seoRow] = await this.db
      .select({ storeId: storeSeoSettings.storeId })
      .from(storeSeoSettings)
      .where(eq(storeSeoSettings.storeId, auth.store.id))
      .limit(1);

    const ruleRows = await this.db
      .select()
      .from(aiRecommendationRules)
      .where(eq(aiRecommendationRules.storeId, auth.store.id))
      .orderBy(asc(aiRecommendationRules.priority));

    const generationRows = await this.db
      .select()
      .from(aiContentGenerations)
      .where(eq(aiContentGenerations.storeId, auth.store.id))
      .orderBy(desc(aiContentGenerations.createdAt))
      .limit(30);

    const activeProductsCount = productRows.filter(
      (p) => p.status === "ACTIVE",
    ).length;
    const hasStockedVariant = variantRows.some((v) => v.stockOnHand > 0);
    const hasFiscalConfig = Boolean(
      settingsRow?.taxId || (settingsRow?.taxRateBasisPoints ?? 0) > 0,
    );
    const hasSeoOrDomain = domainRows.length > 0 || Boolean(seoRow);

    const steps: SetupReadinessStep[] = [
      {
        key: "catalog_active",
        title: "Publicar al menos 1 producto activo",
        completed: activeProductsCount > 0,
        href: `/stores/${auth.store.slug}/products`,
        hint: "Tu catálogo público requiere piezas activas para vender.",
      },
      {
        key: "inventory_stocked",
        title: "Cargar existencias iniciales en variantes",
        completed: hasStockedVariant,
        href: `/stores/${auth.store.slug}/inventory`,
        hint: "Evita quiebres de stock asignando unidades en Kardex.",
      },
      {
        key: "fiscal_ready",
        title: "Configurar datos fiscales e impuestos",
        completed: hasFiscalConfig,
        href: `/stores/${auth.store.slug}/settings/taxes`,
        hint: "Define identificación tributaria y tasa aplicable.",
      },
      {
        key: "carrier_connected",
        title: "Conectar un transportista logístico",
        completed: carrierRows.length > 0,
        href: `/stores/${auth.store.slug}/logistics/carriers`,
        hint: "Habilita etiquetas automáticas y portal de devoluciones.",
      },
      {
        key: "seo_or_domain",
        title: "Configurar SEO avanzado o dominio propio",
        completed: hasSeoOrDomain,
        href: `/stores/${auth.store.slug}/seo/metadata`,
        hint: "Mejora la indexación orgánica y confianza de marca.",
      },
      {
        key: "ai_recommendations",
        title: "Activar reglas IA de venta cruzada",
        completed: ruleRows.length > 0,
        href: `/stores/${auth.store.slug}/ai/forecast`,
        hint: "Aumenta el ticket promedio con recomendaciones en ficha.",
      },
    ];

    const completedCount = steps.filter((s) => s.completed).length;
    const score = Math.round((completedCount / steps.length) * 100);
    void thirtyDaysAgo;

    const forecasts: SkuForecastItemView[] = variantRows.map((v) => {
      const unitsSold30d = soldByVariant.get(v.id) ?? 0;
      const calc = computeSkuDemandForecast({
        stockOnHand: v.stockOnHand,
        unitsSold30d,
        unitPriceMinor: v.priceMinor,
      });
      const pTitle = productTitleMap.get(v.productId) ?? "Producto";
      return {
        variantId: v.id,
        sku: v.sku,
        label: `${pTitle} — ${v.title}`,
        stockOnHand: v.stockOnHand,
        unitsSold30d,
        dailyVelocityDisplay: (calc.dailyVelocityMilli / 1000).toFixed(2),
        daysOfCover: calc.daysOfCover,
        stockoutRisk: calc.stockoutRisk,
        recommendedReorderQty: calc.recommendedReorderQty,
        projected30dRevenueFormatted: Money.fromMinor(
          calc.projected30dRevenueMinor,
          currency,
        ).format(),
      };
    });

    return {
      store: {
        id: auth.store.id,
        slug: auth.store.slug,
        name: auth.store.name,
        planTier: auth.store.planTier,
        currencyCode: currency,
      },
      quota: {
        usedThisMonth,
        monthlyQuota,
        remaining: Math.max(0, monthlyQuota - usedThisMonth),
      },
      readiness: {
        score,
        completedCount,
        totalCount: steps.length,
        steps,
      },
      generations: generationRows.map((g) => ({
        id: g.id,
        productId: g.productId,
        productTitle: g.productId ? (productTitleMap.get(g.productId) ?? null) : null,
        kind: g.kind,
        tone: g.tone,
        locale: g.locale,
        generatedTitle: g.generatedTitle,
        generatedDescription: g.generatedDescription,
        generatedVisualPrompt: g.generatedVisualPrompt,
        highlights: g.highlightsJson,
        appliedAt: g.appliedAt ? g.appliedAt.toISOString() : null,
        createdAt: g.createdAt.toISOString(),
      })),
      forecasts,
      recommendations: ruleRows.map((r) => ({
        id: r.id,
        sourceProductId: r.sourceProductId,
        sourceTitle: productTitleMap.get(r.sourceProductId) ?? r.sourceProductId,
        targetProductId: r.targetProductId,
        targetTitle: productTitleMap.get(r.targetProductId) ?? r.targetProductId,
        strategy: r.strategy,
        priority: r.priority,
        isActive: r.isActive,
      })),
      products: productRows.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        status: p.status,
        brandName: p.brandName,
      })),
    };
  }

  async generateProductContent(
    actorUserId: string,
    storeSlug: string,
    input: {
      productId?: string | null;
      productTitle?: string;
      categoryHint?: string;
      kind: AiGenerationKind;
      tone: AiCopyTone;
      locale: SupportedPanelLocale;
    },
  ): Promise<AiGenerationView> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const quota = AI_MONTHLY_QUOTA_BY_PLAN[auth.store.planTier];
    const used = await this.countMonthGenerations(auth.store.id);
    if (used >= quota) {
      throw new DomainError(
        "AI_QUOTA_EXCEEDED",
        `Alcanzaste la cuota mensual de ${quota} generaciones IA de tu plan ${auth.store.planTier}.`,
        429,
      );
    }

    let resolvedProductId: string | null = null;
    let resolvedTitle = input.productTitle?.trim() || "";
    let brandName: string | null = auth.store.name;

    if (input.productId) {
      const [prod] = await this.db
        .select()
        .from(catalogProducts)
        .where(
          and(
            eq(catalogProducts.id, input.productId),
            eq(catalogProducts.storeId, auth.store.id),
          ),
        )
        .limit(1);
      if (!prod) {
        throw new ResourceNotFoundError("Producto");
      }
      resolvedProductId = prod.id;
      resolvedTitle = prod.title;
      brandName = prod.brandName ?? auth.store.name;
    }

    if (!resolvedTitle) {
      throw new DomainError(
        "PRODUCT_TITLE_REQUIRED",
        "Debes seleccionar un producto o indicar el nombre de la pieza.",
        400,
      );
    }

    const built = buildStructuredProductCopy({
      productTitle: resolvedTitle,
      categoryHint: input.categoryHint,
      tone: input.tone,
      locale: input.locale,
      brandName,
    });

    const [created] = await this.db
      .insert(aiContentGenerations)
      .values({
        storeId: auth.store.id,
        productId: resolvedProductId,
        kind: input.kind,
        tone: input.tone,
        locale: input.locale,
        promptSummary: `${resolvedTitle} (${input.tone} · ${input.locale})`,
        generatedTitle: built.generatedTitle,
        generatedDescription: built.generatedDescription,
        generatedVisualPrompt: built.generatedVisualPrompt,
        highlightsJson: built.highlights,
        createdByUserId: actorUserId,
      })
      .returning();

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "ai.content.generated",
      entityType: "ai_content_generation",
      entityId: created.id,
      metadata: { kind: input.kind, tone: input.tone },
    });

    return {
      id: created.id,
      productId: created.productId,
      productTitle: resolvedTitle,
      kind: created.kind,
      tone: created.tone,
      locale: created.locale,
      generatedTitle: created.generatedTitle,
      generatedDescription: created.generatedDescription,
      generatedVisualPrompt: created.generatedVisualPrompt,
      highlights: created.highlightsJson,
      appliedAt: null,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async applyGenerationToProduct(
    actorUserId: string,
    storeSlug: string,
    generationId: string,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const [gen] = await this.db
      .select()
      .from(aiContentGenerations)
      .where(
        and(
          eq(aiContentGenerations.id, generationId),
          eq(aiContentGenerations.storeId, auth.store.id),
        ),
      )
      .limit(1);

    if (!gen || !gen.productId) {
      throw new ResourceNotFoundError("Generación IA vinculada a producto");
    }

    const now = nowUtc();
    await this.db
      .update(catalogProducts)
      .set({
        description: gen.generatedDescription,
        subtitle: gen.highlightsJson.slice(0, 2).join(" · "),
        updatedAt: now,
      })
      .where(
        and(
          eq(catalogProducts.id, gen.productId),
          eq(catalogProducts.storeId, auth.store.id),
        ),
      );

    await this.db
      .update(aiContentGenerations)
      .set({ appliedAt: now })
      .where(eq(aiContentGenerations.id, gen.id));

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "ai.content.applied_to_product",
      entityType: "catalog_product",
      entityId: gen.productId,
      metadata: { generationId: gen.id },
    });
  }

  async upsertRecommendationRule(
    actorUserId: string,
    storeSlug: string,
    input: {
      sourceProductId: string;
      targetProductId: string;
      strategy: AiRecommendationStrategy;
      priority?: number;
    },
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    if (input.sourceProductId === input.targetProductId) {
      throw new DomainError(
        "INVALID_RECOMMENDATION_PAIR",
        "Un producto no puede recomendarse a sí mismo.",
        400,
      );
    }

    const storeProds = await this.db
      .select({ id: catalogProducts.id })
      .from(catalogProducts)
      .where(eq(catalogProducts.storeId, auth.store.id));
    const ownedIds = new Set(storeProds.map((p) => p.id));

    if (
      !ownedIds.has(input.sourceProductId) ||
      !ownedIds.has(input.targetProductId)
    ) {
      throw new ResourceNotFoundError("Producto de recomendación");
    }

    await this.db
      .insert(aiRecommendationRules)
      .values({
        storeId: auth.store.id,
        sourceProductId: input.sourceProductId,
        targetProductId: input.targetProductId,
        strategy: input.strategy,
        priority: Math.max(1, Math.trunc(input.priority ?? 1)),
        isActive: true,
      })
      .onConflictDoUpdate({
        target: [
          aiRecommendationRules.storeId,
          aiRecommendationRules.sourceProductId,
          aiRecommendationRules.targetProductId,
        ],
        set: {
          strategy: input.strategy,
          priority: Math.max(1, Math.trunc(input.priority ?? 1)),
          isActive: true,
        },
      });

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "ai.recommendation_rule.upserted",
      entityType: "ai_recommendation_rule",
      entityId: `${input.sourceProductId}->${input.targetProductId}`,
      metadata: { strategy: input.strategy },
    });
  }

  async deleteRecommendationRule(
    actorUserId: string,
    storeSlug: string,
    ruleId: string,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    await this.db
      .delete(aiRecommendationRules)
      .where(
        and(
          eq(aiRecommendationRules.id, ruleId),
          eq(aiRecommendationRules.storeId, auth.store.id),
        ),
      );
  }

  async getPublicRecommendations(
    storeSlug: string,
    productSlug?: string | null,
  ): Promise<
    ReadonlyArray<{
      readonly productId: string;
      readonly slug: string;
      readonly title: string;
      readonly strategy: AiRecommendationStrategy | "CATALOG_FALLBACK";
    }>
  > {
    const [store] = await this.db
      .select()
      .from(stores)
      .where(and(eq(stores.slug, storeSlug), eq(stores.status, "ACTIVE")))
      .limit(1);
    if (!store) {
      throw new ResourceNotFoundError("Tienda");
    }

    const activeProducts = await this.db
      .select()
      .from(catalogProducts)
      .where(
        and(
          eq(catalogProducts.storeId, store.id),
          eq(catalogProducts.status, "ACTIVE"),
        ),
      )
      .orderBy(asc(catalogProducts.title));

    const activeById = new Map(activeProducts.map((p) => [p.id, p]));
    const sourceProd = productSlug
      ? activeProducts.find((p) => p.slug === productSlug.trim().toLowerCase())
      : undefined;

    const results: Array<{
      readonly productId: string;
      readonly slug: string;
      readonly title: string;
      readonly strategy: AiRecommendationStrategy | "CATALOG_FALLBACK";
    }> = [];
    const seen = new Set<string>();
    if (sourceProd) seen.add(sourceProd.id);

    if (sourceProd) {
      const rules = await this.db
        .select()
        .from(aiRecommendationRules)
        .where(
          and(
            eq(aiRecommendationRules.storeId, store.id),
            eq(aiRecommendationRules.sourceProductId, sourceProd.id),
            eq(aiRecommendationRules.isActive, true),
          ),
        )
        .orderBy(asc(aiRecommendationRules.priority));

      for (const rule of rules) {
        const target = activeById.get(rule.targetProductId);
        if (!target || seen.has(target.id)) continue;
        seen.add(target.id);
        results.push({
          productId: target.id,
          slug: target.slug,
          title: target.title,
          strategy: rule.strategy,
        });
      }
    }

    for (const p of activeProducts) {
      if (results.length >= 4) break;
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      results.push({
        productId: p.id,
        slug: p.slug,
        title: p.title,
        strategy: "CATALOG_FALLBACK",
      });
    }

    return results;
  }
}
