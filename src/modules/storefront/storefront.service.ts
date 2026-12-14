import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  buildDefaultStorefrontPages,
  buildDefaultThemeConfig,
  normalizeStorefrontThemeConfig,
  type StorefrontThemeConfig,
} from "@/modules/storefront/theme-config";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  catalogCategories,
  catalogProductImages,
  catalogProducts,
  catalogProductVariants,
  storeMemberships,
  storeOnboardingProfiles,
  storeSettings,
  storefrontPages,
  storefrontThemes,
  stores,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export interface MerchantStorefrontThemeState {
  readonly storeId: string;
  readonly storeSlug: string;
  readonly storeName: string;
  readonly storeStatus: "DRAFT" | "ACTIVE" | "SUSPENDED";
  readonly currencyCode: CurrencyCode;
  readonly role: string;
  readonly draftConfig: StorefrontThemeConfig;
  readonly publishedConfig: StorefrontThemeConfig;
  readonly hasUnpublishedChanges: boolean;
  readonly publishedAt: Date | null;
  readonly updatedAt: Date;
}

export interface StorefrontPageRecord {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly bodyMarkdown: string;
  readonly isPublished: boolean;
  readonly isSystemLegal: boolean;
  readonly updatedAt: Date;
}

export interface PublicStorefrontProductCard {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly subtitle: string | null;
  readonly brandName: string | null;
  readonly categoryId: string | null;
  readonly categoryName: string | null;
  readonly categorySlug: string | null;
  readonly productKind: "PHYSICAL" | "DIGITAL";
  readonly leadImageUrl: string | null;
  readonly minPriceMinor: number;
  readonly formattedMinPrice: string;
  readonly compareAtPriceMinor: number | null;
  readonly formattedCompareAtPrice: string | null;
  readonly inStock: boolean;
  readonly totalStockOnHand: number;
  readonly variantCount: number;
}

export interface PublicStorefrontProductDetail {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly subtitle: string | null;
  readonly description: string;
  readonly brandName: string | null;
  readonly categoryName: string | null;
  readonly categorySlug: string | null;
  readonly productKind: "PHYSICAL" | "DIGITAL";
  readonly trackInventory: boolean;
  readonly allowBackorder: boolean;
  readonly images: Array<{
    readonly id: string;
    readonly url: string;
    readonly altText: string;
  }>;
  readonly variants: Array<{
    readonly id: string;
    readonly title: string;
    readonly sku: string;
    readonly optionValues: Record<string, string>;
    readonly priceMinor: number;
    readonly formattedPrice: string;
    readonly compareAtPriceMinor: number | null;
    readonly formattedCompareAtPrice: string | null;
    readonly stockOnHand: number;
    readonly available: boolean;
    readonly isDefault: boolean;
  }>;
}

export interface PublicStorefrontBootstrap {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly status: "DRAFT" | "ACTIVE" | "SUSPENDED";
    readonly countryCode: string;
    readonly currencyCode: CurrencyCode;
    readonly contactEmail: string;
    readonly contactPhone: string;
    readonly fiscalAddress: string;
    readonly city: string;
    readonly region: string;
  };
  readonly isPreviewDraft: boolean;
  readonly theme: StorefrontThemeConfig;
  readonly categories: Array<{
    readonly id: string;
    readonly name: string;
    readonly slug: string;
    readonly productCount: number;
  }>;
  readonly pages: StorefrontPageRecord[];
}

export class StorefrontService {
  private readonly audit: AuditService;

  constructor(private readonly db: DatabaseClient) {
    this.audit = new AuditService(db);
  }

  private async ensureThemeAndDefaultPages(store: {
    id: string;
    name: string;
  }): Promise<{
    draftConfig: StorefrontThemeConfig;
    publishedConfig: StorefrontThemeConfig;
    hasUnpublishedChanges: boolean;
    publishedAt: Date | null;
    updatedAt: Date;
  }> {
    let [themeRow] = await this.db
      .select()
      .from(storefrontThemes)
      .where(eq(storefrontThemes.storeId, store.id));

    if (!themeRow) {
      const [profile] = await this.db
        .select({ themeTemplateId: storeOnboardingProfiles.themeTemplateId })
        .from(storeOnboardingProfiles)
        .where(eq(storeOnboardingProfiles.storeId, store.id));

      const initial = buildDefaultThemeConfig({
        storeName: store.name,
        templateId: profile?.themeTemplateId ?? null,
      });
      const now = nowUtc();
      const [inserted] = await this.db
        .insert(storefrontThemes)
        .values({
          storeId: store.id,
          draftConfig: initial as unknown as Record<string, unknown>,
          publishedConfig: initial as unknown as Record<string, unknown>,
          hasUnpublishedChanges: false,
          publishedAt: now,
          updatedAt: now,
        })
        .returning();
      themeRow = inserted;
    }

    const existingPages = await this.db
      .select({ id: storefrontPages.id })
      .from(storefrontPages)
      .where(eq(storefrontPages.storeId, store.id));

    if (existingPages.length === 0) {
      const defaults = buildDefaultStorefrontPages(store.name);
      await this.db.insert(storefrontPages).values(
        defaults.map((p) => ({
          storeId: store.id,
          slug: p.slug,
          title: p.title,
          bodyMarkdown: p.bodyMarkdown,
          isPublished: true,
          isSystemLegal: p.isSystemLegal,
        })),
      );
    }

    return {
      draftConfig: normalizeStorefrontThemeConfig(
        themeRow.draftConfig,
        store.name,
      ),
      publishedConfig: normalizeStorefrontThemeConfig(
        themeRow.publishedConfig,
        store.name,
      ),
      hasUnpublishedChanges: themeRow.hasUnpublishedChanges,
      publishedAt: themeRow.publishedAt,
      updatedAt: themeRow.updatedAt,
    };
  }

  /**
   * `#056`–`#062` Loads the merchant's draft + published storefront configuration & pages.
   */
  public async getMerchantEditorWorkspace(params: {
    actorUserId: string;
    storeSlug: string;
  }): Promise<{
    themeState: MerchantStorefrontThemeState;
    pages: StorefrontPageRecord[];
    previewProducts: PublicStorefrontProductCard[];
    categories: Array<{ id: string; name: string; slug: string; productCount: number }>;
  }> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, params);
    const ensured = await this.ensureThemeAndDefaultPages(store);

    const pagesRows = await this.db
      .select()
      .from(storefrontPages)
      .where(eq(storefrontPages.storeId, store.id))
      .orderBy(asc(storefrontPages.slug));

    const previewProducts = await this.loadActiveProductsForStore({
      storeId: store.id,
      currencyCode: store.defaultCurrencyCode as CurrencyCode,
      limit: 6,
    });

    const categories = await this.loadCategoriesWithActiveCounts(store.id);

    return {
      themeState: {
        storeId: store.id,
        storeSlug: store.slug,
        storeName: store.name,
        storeStatus: store.status,
        currencyCode: store.defaultCurrencyCode as CurrencyCode,
        role,
        ...ensured,
      },
      pages: pagesRows.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        bodyMarkdown: p.bodyMarkdown,
        isPublished: p.isPublished,
        isSystemLegal: p.isSystemLegal,
        updatedAt: p.updatedAt,
      })),
      previewProducts,
      categories,
    };
  }

  /**
   * `RF-01`: Saves theme edits strictly into `draft_config` without altering live `published_config`.
   */
  public async saveThemeDraft(params: {
    actorUserId: string;
    storeSlug: string;
    config: StorefrontThemeConfig;
  }): Promise<MerchantStorefrontThemeState> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, params);
    assertStoreAdminRole(role);
    const current = await this.ensureThemeAndDefaultPages(store);

    const normalized = normalizeStorefrontThemeConfig(params.config, store.name);
    const now = nowUtc();

    await this.db
      .update(storefrontThemes)
      .set({
        draftConfig: normalized as unknown as Record<string, unknown>,
        hasUnpublishedChanges: true,
        updatedAt: now,
      })
      .where(eq(storefrontThemes.storeId, store.id));

    return {
      storeId: store.id,
      storeSlug: store.slug,
      storeName: store.name,
      storeStatus: store.status,
      currencyCode: store.defaultCurrencyCode as CurrencyCode,
      role,
      draftConfig: normalized,
      publishedConfig: current.publishedConfig,
      hasUnpublishedChanges: true,
      publishedAt: current.publishedAt,
      updatedAt: now,
    };
  }

  /**
   * `RF-01`: Publishes `draft_config` -> `published_config` (or discards draft back to published).
   */
  public async publishOrDiscardDraft(params: {
    actorUserId: string;
    storeSlug: string;
    action: "publish" | "discard";
  }): Promise<MerchantStorefrontThemeState> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, params);
    assertStoreAdminRole(role);
    const current = await this.ensureThemeAndDefaultPages(store);
    const now = nowUtc();

    if (params.action === "discard") {
      await this.db
        .update(storefrontThemes)
        .set({
          draftConfig: current.publishedConfig as unknown as Record<string, unknown>,
          hasUnpublishedChanges: false,
          updatedAt: now,
        })
        .where(eq(storefrontThemes.storeId, store.id));

      return {
        storeId: store.id,
        storeSlug: store.slug,
        storeName: store.name,
        storeStatus: store.status,
        currencyCode: store.defaultCurrencyCode as CurrencyCode,
        role,
        draftConfig: current.publishedConfig,
        publishedConfig: current.publishedConfig,
        hasUnpublishedChanges: false,
        publishedAt: current.publishedAt,
        updatedAt: now,
      };
    }

    await this.db
      .update(storefrontThemes)
      .set({
        publishedConfig: current.draftConfig as unknown as Record<string, unknown>,
        hasUnpublishedChanges: false,
        publishedAt: now,
        updatedAt: now,
      })
      .where(eq(storefrontThemes.storeId, store.id));

    await this.db
      .update(storeOnboardingProfiles)
      .set({
        themeTemplateId: current.draftConfig.templateId,
      })
      .where(eq(storeOnboardingProfiles.storeId, store.id));

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "storefront.theme_published",
      entityType: "storefront_theme",
      entityId: store.id,
      metadata: {
        templateId: current.draftConfig.templateId,
        allowIndexing: current.draftConfig.seo.allowIndexing,
      },
    });

    return {
      storeId: store.id,
      storeSlug: store.slug,
      storeName: store.name,
      storeStatus: store.status,
      currencyCode: store.defaultCurrencyCode as CurrencyCode,
      role,
      draftConfig: current.draftConfig,
      publishedConfig: current.draftConfig,
      hasUnpublishedChanges: false,
      publishedAt: now,
      updatedAt: now,
    };
  }

  public async upsertPage(params: {
    actorUserId: string;
    storeSlug: string;
    id?: string;
    slug: string;
    title: string;
    bodyMarkdown: string;
    isPublished: boolean;
  }): Promise<StorefrontPageRecord> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, params);
    assertStoreAdminRole(role);
    await this.ensureThemeAndDefaultPages(store);

    const normalizedSlug = params.slug.trim().toLowerCase();
    const now = nowUtc();

    if (params.id) {
      const [existing] = await this.db
        .select()
        .from(storefrontPages)
        .where(
          and(
            eq(storefrontPages.id, params.id),
            eq(storefrontPages.storeId, store.id),
          ),
        );
      if (!existing) throw new ResourceNotFoundError("La página");

      const [updated] = await this.db
        .update(storefrontPages)
        .set({
          slug: existing.isSystemLegal ? existing.slug : normalizedSlug,
          title: params.title.trim(),
          bodyMarkdown: params.bodyMarkdown,
          isPublished: params.isPublished,
          updatedAt: now,
        })
        .where(
          and(
            eq(storefrontPages.id, existing.id),
            eq(storefrontPages.storeId, store.id),
          ),
        )
        .returning();

      return updated;
    }

    const [conflict] = await this.db
      .select({ id: storefrontPages.id })
      .from(storefrontPages)
      .where(
        and(
          eq(storefrontPages.storeId, store.id),
          eq(storefrontPages.slug, normalizedSlug),
        ),
      );
    if (conflict) {
      throw new DomainError(
        "STOREFRONT_PAGE_DUPLICATE_SLUG",
        `Ya existe una página con la ruta /pages/${normalizedSlug}.`,
        409,
      );
    }

    const [created] = await this.db
      .insert(storefrontPages)
      .values({
        storeId: store.id,
        slug: normalizedSlug,
        title: params.title.trim(),
        bodyMarkdown: params.bodyMarkdown,
        isPublished: params.isPublished,
        isSystemLegal: false,
        updatedAt: now,
      })
      .returning();

    return created;
  }

  public async deletePage(params: {
    actorUserId: string;
    storeSlug: string;
    pageId: string;
  }): Promise<{ deletedId: string }> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, params);
    assertStoreAdminRole(role);

    const [existing] = await this.db
      .select()
      .from(storefrontPages)
      .where(
        and(
          eq(storefrontPages.id, params.pageId),
          eq(storefrontPages.storeId, store.id),
        ),
      );
    if (!existing) throw new ResourceNotFoundError("La página");
    if (existing.isSystemLegal) {
      throw new DomainError(
        "SYSTEM_LEGAL_PAGE_PROTECTED",
        "Las páginas legales base no pueden eliminarse; puedes editar su contenido.",
        400,
      );
    }

    await this.db
      .delete(storefrontPages)
      .where(
        and(
          eq(storefrontPages.id, existing.id),
          eq(storefrontPages.storeId, store.id),
        ),
      );

    return { deletedId: existing.id };
  }

  // ---------------------------------------------------------------------------
  // PUBLIC BUYER STOREFRONT READ QUERIES (STRICTLY SCOPED BY store_id + ACTIVE)
  // ---------------------------------------------------------------------------

  public async getPublicBootstrap(params: {
    storeSlug: string;
    previewDraft?: boolean;
    viewerUserId?: string | null;
  }): Promise<PublicStorefrontBootstrap | null> {
    const [store] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.slug, params.storeSlug.toLowerCase()));
    if (!store) return null;

    let allowDraftPreview = false;
    if (params.previewDraft && params.viewerUserId) {
      const [member] = await this.db
        .select({ id: storeMemberships.id })
        .from(storeMemberships)
        .where(
          and(
            eq(storeMemberships.storeId, store.id),
            eq(storeMemberships.userId, params.viewerUserId),
          ),
        );
      allowDraftPreview = Boolean(member);
    }

    const ensured = await this.ensureThemeAndDefaultPages(store);
    const [settings] = await this.db
      .select()
      .from(storeSettings)
      .where(eq(storeSettings.storeId, store.id));

    const categories = await this.loadCategoriesWithActiveCounts(store.id);
    const pagesRows = await this.db
      .select()
      .from(storefrontPages)
      .where(
        and(
          eq(storefrontPages.storeId, store.id),
          eq(storefrontPages.isPublished, true),
        ),
      )
      .orderBy(asc(storefrontPages.slug));

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        status: store.status,
        countryCode: store.countryCode,
        currencyCode: store.defaultCurrencyCode as CurrencyCode,
        contactEmail: settings?.contactEmail ?? "",
        contactPhone: settings?.contactPhone ?? "",
        fiscalAddress: settings?.fiscalAddress ?? "",
        city: settings?.city ?? "",
        region: settings?.region ?? "",
      },
      isPreviewDraft: allowDraftPreview,
      theme: allowDraftPreview ? ensured.draftConfig : ensured.publishedConfig,
      categories,
      pages: pagesRows.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        bodyMarkdown: p.bodyMarkdown,
        isPublished: p.isPublished,
        isSystemLegal: p.isSystemLegal,
        updatedAt: p.updatedAt,
      })),
    };
  }

  public async listPublicCatalogProducts(params: {
    storeSlug: string;
    categorySlug?: string | null;
    query?: string | null;
    sort?: "newest" | "price_asc" | "price_desc";
    limit?: number;
  }): Promise<PublicStorefrontProductCard[]> {
    const [store] = await this.db
      .select({
        id: stores.id,
        status: stores.status,
        defaultCurrencyCode: stores.defaultCurrencyCode,
      })
      .from(stores)
      .where(eq(stores.slug, params.storeSlug.toLowerCase()));
    if (!store || store.status === "SUSPENDED") return [];

    return this.loadActiveProductsForStore({
      storeId: store.id,
      currencyCode: store.defaultCurrencyCode as CurrencyCode,
      categorySlug: params.categorySlug,
      query: params.query,
      sort: params.sort,
      limit: params.limit,
    });
  }

  public async getPublicProductDetail(params: {
    storeSlug: string;
    productSlug: string;
  }): Promise<PublicStorefrontProductDetail | null> {
    const [store] = await this.db
      .select({
        id: stores.id,
        status: stores.status,
        defaultCurrencyCode: stores.defaultCurrencyCode,
      })
      .from(stores)
      .where(eq(stores.slug, params.storeSlug.toLowerCase()));
    if (!store || store.status === "SUSPENDED") return null;

    const currencyCode = store.defaultCurrencyCode as CurrencyCode;

    // Strictly ACTIVE products only (`RF-02` / `CB-01`)
    const [product] = await this.db
      .select()
      .from(catalogProducts)
      .where(
        and(
          eq(catalogProducts.storeId, store.id),
          eq(catalogProducts.slug, params.productSlug.toLowerCase()),
          eq(catalogProducts.status, "ACTIVE"),
        ),
      );
    if (!product) return null;

    let categoryName: string | null = null;
    let categorySlug: string | null = null;
    if (product.categoryId) {
      const [cat] = await this.db
        .select({ name: catalogCategories.name, slug: catalogCategories.slug })
        .from(catalogCategories)
        .where(
          and(
            eq(catalogCategories.id, product.categoryId),
            eq(catalogCategories.storeId, store.id),
          ),
        );
      categoryName = cat?.name ?? null;
      categorySlug = cat?.slug ?? null;
    }

    const [images, variants] = await Promise.all([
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
        .orderBy(desc(catalogProductVariants.isDefault), asc(catalogProductVariants.sku)),
    ]);

    return {
      id: product.id,
      slug: product.slug,
      title: product.title,
      subtitle: product.subtitle,
      description: product.description,
      brandName: product.brandName,
      categoryName,
      categorySlug,
      productKind: product.productKind,
      trackInventory: product.trackInventory,
      allowBackorder: product.allowBackorder,
      images: images.map((img) => ({
        id: img.id,
        url: img.url,
        altText: img.altText || product.title,
      })),
      variants: variants.map((v) => {
        const available =
          product.productKind === "DIGITAL" ||
          !product.trackInventory ||
          product.allowBackorder ||
          v.stockOnHand > 0;
        return {
          id: v.id,
          title: v.title,
          sku: v.sku,
          optionValues: v.optionValues,
          priceMinor: v.priceMinor,
          formattedPrice: Money.fromMinor(v.priceMinor, currencyCode).format(),
          compareAtPriceMinor: v.compareAtPriceMinor,
          formattedCompareAtPrice:
            v.compareAtPriceMinor !== null
              ? Money.fromMinor(v.compareAtPriceMinor, currencyCode).format()
              : null,
          stockOnHand: v.stockOnHand,
          available,
          isDefault: v.isDefault,
        };
      }),
    };
  }

  public async getPublicPage(params: {
    storeSlug: string;
    pageSlug: string;
  }): Promise<StorefrontPageRecord | null> {
    const [store] = await this.db
      .select({ id: stores.id, name: stores.name })
      .from(stores)
      .where(eq(stores.slug, params.storeSlug.toLowerCase()));
    if (!store) return null;

    await this.ensureThemeAndDefaultPages(store);

    const [page] = await this.db
      .select()
      .from(storefrontPages)
      .where(
        and(
          eq(storefrontPages.storeId, store.id),
          eq(storefrontPages.slug, params.pageSlug.toLowerCase()),
          eq(storefrontPages.isPublished, true),
        ),
      );
    return page ?? null;
  }

  public async buildSitemapData(storeSlug: string): Promise<{
    indexable: boolean;
    urls: Array<{ path: string; lastModified: string }>;
  } | null> {
    const [store] = await this.db
      .select()
      .from(stores)
      .where(eq(stores.slug, storeSlug.toLowerCase()));
    if (!store) return null;

    const ensured = await this.ensureThemeAndDefaultPages(store);
    const indexable =
      store.status === "ACTIVE" && ensured.publishedConfig.seo.allowIndexing;

    const [activeProducts, categories, pages] = await Promise.all([
      this.db
        .select({
          slug: catalogProducts.slug,
          updatedAt: catalogProducts.updatedAt,
        })
        .from(catalogProducts)
        .where(
          and(
            eq(catalogProducts.storeId, store.id),
            eq(catalogProducts.status, "ACTIVE"),
          ),
        ),
      this.db
        .select({
          slug: catalogCategories.slug,
          updatedAt: catalogCategories.updatedAt,
        })
        .from(catalogCategories)
        .where(eq(catalogCategories.storeId, store.id)),
      this.db
        .select({
          slug: storefrontPages.slug,
          updatedAt: storefrontPages.updatedAt,
        })
        .from(storefrontPages)
        .where(
          and(
            eq(storefrontPages.storeId, store.id),
            eq(storefrontPages.isPublished, true),
          ),
        ),
    ]);

    const nowIso = nowUtc().toISOString();
    const urls: Array<{ path: string; lastModified: string }> = [
      { path: `/s/${store.slug}`, lastModified: store.updatedAt.toISOString() },
      { path: `/s/${store.slug}/catalog`, lastModified: nowIso },
      { path: `/s/${store.slug}/contact`, lastModified: store.updatedAt.toISOString() },
      ...categories.map((c) => ({
        path: `/s/${store.slug}/categories/${c.slug}`,
        lastModified: c.updatedAt.toISOString(),
      })),
      ...activeProducts.map((p) => ({
        path: `/s/${store.slug}/products/${p.slug}`,
        lastModified: p.updatedAt.toISOString(),
      })),
      ...pages.map((pg) => ({
        path: `/s/${store.slug}/pages/${pg.slug}`,
        lastModified: pg.updatedAt.toISOString(),
      })),
    ];

    return { indexable, urls };
  }

  private async loadCategoriesWithActiveCounts(storeId: string) {
    const [cats, activeProducts] = await Promise.all([
      this.db
        .select()
        .from(catalogCategories)
        .where(eq(catalogCategories.storeId, storeId))
        .orderBy(asc(catalogCategories.sortOrder), asc(catalogCategories.name)),
      this.db
        .select({ categoryId: catalogProducts.categoryId })
        .from(catalogProducts)
        .where(
          and(
            eq(catalogProducts.storeId, storeId),
            eq(catalogProducts.status, "ACTIVE"),
          ),
        ),
    ]);

    const countByCat = new Map<string, number>();
    for (const p of activeProducts) {
      if (p.categoryId) {
        countByCat.set(p.categoryId, (countByCat.get(p.categoryId) ?? 0) + 1);
      }
    }

    return cats.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      productCount: countByCat.get(c.id) ?? 0,
    }));
  }

  private async loadActiveProductsForStore(params: {
    storeId: string;
    currencyCode: CurrencyCode;
    categorySlug?: string | null;
    query?: string | null;
    sort?: "newest" | "price_asc" | "price_desc";
    limit?: number;
  }): Promise<PublicStorefrontProductCard[]> {
    const cats = await this.db
      .select()
      .from(catalogCategories)
      .where(eq(catalogCategories.storeId, params.storeId));
    const catById = new Map(cats.map((c) => [c.id, c]));

    let filterCategoryId: string | null = null;
    if (params.categorySlug) {
      const target = cats.find(
        (c) => c.slug.toLowerCase() === params.categorySlug!.toLowerCase(),
      );
      if (!target) return [];
      filterCategoryId = target.id;
    }

    const products = await this.db
      .select()
      .from(catalogProducts)
      .where(
        and(
          eq(catalogProducts.storeId, params.storeId),
          eq(catalogProducts.status, "ACTIVE"),
          filterCategoryId
            ? eq(catalogProducts.categoryId, filterCategoryId)
            : undefined,
        ),
      )
      .orderBy(desc(catalogProducts.updatedAt));

    if (products.length === 0) return [];
    const productIds = products.map((p) => p.id);

    const [images, variants] = await Promise.all([
      this.db
        .select()
        .from(catalogProductImages)
        .where(
          and(
            eq(catalogProductImages.storeId, params.storeId),
            inArray(catalogProductImages.productId, productIds),
          ),
        )
        .orderBy(asc(catalogProductImages.sortOrder)),
      this.db
        .select()
        .from(catalogProductVariants)
        .where(
          and(
            eq(catalogProductVariants.storeId, params.storeId),
            inArray(catalogProductVariants.productId, productIds),
          ),
        ),
    ]);

    const leadImgByProd = new Map<string, string>();
    for (const img of images) {
      if (!leadImgByProd.has(img.productId)) {
        leadImgByProd.set(img.productId, img.url);
      }
    }

    const variantsByProd = new Map<string, typeof variants>();
    for (const v of variants) {
      const list = variantsByProd.get(v.productId) ?? [];
      list.push(v);
      variantsByProd.set(v.productId, list);
    }

    const q = params.query?.trim().toLowerCase() ?? "";

    let cards: PublicStorefrontProductCard[] = products
      .map((p) => {
        const pVars = variantsByProd.get(p.id) ?? [];
        const minVar =
          pVars.length > 0
            ? pVars.reduce((acc, cur) =>
                cur.priceMinor < acc.priceMinor ? cur : acc,
              )
            : null;
        const minPriceMinor = minVar?.priceMinor ?? 0;
        const compareAtPriceMinor = minVar?.compareAtPriceMinor ?? null;
        const totalStockOnHand = pVars.reduce((acc, v) => acc + v.stockOnHand, 0);
        const inStock =
          p.productKind === "DIGITAL" ||
          !p.trackInventory ||
          p.allowBackorder ||
          totalStockOnHand > 0;
        const cat = p.categoryId ? catById.get(p.categoryId) : null;

        return {
          id: p.id,
          slug: p.slug,
          title: p.title,
          subtitle: p.subtitle,
          brandName: p.brandName,
          categoryId: p.categoryId,
          categoryName: cat?.name ?? null,
          categorySlug: cat?.slug ?? null,
          productKind: p.productKind,
          leadImageUrl: leadImgByProd.get(p.id) ?? null,
          minPriceMinor,
          formattedMinPrice: Money.fromMinor(
            minPriceMinor,
            params.currencyCode,
          ).format(),
          compareAtPriceMinor,
          formattedCompareAtPrice:
            compareAtPriceMinor !== null && compareAtPriceMinor > minPriceMinor
              ? Money.fromMinor(compareAtPriceMinor, params.currencyCode).format()
              : null,
          inStock,
          totalStockOnHand,
          variantCount: Math.max(1, pVars.length),
        };
      })
      .filter((card) => {
        if (!q) return true;
        return (
          card.title.toLowerCase().includes(q) ||
          (card.subtitle ?? "").toLowerCase().includes(q) ||
          (card.brandName ?? "").toLowerCase().includes(q) ||
          (card.categoryName ?? "").toLowerCase().includes(q)
        );
      });

    if (params.sort === "price_asc") {
      cards = [...cards].sort((a, b) => a.minPriceMinor - b.minPriceMinor);
    } else if (params.sort === "price_desc") {
      cards = [...cards].sort((a, b) => b.minPriceMinor - a.minPriceMinor);
    }

    return params.limit ? cards.slice(0, params.limit) : cards;
  }
}
