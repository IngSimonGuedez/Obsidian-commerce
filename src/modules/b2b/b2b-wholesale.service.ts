import { and, asc, desc, eq, or } from "drizzle-orm";
import { generateOpaqueToken } from "@/modules/identity/password";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  b2bCompanyAccounts,
  b2bPriceLists,
  b2bRfqQuotes,
  b2bVolumeTiers,
  catalogProducts,
  catalogProductVariants,
  stores,
  type B2bCompanyApprovalStatus,
  type B2bPaymentTerms,
  type B2bRfqLineItem,
  type B2bRfqStatus,
  type SaasPlanTier,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export function isB2bEligiblePlan(planTier: SaasPlanTier): boolean {
  return planTier === "PROFESSIONAL" || planTier === "ENTERPRISE";
}

function assertB2bPlanEligible(planTier: SaasPlanTier): void {
  if (!isB2bEligiblePlan(planTier)) {
    throw new DomainError(
      "B2B_PLAN_REQUIRED",
      "El módulo B2B Mayorista requiere el plan Professional o Enterprise.",
      403,
    );
  }
}

/**
 * Pure integer (`BigInt`) wholesale unit price calculator without floating-point drift.
 * Applies variant-specific tier first, then global tier on the price list, then base list discount bps.
 */
export function computeWholesaleUnitMinor(params: {
  retailUnitMinor: number;
  quantity: number;
  listDiscountBasisPoints: number;
  tiers: ReadonlyArray<{
    variantId: string | null;
    minQuantity: number;
    unitPriceMinor: number | null;
    discountBasisPoints: number;
  }>;
  variantId: string;
}): number {
  const {
    retailUnitMinor,
    quantity,
    listDiscountBasisPoints,
    tiers,
    variantId,
  } = params;

  const matchingVariantTiers = tiers
    .filter((t) => t.variantId === variantId && quantity >= t.minQuantity)
    .sort((a, b) => b.minQuantity - a.minQuantity);

  const matchingGlobalTiers = tiers
    .filter((t) => t.variantId === null && quantity >= t.minQuantity)
    .sort((a, b) => b.minQuantity - a.minQuantity);

  const activeTier = matchingVariantTiers[0] ?? matchingGlobalTiers[0] ?? null;

  if (activeTier && activeTier.unitPriceMinor !== null) {
    return Math.max(0, activeTier.unitPriceMinor);
  }

  const effectiveBps = Math.min(
    9500,
    Math.max(
      0,
      activeTier && activeTier.discountBasisPoints > 0
        ? activeTier.discountBasisPoints
        : listDiscountBasisPoints,
    ),
  );

  const retailBig = BigInt(Math.max(0, retailUnitMinor));
  const multiplierBig = BigInt(10_000 - effectiveBps);
  const discounted = Number((retailBig * multiplierBig) / 10_000n);
  return Math.max(0, discounted);
}

export interface B2bPriceListView {
  readonly id: string;
  readonly name: string;
  readonly code: string;
  readonly discountBasisPoints: number;
  readonly minOrderAmountMinor: number;
  readonly minOrderFormatted: string;
  readonly paymentTerms: B2bPaymentTerms;
  readonly isActive: boolean;
  readonly createdAt: string;
}

export interface B2bVolumeTierView {
  readonly id: string;
  readonly priceListId: string;
  readonly priceListName: string;
  readonly variantId: string | null;
  readonly variantLabel: string;
  readonly minQuantity: number;
  readonly unitPriceMinor: number | null;
  readonly unitPriceFormatted: string | null;
  readonly discountBasisPoints: number;
}

export interface B2bCompanyAccountView {
  readonly id: string;
  readonly companyName: string;
  readonly taxId: string;
  readonly contactName: string;
  readonly contactEmail: string;
  readonly contactPhone: string | null;
  readonly priceListId: string | null;
  readonly priceListName: string | null;
  readonly creditLimitMinor: number;
  readonly creditUsedMinor: number;
  readonly creditAvailableMinor: number;
  readonly creditLimitFormatted: string;
  readonly creditAvailableFormatted: string;
  readonly approvalStatus: B2bCompanyApprovalStatus;
  readonly requiresOrderApproval: boolean;
  readonly orderApprovalThresholdMinor: number;
  readonly thresholdFormatted: string;
  readonly createdAt: string;
}

export interface B2bRfqQuoteView {
  readonly id: string;
  readonly quoteNumber: string;
  readonly companyAccountId: string | null;
  readonly companyName: string;
  readonly requesterName: string;
  readonly requesterEmail: string;
  readonly currencyCode: CurrencyCode;
  readonly status: B2bRfqStatus;
  readonly paymentTerms: B2bPaymentTerms;
  readonly items: readonly B2bRfqLineItem[];
  readonly retailSubtotalMinor: number;
  readonly wholesaleTotalMinor: number;
  readonly retailSubtotalFormatted: string;
  readonly wholesaleTotalFormatted: string;
  readonly notes: string;
  readonly validUntil: string | null;
  readonly createdAt: string;
}

export interface B2bCatalogVariantOption {
  readonly variantId: string;
  readonly sku: string;
  readonly label: string;
  readonly retailPriceMinor: number;
  readonly retailPriceFormatted: string;
  readonly stockOnHand: number;
}

export interface B2bMerchantWorkspaceView {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly planTier: SaasPlanTier;
    readonly currencyCode: CurrencyCode;
    readonly b2bEligible: boolean;
  };
  readonly priceLists: readonly B2bPriceListView[];
  readonly volumeTiers: readonly B2bVolumeTierView[];
  readonly companies: readonly B2bCompanyAccountView[];
  readonly quotes: readonly B2bRfqQuoteView[];
  readonly catalogVariants: readonly B2bCatalogVariantOption[];
}

export class B2bWholesaleService {
  private readonly audit: AuditService;

  constructor(private readonly db: DatabaseClient) {
    this.audit = new AuditService(db);
  }

  async getMerchantWorkspace(
    actorUserId: string,
    storeSlug: string,
  ): Promise<B2bMerchantWorkspaceView> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    const currency = auth.store.defaultCurrencyCode as CurrencyCode;

    const listRows = await this.db
      .select()
      .from(b2bPriceLists)
      .where(eq(b2bPriceLists.storeId, auth.store.id))
      .orderBy(asc(b2bPriceLists.name));

    const listNameById = new Map(listRows.map((l) => [l.id, l.name]));

    const variantRows = await this.db
      .select({
        variantId: catalogProductVariants.id,
        sku: catalogProductVariants.sku,
        variantTitle: catalogProductVariants.title,
        productTitle: catalogProducts.title,
        priceMinor: catalogProductVariants.priceMinor,
        stockOnHand: catalogProductVariants.stockOnHand,
      })
      .from(catalogProductVariants)
      .innerJoin(
        catalogProducts,
        eq(catalogProductVariants.productId, catalogProducts.id),
      )
      .where(
        and(
          eq(catalogProductVariants.storeId, auth.store.id),
          eq(catalogProducts.status, "ACTIVE"),
        ),
      )
      .orderBy(asc(catalogProducts.title));

    const variantLabelById = new Map(
      variantRows.map((v) => [
        v.variantId,
        `${v.productTitle} — ${v.variantTitle} (${v.sku})`,
      ]),
    );

    const tierRows = await this.db
      .select()
      .from(b2bVolumeTiers)
      .where(eq(b2bVolumeTiers.storeId, auth.store.id))
      .orderBy(asc(b2bVolumeTiers.minQuantity));

    const companyRows = await this.db
      .select()
      .from(b2bCompanyAccounts)
      .where(eq(b2bCompanyAccounts.storeId, auth.store.id))
      .orderBy(desc(b2bCompanyAccounts.createdAt));

    const quoteRows = await this.db
      .select()
      .from(b2bRfqQuotes)
      .where(eq(b2bRfqQuotes.storeId, auth.store.id))
      .orderBy(desc(b2bRfqQuotes.createdAt));

    return {
      store: {
        id: auth.store.id,
        slug: auth.store.slug,
        name: auth.store.name,
        planTier: auth.store.planTier,
        currencyCode: currency,
        b2bEligible: isB2bEligiblePlan(auth.store.planTier),
      },
      priceLists: listRows.map((l) => ({
        id: l.id,
        name: l.name,
        code: l.code,
        discountBasisPoints: l.discountBasisPoints,
        minOrderAmountMinor: l.minOrderAmountMinor,
        minOrderFormatted: Money.fromMinor(
          l.minOrderAmountMinor,
          currency,
        ).format(),
        paymentTerms: l.paymentTerms,
        isActive: l.isActive,
        createdAt: l.createdAt.toISOString(),
      })),
      volumeTiers: tierRows.map((t) => ({
        id: t.id,
        priceListId: t.priceListId,
        priceListName: listNameById.get(t.priceListId) ?? "Lista",
        variantId: t.variantId,
        variantLabel: t.variantId
          ? (variantLabelById.get(t.variantId) ?? t.variantId)
          : "Todo el catálogo de la lista",
        minQuantity: t.minQuantity,
        unitPriceMinor: t.unitPriceMinor,
        unitPriceFormatted:
          t.unitPriceMinor !== null
            ? Money.fromMinor(t.unitPriceMinor, currency).format()
            : null,
        discountBasisPoints: t.discountBasisPoints,
      })),
      companies: companyRows.map((c) => {
        const available = Math.max(0, c.creditLimitMinor - c.creditUsedMinor);
        return {
          id: c.id,
          companyName: c.companyName,
          taxId: c.taxId,
          contactName: c.contactName,
          contactEmail: c.contactEmail,
          contactPhone: c.contactPhone,
          priceListId: c.priceListId,
          priceListName: c.priceListId
            ? (listNameById.get(c.priceListId) ?? null)
            : null,
          creditLimitMinor: c.creditLimitMinor,
          creditUsedMinor: c.creditUsedMinor,
          creditAvailableMinor: available,
          creditLimitFormatted: Money.fromMinor(
            c.creditLimitMinor,
            currency,
          ).format(),
          creditAvailableFormatted: Money.fromMinor(available, currency).format(),
          approvalStatus: c.approvalStatus,
          requiresOrderApproval: c.requiresOrderApproval,
          orderApprovalThresholdMinor: c.orderApprovalThresholdMinor,
          thresholdFormatted: Money.fromMinor(
            c.orderApprovalThresholdMinor,
            currency,
          ).format(),
          createdAt: c.createdAt.toISOString(),
        };
      }),
      quotes: quoteRows.map((q) => {
        const qCurr = q.currencyCode as CurrencyCode;
        return {
          id: q.id,
          quoteNumber: q.quoteNumber,
          companyAccountId: q.companyAccountId,
          companyName: q.companyName,
          requesterName: q.requesterName,
          requesterEmail: q.requesterEmail,
          currencyCode: qCurr,
          status: q.status,
          paymentTerms: q.paymentTerms,
          items: q.itemsJson,
          retailSubtotalMinor: q.retailSubtotalMinor,
          wholesaleTotalMinor: q.wholesaleTotalMinor,
          retailSubtotalFormatted: Money.fromMinor(
            q.retailSubtotalMinor,
            qCurr,
          ).format(),
          wholesaleTotalFormatted: Money.fromMinor(
            q.wholesaleTotalMinor,
            qCurr,
          ).format(),
          notes: q.notes,
          validUntil: q.validUntil ? q.validUntil.toISOString() : null,
          createdAt: q.createdAt.toISOString(),
        };
      }),
      catalogVariants: variantRows.map((v) => ({
        variantId: v.variantId,
        sku: v.sku,
        label: `${v.productTitle} — ${v.variantTitle} (${v.sku})`,
        retailPriceMinor: v.priceMinor,
        retailPriceFormatted: Money.fromMinor(v.priceMinor, currency).format(),
        stockOnHand: v.stockOnHand,
      })),
    };
  }

  async getPublicWholesalePortal(storeSlug: string): Promise<{
    storeName: string;
    storeSlug: string;
    currencyCode: CurrencyCode;
    b2bEnabled: boolean;
    variants: readonly B2bCatalogVariantOption[];
  }> {
    const [store] = await this.db
      .select()
      .from(stores)
      .where(and(eq(stores.slug, storeSlug), eq(stores.status, "ACTIVE")))
      .limit(1);

    if (!store) {
      throw new ResourceNotFoundError("Tienda");
    }

    const currency = store.defaultCurrencyCode as CurrencyCode;
    const variants = await this.db
      .select({
        variantId: catalogProductVariants.id,
        sku: catalogProductVariants.sku,
        variantTitle: catalogProductVariants.title,
        productTitle: catalogProducts.title,
        priceMinor: catalogProductVariants.priceMinor,
        stockOnHand: catalogProductVariants.stockOnHand,
      })
      .from(catalogProductVariants)
      .innerJoin(
        catalogProducts,
        eq(catalogProductVariants.productId, catalogProducts.id),
      )
      .where(
        and(
          eq(catalogProductVariants.storeId, store.id),
          eq(catalogProducts.status, "ACTIVE"),
        ),
      )
      .orderBy(asc(catalogProducts.title));

    return {
      storeName: store.name,
      storeSlug: store.slug,
      currencyCode: currency,
      b2bEnabled: isB2bEligiblePlan(store.planTier),
      variants: variants.map((v) => ({
        variantId: v.variantId,
        sku: v.sku,
        label: `${v.productTitle} — ${v.variantTitle} (${v.sku})`,
        retailPriceMinor: v.priceMinor,
        retailPriceFormatted: Money.fromMinor(v.priceMinor, currency).format(),
        stockOnHand: v.stockOnHand,
      })),
    };
  }

  async createPriceList(
    actorUserId: string,
    storeSlug: string,
    input: {
      name: string;
      code: string;
      discountBasisPoints: number;
      minOrderAmountMinor: number;
      paymentTerms: B2bPaymentTerms;
    },
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);
    assertB2bPlanEligible(auth.store.planTier);

    const code = input.code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "-");

    const [created] = await this.db
      .insert(b2bPriceLists)
      .values({
        storeId: auth.store.id,
        name: input.name.trim(),
        code,
        discountBasisPoints: Math.min(
          9000,
          Math.max(0, Math.trunc(input.discountBasisPoints)),
        ),
        minOrderAmountMinor: Math.max(0, Math.trunc(input.minOrderAmountMinor)),
        paymentTerms: input.paymentTerms,
        isActive: true,
      })
      .returning();

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "b2b.price_list.created",
      entityType: "b2b_price_list",
      entityId: created.id,
      metadata: { code, paymentTerms: input.paymentTerms },
    });
  }

  async createVolumeTier(
    actorUserId: string,
    storeSlug: string,
    input: {
      priceListId: string;
      variantId?: string | null;
      minQuantity: number;
      unitPriceMinor?: number | null;
      discountBasisPoints?: number;
    },
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);
    assertB2bPlanEligible(auth.store.planTier);

    if (input.minQuantity < 2) {
      throw new DomainError(
        "INVALID_VOLUME_TIER_QTY",
        "La cantidad mínima por volumen debe ser al menos 2 unidades.",
        400,
      );
    }

    const [list] = await this.db
      .select({ id: b2bPriceLists.id })
      .from(b2bPriceLists)
      .where(
        and(
          eq(b2bPriceLists.id, input.priceListId),
          eq(b2bPriceLists.storeId, auth.store.id),
        ),
      )
      .limit(1);

    if (!list) {
      throw new ResourceNotFoundError("Lista de precios mayorista");
    }

    const [created] = await this.db
      .insert(b2bVolumeTiers)
      .values({
        storeId: auth.store.id,
        priceListId: input.priceListId,
        variantId: input.variantId ?? null,
        minQuantity: Math.trunc(input.minQuantity),
        unitPriceMinor:
          input.unitPriceMinor !== undefined && input.unitPriceMinor !== null
            ? Math.max(0, Math.trunc(input.unitPriceMinor))
            : null,
        discountBasisPoints: Math.min(
          9500,
          Math.max(0, Math.trunc(input.discountBasisPoints ?? 0)),
        ),
      })
      .returning();

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "b2b.volume_tier.created",
      entityType: "b2b_volume_tier",
      entityId: created.id,
      metadata: { minQuantity: input.minQuantity },
    });
  }

  async registerPublicCompanyApplication(
    storeSlug: string,
    input: {
      companyName: string;
      taxId: string;
      contactName: string;
      contactEmail: string;
      contactPhone?: string;
    },
  ): Promise<{ companyId: string }> {
    const [store] = await this.db
      .select()
      .from(stores)
      .where(and(eq(stores.slug, storeSlug), eq(stores.status, "ACTIVE")))
      .limit(1);
    if (!store) {
      throw new ResourceNotFoundError("Tienda");
    }

    const cleanEmail = input.contactEmail.trim().toLowerCase();
    const cleanTax = input.taxId.trim().toUpperCase();

    const duplicate = await this.db
      .select({ id: b2bCompanyAccounts.id })
      .from(b2bCompanyAccounts)
      .where(
        and(
          eq(b2bCompanyAccounts.storeId, store.id),
          or(
            eq(b2bCompanyAccounts.contactEmail, cleanEmail),
            eq(b2bCompanyAccounts.taxId, cleanTax),
          ),
        ),
      )
      .limit(1);

    if (duplicate.length > 0) {
      throw new DomainError(
        "B2B_COMPANY_ALREADY_EXISTS",
        "Ya existe una cuenta empresarial registrada con ese identificador fiscal o correo.",
        409,
      );
    }

    const [created] = await this.db
      .insert(b2bCompanyAccounts)
      .values({
        storeId: store.id,
        companyName: input.companyName.trim(),
        taxId: cleanTax,
        contactName: input.contactName.trim(),
        contactEmail: cleanEmail,
        contactPhone: input.contactPhone?.trim() || null,
        approvalStatus: "PENDING",
      })
      .returning();

    return { companyId: created.id };
  }

  async upsertCompanyByMerchant(
    actorUserId: string,
    storeSlug: string,
    input: {
      companyId?: string;
      companyName?: string;
      taxId?: string;
      contactName?: string;
      contactEmail?: string;
      priceListId?: string | null;
      creditLimitMinor: number;
      approvalStatus: B2bCompanyApprovalStatus;
      requiresOrderApproval?: boolean;
      orderApprovalThresholdMinor?: number;
    },
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);
    assertB2bPlanEligible(auth.store.planTier);

    if (input.companyId) {
      const updated = await this.db
        .update(b2bCompanyAccounts)
        .set({
          priceListId: input.priceListId ?? null,
          creditLimitMinor: Math.max(0, Math.trunc(input.creditLimitMinor)),
          approvalStatus: input.approvalStatus,
          requiresOrderApproval: input.requiresOrderApproval ?? true,
          orderApprovalThresholdMinor: Math.max(
            0,
            Math.trunc(input.orderApprovalThresholdMinor ?? 0),
          ),
          updatedAt: nowUtc(),
        })
        .where(
          and(
            eq(b2bCompanyAccounts.id, input.companyId),
            eq(b2bCompanyAccounts.storeId, auth.store.id),
          ),
        )
        .returning();

      if (updated.length === 0) {
        throw new ResourceNotFoundError("Cuenta empresarial");
      }

      await this.audit.record({
        storeId: auth.store.id,
        actorUserId,
        action: "b2b.company.updated",
        entityType: "b2b_company_account",
        entityId: input.companyId,
        metadata: { approvalStatus: input.approvalStatus },
      });
      return;
    }

    const cleanEmail = (input.contactEmail ?? "").trim().toLowerCase();
    const cleanTax = (input.taxId ?? "").trim().toUpperCase();

    const duplicate = await this.db
      .select({ id: b2bCompanyAccounts.id })
      .from(b2bCompanyAccounts)
      .where(
        and(
          eq(b2bCompanyAccounts.storeId, auth.store.id),
          or(
            eq(b2bCompanyAccounts.contactEmail, cleanEmail),
            eq(b2bCompanyAccounts.taxId, cleanTax),
          ),
        ),
      )
      .limit(1);

    if (duplicate.length > 0) {
      throw new DomainError(
        "B2B_COMPANY_ALREADY_EXISTS",
        "Ya existe una cuenta empresarial con ese identificador fiscal o correo.",
        409,
      );
    }

    const [created] = await this.db
      .insert(b2bCompanyAccounts)
      .values({
        storeId: auth.store.id,
        companyName: (input.companyName ?? "").trim(),
        taxId: cleanTax,
        contactName: (input.contactName ?? "").trim(),
        contactEmail: cleanEmail,
        priceListId: input.priceListId ?? null,
        creditLimitMinor: Math.max(0, Math.trunc(input.creditLimitMinor)),
        approvalStatus: input.approvalStatus,
        requiresOrderApproval: input.requiresOrderApproval ?? true,
        orderApprovalThresholdMinor: Math.max(
          0,
          Math.trunc(input.orderApprovalThresholdMinor ?? 0),
        ),
      })
      .returning();

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "b2b.company.created",
      entityType: "b2b_company_account",
      entityId: created.id,
      metadata: { approvalStatus: input.approvalStatus },
    });
  }

  async submitRfqQuote(
    storeSlug: string,
    input: {
      companyName: string;
      requesterName: string;
      requesterEmail: string;
      notes?: string;
      lines: ReadonlyArray<{ variantId: string; quantity: number }>;
    },
  ): Promise<{ quoteId: string; quoteNumber: string; wholesaleTotalMinor: number }> {
    const [store] = await this.db
      .select()
      .from(stores)
      .where(and(eq(stores.slug, storeSlug), eq(stores.status, "ACTIVE")))
      .limit(1);
    if (!store) {
      throw new ResourceNotFoundError("Tienda");
    }

    if (input.lines.length === 0) {
      throw new DomainError(
        "EMPTY_RFQ_LINES",
        "Debes incluir al menos un SKU en la solicitud de cotización.",
        400,
      );
    }

    const cleanEmail = input.requesterEmail.trim().toLowerCase();
    const [company] = await this.db
      .select()
      .from(b2bCompanyAccounts)
      .where(
        and(
          eq(b2bCompanyAccounts.storeId, store.id),
          eq(b2bCompanyAccounts.contactEmail, cleanEmail),
        ),
      )
      .limit(1);

    let activeList: typeof b2bPriceLists.$inferSelect | null = null;
    let tiers: Array<typeof b2bVolumeTiers.$inferSelect> = [];

    if (company?.approvalStatus === "APPROVED" && company.priceListId) {
      const [foundList] = await this.db
        .select()
        .from(b2bPriceLists)
        .where(
          and(
            eq(b2bPriceLists.id, company.priceListId),
            eq(b2bPriceLists.storeId, store.id),
            eq(b2bPriceLists.isActive, true),
          ),
        )
        .limit(1);
      activeList = foundList ?? null;
      if (activeList) {
        tiers = await this.db
          .select()
          .from(b2bVolumeTiers)
          .where(
            and(
              eq(b2bVolumeTiers.storeId, store.id),
              eq(b2bVolumeTiers.priceListId, activeList.id),
            ),
          );
      }
    }

    const storeVariants = await this.db
      .select({
        id: catalogProductVariants.id,
        sku: catalogProductVariants.sku,
        title: catalogProductVariants.title,
        productTitle: catalogProducts.title,
        priceMinor: catalogProductVariants.priceMinor,
      })
      .from(catalogProductVariants)
      .innerJoin(
        catalogProducts,
        eq(catalogProductVariants.productId, catalogProducts.id),
      )
      .where(eq(catalogProductVariants.storeId, store.id));

    const variantMap = new Map(storeVariants.map((v) => [v.id, v]));
    const items: B2bRfqLineItem[] = [];
    let retailSubtotalMinor = 0;
    let wholesaleTotalMinor = 0;

    for (const line of input.lines) {
      const qty = Math.max(1, Math.trunc(line.quantity));
      const v = variantMap.get(line.variantId);
      if (!v) {
        throw new ResourceNotFoundError("Variante de catálogo");
      }

      const wholesaleUnitMinor = activeList
        ? computeWholesaleUnitMinor({
            retailUnitMinor: v.priceMinor,
            quantity: qty,
            listDiscountBasisPoints: activeList.discountBasisPoints,
            tiers,
            variantId: v.id,
          })
        : v.priceMinor;

      items.push({
        variantId: v.id,
        sku: v.sku,
        title: `${v.productTitle} — ${v.title}`,
        quantity: qty,
        retailUnitMinor: v.priceMinor,
        wholesaleUnitMinor,
      });

      retailSubtotalMinor += v.priceMinor * qty;
      wholesaleTotalMinor += wholesaleUnitMinor * qty;
    }

    const needsApproval = Boolean(
      company &&
        company.requiresOrderApproval &&
        wholesaleTotalMinor >= company.orderApprovalThresholdMinor,
    );

    const quoteNumber = `RFQ-${nowUtc().getUTCFullYear()}-${generateOpaqueToken(3).rawToken.toUpperCase()}`;

    const [created] = await this.db
      .insert(b2bRfqQuotes)
      .values({
        storeId: store.id,
        quoteNumber,
        companyAccountId: company?.id ?? null,
        companyName: company?.companyName ?? input.companyName.trim(),
        requesterName: input.requesterName.trim(),
        requesterEmail: cleanEmail,
        currencyCode: store.defaultCurrencyCode,
        status: needsApproval ? "PENDING_APPROVAL" : "SUBMITTED",
        paymentTerms: activeList?.paymentTerms ?? "PREPAID",
        itemsJson: items,
        retailSubtotalMinor,
        wholesaleTotalMinor,
        notes: input.notes?.trim() ?? "",
        validUntil: new Date(nowUtc().getTime() + 14 * 86_400_000),
      })
      .returning();

    return {
      quoteId: created.id,
      quoteNumber: created.quoteNumber,
      wholesaleTotalMinor: created.wholesaleTotalMinor,
    };
  }

  async quoteCustomWholesaleTotal(
    actorUserId: string,
    storeSlug: string,
    quoteId: string,
    customWholesaleTotalMinor: number,
    notes?: string,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);
    assertB2bPlanEligible(auth.store.planTier);

    const [quote] = await this.db
      .select()
      .from(b2bRfqQuotes)
      .where(
        and(
          eq(b2bRfqQuotes.id, quoteId),
          eq(b2bRfqQuotes.storeId, auth.store.id),
        ),
      )
      .limit(1);

    if (!quote) {
      throw new ResourceNotFoundError("Cotización RFQ");
    }

    const nextTotal = Math.max(0, Math.trunc(customWholesaleTotalMinor));
    let nextStatus: B2bRfqStatus = "QUOTED";

    if (quote.companyAccountId) {
      const [company] = await this.db
        .select()
        .from(b2bCompanyAccounts)
        .where(eq(b2bCompanyAccounts.id, quote.companyAccountId))
        .limit(1);
      if (
        company &&
        company.requiresOrderApproval &&
        nextTotal >= company.orderApprovalThresholdMinor
      ) {
        nextStatus = "PENDING_APPROVAL";
      }
    }

    await this.db
      .update(b2bRfqQuotes)
      .set({
        wholesaleTotalMinor: nextTotal,
        status: nextStatus,
        notes: notes !== undefined ? notes.trim() : quote.notes,
        updatedAt: nowUtc(),
      })
      .where(eq(b2bRfqQuotes.id, quote.id));

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "b2b.rfq.quoted",
      entityType: "b2b_rfq_quote",
      entityId: quote.id,
      metadata: { wholesaleTotalMinor: nextTotal, status: nextStatus },
    });
  }

  async decideRfqApproval(
    actorUserId: string,
    storeSlug: string,
    quoteId: string,
    decision: "APPROVE" | "REJECT",
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);
    assertB2bPlanEligible(auth.store.planTier);

    await this.db.transaction(async (tx) => {
      const [quote] = await tx
        .select()
        .from(b2bRfqQuotes)
        .where(
          and(
            eq(b2bRfqQuotes.id, quoteId),
            eq(b2bRfqQuotes.storeId, auth.store.id),
          ),
        )
        .limit(1);

      if (!quote) {
        throw new ResourceNotFoundError("Cotización RFQ");
      }

      if (quote.status === "APPROVED" || quote.status === "REJECTED") {
        throw new DomainError(
          "B2B_RFQ_ALREADY_FINALIZED",
          "La cotización ya fue aprobada o rechazada previamente.",
          409,
        );
      }

      if (decision === "REJECT") {
        await tx
          .update(b2bRfqQuotes)
          .set({ status: "REJECTED", updatedAt: nowUtc() })
          .where(eq(b2bRfqQuotes.id, quote.id));
        return;
      }

      if (quote.companyAccountId) {
        const [company] = await tx
          .select()
          .from(b2bCompanyAccounts)
          .where(eq(b2bCompanyAccounts.id, quote.companyAccountId))
          .limit(1);

        if (company) {
          if (company.priceListId) {
            const [list] = await tx
              .select()
              .from(b2bPriceLists)
              .where(eq(b2bPriceLists.id, company.priceListId))
              .limit(1);
            if (list && quote.wholesaleTotalMinor < list.minOrderAmountMinor) {
              throw new DomainError(
                "B2B_MIN_ORDER_NOT_MET",
                "El importe total no alcanza el mínimo mayorista exigido por la lista asignada.",
                422,
              );
            }
          }

          if (quote.paymentTerms !== "PREPAID") {
            const available =
              company.creditLimitMinor - company.creditUsedMinor;
            if (quote.wholesaleTotalMinor > available) {
              throw new DomainError(
                "B2B_CREDIT_LIMIT_EXCEEDED",
                "El total de la orden supera el cupo de crédito disponible de la empresa.",
                422,
              );
            }

            await tx
              .update(b2bCompanyAccounts)
              .set({
                creditUsedMinor:
                  company.creditUsedMinor + quote.wholesaleTotalMinor,
                updatedAt: nowUtc(),
              })
              .where(eq(b2bCompanyAccounts.id, company.id));
          }
        }
      }

      await tx
        .update(b2bRfqQuotes)
        .set({
          status: "APPROVED",
          approvedByUserId: actorUserId,
          updatedAt: nowUtc(),
        })
        .where(eq(b2bRfqQuotes.id, quote.id));
    });

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action:
        decision === "APPROVE" ? "b2b.rfq.approved" : "b2b.rfq.rejected",
      entityType: "b2b_rfq_quote",
      entityId: quoteId,
    });
  }
}
