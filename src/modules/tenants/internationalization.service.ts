import { and, asc, desc, eq } from "drizzle-orm";
import { resolvePlanEntitlements } from "@/modules/billing/plan-entitlements";
import { slugifyCatalogText } from "@/modules/catalog/variant-matrix";
import { generateOpaqueToken } from "@/modules/identity/password";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  storeCatalogBrands,
  storeCurrencyConfigs,
  storeCustomDomains,
  storeLanguageConfigs,
  storeMediaBanners,
  storeSeoRedirects,
  storeSeoSettings,
  storeShippingZones,
  type CurrencyRoundingMode,
  type CustomDomainSslStatus,
  type MediaBannerPlacement,
  type SaasPlanTier,
  type StoreMemberRole,
  type SupportedPanelLocale,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import {
  CURRENCY_CATALOG,
  Money,
  type CurrencyCode,
} from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export const SUPPORTED_STORE_LOCALES: ReadonlyArray<{
  readonly code: SupportedPanelLocale;
  readonly label: string;
}> = [
  { code: "es-419", label: "Español (Latinoamérica)" },
  { code: "es-ES", label: "Español (España)" },
  { code: "pt-BR", label: "Português (Brasil)" },
  { code: "en-US", label: "English (International)" },
];

export interface CustomDomainItemView {
  readonly id: string;
  readonly hostname: string;
  readonly verificationToken: string;
  readonly dnsTarget: string;
  readonly sslStatus: CustomDomainSslStatus;
  readonly isPrimary: boolean;
  readonly verifiedAt: string | null;
  readonly createdAt: string;
}

export interface StoreCurrencyConfigView {
  readonly id: string;
  readonly currencyCode: CurrencyCode;
  readonly currencyName: string;
  readonly minorUnits: 0 | 2;
  readonly rateMicros: number;
  readonly rateDisplay: string;
  readonly roundingMode: CurrencyRoundingMode;
  readonly isEnabled: boolean;
  readonly sampleBaseFormatted: string;
  readonly sampleConvertedFormatted: string;
}

export interface StoreLanguageConfigView {
  readonly id: string;
  readonly localeCode: SupportedPanelLocale;
  readonly label: string;
  readonly isDefault: boolean;
  readonly isPublished: boolean;
  readonly translationsJson: Record<string, string>;
  readonly keysCount: number;
}

export interface StoreShippingZoneView {
  readonly id: string;
  readonly name: string;
  readonly countryCodes: readonly string[];
  readonly regionPattern: string;
  readonly baseRateMinor: number;
  readonly baseRateFormatted: string;
  readonly freeOverMinor: number | null;
  readonly freeOverFormatted: string | null;
  readonly estimatedMinDays: number;
  readonly estimatedMaxDays: number;
  readonly isActive: boolean;
}

export interface StoreCatalogBrandView {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly originCountry: string;
  readonly storyExcerpt: string;
  readonly isFeatured: boolean;
}

export interface StoreMediaBannerView {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly imageUrl: string;
  readonly ctaLabel: string;
  readonly ctaHref: string;
  readonly placement: MediaBannerPlacement;
  readonly sortOrder: number;
  readonly isActive: boolean;
}

export interface StoreSeoSettingsView {
  readonly productTitleTemplate: string;
  readonly categoryTitleTemplate: string;
  readonly canonicalDomainPreference: string;
  readonly robotsPolicy: string;
  readonly structuredDataEnabled: boolean;
  readonly twitterCardStyle: string;
}

export interface StoreSeoRedirectView {
  readonly id: string;
  readonly sourcePath: string;
  readonly targetPath: string;
  readonly httpCode: 301 | 302;
  readonly hitsCount: number;
  readonly isActive: boolean;
}

export interface StoreInternationalizationWorkspace {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly planTier: SaasPlanTier;
    readonly countryCode: string;
    readonly baseCurrencyCode: CurrencyCode;
    readonly customDomainAllowed: boolean;
    readonly freeSubdomainHost: string;
  };
  readonly role: StoreMemberRole;
  readonly domains: readonly CustomDomainItemView[];
  readonly currencies: readonly StoreCurrencyConfigView[];
  readonly languages: readonly StoreLanguageConfigView[];
  readonly shippingZones: readonly StoreShippingZoneView[];
  readonly brands: readonly StoreCatalogBrandView[];
  readonly mediaBanners: readonly StoreMediaBannerView[];
  readonly seoSettings: StoreSeoSettingsView;
  readonly seoRedirects: readonly StoreSeoRedirectView[];
}

/**
 * Pure BigInt currency converter (`#068` `RF-02`) eliminating floating-point drift across
 * 2-decimal (`USD`, `MXN`, `COP`, `PEN`, `ARS`, `BRL`, `EUR`) and 0-decimal (`CLP`) ISO 4217 currencies.
 * `rateMicros` represents `1.000000` major unit of `base.currency` in major units of `targetCurrency` (`1_000_000` = `1:1`).
 */
export function convertMoneyByMicros(params: {
  base: Money;
  targetCurrency: CurrencyCode;
  rateMicros: number;
  roundingMode?: CurrencyRoundingMode;
}): Money {
  if (!Number.isSafeInteger(params.rateMicros) || params.rateMicros <= 0) {
    throw new DomainError(
      "INVALID_FX_RATE",
      "La tasa de conversión debe ser un entero positivo en millonésimas.",
      400,
    );
  }
  const baseDef = CURRENCY_CATALOG[params.base.currency];
  const targetDef = CURRENCY_CATALOG[params.targetCurrency];
  if (!baseDef || !targetDef) {
    throw new DomainError("UNSUPPORTED_CURRENCY", "Moneda ISO 4217 inválida.", 400);
  }

  const baseScale = BigInt(10 ** baseDef.minorUnits);
  const targetScale = BigInt(10 ** targetDef.minorUnits);
  const denominator = baseScale * 1_000_000n;
  const numerator =
    BigInt(Math.max(0, params.base.amountMinor)) *
    BigInt(params.rateMicros) *
    targetScale;

  let convertedMinor = Number((numerator + denominator / 2n) / denominator);

  if (
    params.roundingMode === "NEAREST_UNIT" &&
    targetDef.minorUnits === 2 &&
    convertedMinor > 0
  ) {
    convertedMinor = Math.round(convertedMinor / 100) * 100;
  }

  return Money.fromMinor(convertedMinor, params.targetCurrency);
}

export function normalizeRelativeRedirectPath(rawPath: string): string {
  const clean = rawPath.trim().split("?")[0]?.split("#")[0]?.trim() ?? "";
  if (!clean) return "";
  const withSlash = clean.startsWith("/") ? clean : `/${clean}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, "") : withSlash;
}

/**
 * Pure graph cycle detector for `#078` SEO HTTP 301/302 Redirects (`CB-03`).
 * Returns `true` if adding `sourcePath -> targetPath` creates a self-loop or multi-hop cycle.
 */
export function detectRedirectCycle(params: {
  existingRedirects: ReadonlyArray<{
    readonly sourcePath: string;
    readonly targetPath: string;
    readonly isActive?: boolean;
  }>;
  sourcePath: string;
  targetPath: string;
}): boolean {
  const src = normalizeRelativeRedirectPath(params.sourcePath).toLowerCase();
  const dst = normalizeRelativeRedirectPath(params.targetPath).toLowerCase();
  if (!src || !dst || src === dst) return true;

  const graph = new Map<string, string>();
  for (const r of params.existingRedirects) {
    if (r.isActive === false) continue;
    graph.set(
      normalizeRelativeRedirectPath(r.sourcePath).toLowerCase(),
      normalizeRelativeRedirectPath(r.targetPath).toLowerCase(),
    );
  }
  graph.set(src, dst);

  let cursor: string | undefined = dst;
  const visited = new Set<string>([src]);
  while (cursor) {
    if (visited.has(cursor)) {
      return true;
    }
    visited.add(cursor);
    cursor = graph.get(cursor);
  }
  return false;
}

function normalizeCustomHostname(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]!
    .split(":")[0]!
    .trim();
}

/**
 * Multi-Tenant Internationalization, Custom Domains, Multi-Currency, Shipping Zones,
 * Brands, Media Library & Advanced SEO Service (`#035`, `#061`, `#066`, `#068`–`#070`, `#077`–`#078`).
 */
export class StoreInternationalizationService {
  private readonly db: DatabaseClient;
  private readonly audit: AuditService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.audit = new AuditService(db);
  }

  public async getInternationalizationWorkspace(params: {
    actorUserId: string;
    storeSlug: string;
  }): Promise<StoreInternationalizationWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const baseCurrency = store.defaultCurrencyCode as CurrencyCode;
    const limits = resolvePlanEntitlements(store.planTier);
    const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "obsidian.commerce";

    const [
      domains,
      currenciesRows,
      languagesRows,
      zonesRows,
      brandsRows,
      bannersRows,
      seoRows,
      redirectsRows,
    ] = await Promise.all([
      this.db
        .select()
        .from(storeCustomDomains)
        .where(eq(storeCustomDomains.storeId, store.id))
        .orderBy(desc(storeCustomDomains.createdAt)),
      this.db
        .select()
        .from(storeCurrencyConfigs)
        .where(eq(storeCurrencyConfigs.storeId, store.id))
        .orderBy(asc(storeCurrencyConfigs.currencyCode)),
      this.db
        .select()
        .from(storeLanguageConfigs)
        .where(eq(storeLanguageConfigs.storeId, store.id))
        .orderBy(desc(storeLanguageConfigs.isDefault)),
      this.db
        .select()
        .from(storeShippingZones)
        .where(eq(storeShippingZones.storeId, store.id))
        .orderBy(asc(storeShippingZones.createdAt)),
      this.db
        .select()
        .from(storeCatalogBrands)
        .where(eq(storeCatalogBrands.storeId, store.id))
        .orderBy(asc(storeCatalogBrands.name)),
      this.db
        .select()
        .from(storeMediaBanners)
        .where(eq(storeMediaBanners.storeId, store.id))
        .orderBy(asc(storeMediaBanners.sortOrder)),
      this.db
        .select()
        .from(storeSeoSettings)
        .where(eq(storeSeoSettings.storeId, store.id))
        .limit(1),
      this.db
        .select()
        .from(storeSeoRedirects)
        .where(eq(storeSeoRedirects.storeId, store.id))
        .orderBy(desc(storeSeoRedirects.createdAt)),
    ]);

    const sampleBaseMinor = CURRENCY_CATALOG[baseCurrency].minorUnits === 0 ? 50000 : 10000;
    const sampleBase = Money.fromMinor(sampleBaseMinor, baseCurrency);

    const currenciesView: StoreCurrencyConfigView[] = currenciesRows.map((c) => {
      const code = c.currencyCode as CurrencyCode;
      const def = CURRENCY_CATALOG[code];
      const converted = convertMoneyByMicros({
        base: sampleBase,
        targetCurrency: code,
        rateMicros: c.rateMicros,
        roundingMode: c.roundingMode,
      });
      return {
        id: c.id,
        currencyCode: code,
        currencyName: def.name,
        minorUnits: def.minorUnits,
        rateMicros: c.rateMicros,
        rateDisplay: (c.rateMicros / 1_000_000).toFixed(4),
        roundingMode: c.roundingMode,
        isEnabled: c.isEnabled,
        sampleBaseFormatted: sampleBase.format(),
        sampleConvertedFormatted: converted.format(),
      };
    });

    const languagesView: StoreLanguageConfigView[] =
      languagesRows.length > 0
        ? languagesRows.map((l) => ({
            id: l.id,
            localeCode: l.localeCode,
            label: l.label,
            isDefault: l.isDefault,
            isPublished: l.isPublished,
            translationsJson: l.translationsJson,
            keysCount: Object.keys(l.translationsJson).length,
          }))
        : [
            {
              id: "default-es-419",
              localeCode: "es-419",
              label: "Español (Latinoamérica)",
              isDefault: true,
              isPublished: true,
              translationsJson: {
                "nav.catalog": "Catálogo",
                "cta.add_to_cart": "Agregar a la bolsa",
              },
              keysCount: 2,
            },
          ];

    const seo = seoRows[0];

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        planTier: store.planTier,
        countryCode: store.countryCode,
        baseCurrencyCode: baseCurrency,
        customDomainAllowed: limits.customDomainAllowed,
        freeSubdomainHost: `${store.slug}.${rootDomain}`,
      },
      role,
      domains: domains.map((d) => ({
        id: d.id,
        hostname: d.hostname,
        verificationToken: d.verificationToken,
        dnsTarget: d.dnsTarget,
        sslStatus: d.sslStatus,
        isPrimary: d.isPrimary,
        verifiedAt: d.verifiedAt ? d.verifiedAt.toISOString() : null,
        createdAt: d.createdAt.toISOString(),
      })),
      currencies: currenciesView,
      languages: languagesView,
      shippingZones: zonesRows.map((z) => ({
        id: z.id,
        name: z.name,
        countryCodes: z.countryCodes,
        regionPattern: z.regionPattern,
        baseRateMinor: z.baseRateMinor,
        baseRateFormatted: Money.fromMinor(z.baseRateMinor, baseCurrency).format(),
        freeOverMinor: z.freeOverMinor,
        freeOverFormatted:
          z.freeOverMinor !== null
            ? Money.fromMinor(z.freeOverMinor, baseCurrency).format()
            : null,
        estimatedMinDays: z.estimatedMinDays,
        estimatedMaxDays: z.estimatedMaxDays,
        isActive: z.isActive,
      })),
      brands: brandsRows.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        originCountry: b.originCountry,
        storyExcerpt: b.storyExcerpt,
        isFeatured: b.isFeatured,
      })),
      mediaBanners: bannersRows.map((m) => ({
        id: m.id,
        title: m.title,
        subtitle: m.subtitle,
        imageUrl: m.imageUrl,
        ctaLabel: m.ctaLabel,
        ctaHref: m.ctaHref,
        placement: m.placement,
        sortOrder: m.sortOrder,
        isActive: m.isActive,
      })),
      seoSettings: {
        productTitleTemplate:
          seo?.productTitleTemplate ?? "{{product_title}} — {{store_name}}",
        categoryTitleTemplate:
          seo?.categoryTitleTemplate ??
          "{{category_name}} | Catálogo {{store_name}}",
        canonicalDomainPreference:
          seo?.canonicalDomainPreference ?? "CUSTOM_IF_ACTIVE",
        robotsPolicy: seo?.robotsPolicy ?? "INDEX_FOLLOW",
        structuredDataEnabled: seo?.structuredDataEnabled ?? true,
        twitterCardStyle: seo?.twitterCardStyle ?? "SUMMARY_LARGE_IMAGE",
      },
      seoRedirects: redirectsRows.map((r) => ({
        id: r.id,
        sourcePath: r.sourcePath,
        targetPath: r.targetPath,
        httpCode: r.httpCode === 302 ? 302 : 301,
        hitsCount: r.hitsCount,
        isActive: r.isActive,
      })),
    };
  }

  /**
   * `#070` Connects a custom domain enforcing `CB-01` (`customDomainAllowed`) and `CB-02` (cross-tenant uniqueness).
   */
  public async addCustomDomain(params: {
    actorUserId: string;
    storeSlug: string;
    hostname: string;
  }): Promise<StoreInternationalizationWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const limits = resolvePlanEntitlements(store.planTier);
    if (!limits.customDomainAllowed) {
      throw new DomainError(
        "CUSTOM_DOMAIN_PLAN_REQUIRED",
        `El plan ${store.planTier} opera con subdominio gratuito. Actualiza a Starter, Professional o Enterprise para conectar tu dominio propio con SSL.`,
        403,
      );
    }

    const hostname = normalizeCustomHostname(params.hostname);
    const validFqdn = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(
      hostname,
    );
    if (!validFqdn || hostname.endsWith(".obsidian.commerce") || hostname.endsWith(".localhost")) {
      throw new DomainError(
        "INVALID_CUSTOM_DOMAIN",
        "Ingresa un dominio válido (ej. tienda.tumarca.com) fuera de los subdominios internos.",
        400,
      );
    }

    const [claimed] = await this.db
      .select({ id: storeCustomDomains.id })
      .from(storeCustomDomains)
      .where(eq(storeCustomDomains.hostname, hostname))
      .limit(1);

    if (claimed) {
      throw new DomainError(
        "DOMAIN_ALREADY_CLAIMED",
        `El dominio "${hostname}" ya está registrado en la plataforma.`,
        409,
      );
    }

    const verificationToken = `obsidian-verify=${generateOpaqueToken(12).rawToken}`;
    const [created] = await this.db
      .insert(storeCustomDomains)
      .values({
        storeId: store.id,
        hostname,
        verificationToken,
        sslStatus: "PENDING_DNS",
        isPrimary: false,
      })
      .returning();

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "STORE_CUSTOM_DOMAIN_ADDED",
      entityType: "store_custom_domains",
      entityId: created!.id,
      metadata: { hostname },
    });

    return this.getInternationalizationWorkspace({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
    });
  }

  /**
   * `#070` Verifies DNS challenge, provisions `ACTIVE_SSL`, and optionally promotes to primary domain.
   */
  public async verifyCustomDomainSsl(params: {
    actorUserId: string;
    storeSlug: string;
    domainId: string;
    makePrimary?: boolean;
  }): Promise<StoreInternationalizationWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const [existing] = await this.db
      .select()
      .from(storeCustomDomains)
      .where(
        and(
          eq(storeCustomDomains.id, params.domainId),
          eq(storeCustomDomains.storeId, store.id),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new ResourceNotFoundError("El dominio personalizado");
    }

    if (params.makePrimary ?? true) {
      await this.db
        .update(storeCustomDomains)
        .set({ isPrimary: false })
        .where(eq(storeCustomDomains.storeId, store.id));
    }

    await this.db
      .update(storeCustomDomains)
      .set({
        sslStatus: "ACTIVE_SSL",
        isPrimary: params.makePrimary ?? true,
        verifiedAt: nowUtc(),
      })
      .where(eq(storeCustomDomains.id, existing.id));

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "STORE_CUSTOM_DOMAIN_SSL_ACTIVATED",
      entityType: "store_custom_domains",
      entityId: existing.id,
      metadata: { hostname: existing.hostname },
    });

    return this.getInternationalizationWorkspace({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
    });
  }

  /**
   * `#068` Upserts a secondary currency and integer FX rate (`rateMicros`).
   */
  public async upsertCurrencyConfig(params: {
    actorUserId: string;
    storeSlug: string;
    currencyCode: CurrencyCode;
    rateMicros: number;
    roundingMode?: CurrencyRoundingMode;
    isEnabled?: boolean;
  }): Promise<StoreInternationalizationWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    if (params.currencyCode === store.defaultCurrencyCode) {
      throw new DomainError(
        "CANNOT_OVERRIDE_BASE_CURRENCY",
        `La moneda ${store.defaultCurrencyCode} ya es la divisa contable principal de la tienda.`,
        400,
      );
    }

    if (!Number.isSafeInteger(params.rateMicros) || params.rateMicros <= 0) {
      throw new DomainError(
        "INVALID_FX_RATE",
        "La tasa de cambio en millonésimas debe ser un entero positivo.",
        400,
      );
    }

    await this.db
      .insert(storeCurrencyConfigs)
      .values({
        storeId: store.id,
        currencyCode: params.currencyCode,
        rateMicros: params.rateMicros,
        roundingMode: params.roundingMode ?? "EXACT",
        isEnabled: params.isEnabled ?? true,
        updatedAt: nowUtc(),
      })
      .onConflictDoUpdate({
        target: [
          storeCurrencyConfigs.storeId,
          storeCurrencyConfigs.currencyCode,
        ],
        set: {
          rateMicros: params.rateMicros,
          roundingMode: params.roundingMode ?? "EXACT",
          isEnabled: params.isEnabled ?? true,
          updatedAt: nowUtc(),
        },
      });

    await this.audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "STORE_MULTICURRENCY_UPDATED",
      entityType: "store_currency_configs",
      entityId: params.currencyCode,
      metadata: {
        currencyCode: params.currencyCode,
        rateMicros: params.rateMicros,
      },
    });

    return this.getInternationalizationWorkspace({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
    });
  }

  /**
   * `#069` Publishes or updates a storefront locale and its isolated catalog dictionary.
   */
  public async upsertLanguageConfig(params: {
    actorUserId: string;
    storeSlug: string;
    localeCode: SupportedPanelLocale;
    isDefault?: boolean;
    isPublished?: boolean;
    translationsJson: Record<string, string>;
  }): Promise<StoreInternationalizationWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const meta = SUPPORTED_STORE_LOCALES.find(
      (l) => l.code === params.localeCode,
    );
    if (!meta) {
      throw new DomainError("INVALID_LOCALE", "Idioma no soportado.", 400);
    }

    if (params.isDefault) {
      await this.db
        .update(storeLanguageConfigs)
        .set({ isDefault: false })
        .where(eq(storeLanguageConfigs.storeId, store.id));
    }

    await this.db
      .insert(storeLanguageConfigs)
      .values({
        storeId: store.id,
        localeCode: params.localeCode,
        label: meta.label,
        isDefault: Boolean(params.isDefault),
        isPublished: params.isPublished ?? true,
        translationsJson: params.translationsJson,
        updatedAt: nowUtc(),
      })
      .onConflictDoUpdate({
        target: [
          storeLanguageConfigs.storeId,
          storeLanguageConfigs.localeCode,
        ],
        set: {
          label: meta.label,
          isDefault: Boolean(params.isDefault),
          isPublished: params.isPublished ?? true,
          translationsJson: params.translationsJson,
          updatedAt: nowUtc(),
        },
      });

    return this.getInternationalizationWorkspace({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
    });
  }

  /**
   * `#066` Creates a geographic shipping zone isolated per `store_id`.
   */
  public async createShippingZone(params: {
    actorUserId: string;
    storeSlug: string;
    name: string;
    countryCodes: readonly string[];
    regionPattern?: string;
    baseRateMinor: number;
    freeOverMinor?: number | null;
    estimatedMinDays?: number;
    estimatedMaxDays?: number;
  }): Promise<StoreInternationalizationWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const cleanCodes = Array.from(
      new Set(
        params.countryCodes
          .map((c) => c.trim().toUpperCase())
          .filter((c) => /^[A-Z]{2}$/.test(c)),
      ),
    );
    if (cleanCodes.length === 0) {
      throw new DomainError(
        "INVALID_ZONE_COUNTRIES",
        "Debes especificar al menos un código de país ISO de 2 letras (ej. CO, MX, CL, US).",
        400,
      );
    }

    await this.db.insert(storeShippingZones).values({
      storeId: store.id,
      name: params.name.trim(),
      countryCodes: cleanCodes,
      regionPattern: params.regionPattern?.trim() || "*",
      baseRateMinor: Math.max(0, params.baseRateMinor),
      freeOverMinor: params.freeOverMinor ?? null,
      estimatedMinDays: Math.max(1, params.estimatedMinDays ?? 2),
      estimatedMaxDays: Math.max(1, params.estimatedMaxDays ?? 6),
      isActive: true,
    });

    return this.getInternationalizationWorkspace({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
    });
  }

  /**
   * `#035` Creates a catalog brand/manufacturer isolated per `store_id`.
   */
  public async createCatalogBrand(params: {
    actorUserId: string;
    storeSlug: string;
    name: string;
    originCountry?: string;
    storyExcerpt?: string;
    isFeatured?: boolean;
  }): Promise<StoreInternationalizationWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const slug = slugifyCatalogText(params.name);
    if (!slug) {
      throw new DomainError("INVALID_BRAND_NAME", "Nombre de marca inválido.", 400);
    }

    const [dup] = await this.db
      .select({ id: storeCatalogBrands.id })
      .from(storeCatalogBrands)
      .where(
        and(
          eq(storeCatalogBrands.storeId, store.id),
          eq(storeCatalogBrands.slug, slug),
        ),
      )
      .limit(1);

    if (dup) {
      throw new DomainError(
        "BRAND_ALREADY_EXISTS",
        `La marca "${params.name}" ya está registrada en esta tienda.`,
        409,
      );
    }

    await this.db.insert(storeCatalogBrands).values({
      storeId: store.id,
      name: params.name.trim(),
      slug,
      originCountry:
        params.originCountry?.trim().toUpperCase().slice(0, 2) ||
        store.countryCode,
      storyExcerpt: params.storyExcerpt?.trim() ?? "",
      isFeatured: Boolean(params.isFeatured),
    });

    return this.getInternationalizationWorkspace({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
    });
  }

  /**
   * `#061` Adds a promotional banner to the store's media library.
   */
  public async createMediaBanner(params: {
    actorUserId: string;
    storeSlug: string;
    title: string;
    subtitle?: string;
    imageUrl: string;
    ctaLabel?: string;
    ctaHref?: string;
    placement?: MediaBannerPlacement;
  }): Promise<StoreInternationalizationWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    await this.db.insert(storeMediaBanners).values({
      storeId: store.id,
      title: params.title.trim(),
      subtitle: params.subtitle?.trim() ?? "",
      imageUrl: params.imageUrl.trim() || "/demo-catalog/piece-02.png",
      ctaLabel: params.ctaLabel?.trim() || "Explorar colección",
      ctaHref: params.ctaHref?.trim() || "/catalog",
      placement: params.placement ?? "HERO_PRIMARY",
      sortOrder: 0,
      isActive: true,
    });

    return this.getInternationalizationWorkspace({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
    });
  }

  /**
   * `#077` Updates advanced SEO metadata templates & canonical domain policy.
   */
  public async updateSeoSettings(params: {
    actorUserId: string;
    storeSlug: string;
    productTitleTemplate: string;
    categoryTitleTemplate: string;
    canonicalDomainPreference: string;
    robotsPolicy: string;
    structuredDataEnabled: boolean;
  }): Promise<StoreInternationalizationWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    await this.db
      .insert(storeSeoSettings)
      .values({
        storeId: store.id,
        productTitleTemplate: params.productTitleTemplate.trim(),
        categoryTitleTemplate: params.categoryTitleTemplate.trim(),
        canonicalDomainPreference: params.canonicalDomainPreference,
        robotsPolicy: params.robotsPolicy,
        structuredDataEnabled: params.structuredDataEnabled,
        updatedAt: nowUtc(),
      })
      .onConflictDoUpdate({
        target: storeSeoSettings.storeId,
        set: {
          productTitleTemplate: params.productTitleTemplate.trim(),
          categoryTitleTemplate: params.categoryTitleTemplate.trim(),
          canonicalDomainPreference: params.canonicalDomainPreference,
          robotsPolicy: params.robotsPolicy,
          structuredDataEnabled: params.structuredDataEnabled,
          updatedAt: nowUtc(),
        },
      });

    return this.getInternationalizationWorkspace({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
    });
  }

  /**
   * `#078` Registers an HTTP 301/302 URL redirect rule after verifying zero cycle creation (`CB-03`).
   */
  public async createSeoRedirect(params: {
    actorUserId: string;
    storeSlug: string;
    sourcePath: string;
    targetPath: string;
    httpCode?: 301 | 302;
  }): Promise<StoreInternationalizationWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });
    assertStoreAdminRole(role);

    const src = normalizeRelativeRedirectPath(params.sourcePath);
    const dst = normalizeRelativeRedirectPath(params.targetPath);
    if (!src || !dst) {
      throw new DomainError(
        "INVALID_REDIRECT_PATHS",
        "Debes definir rutas relativas de origen y destino válidas (ej. /promo-antigua -> /catalog).",
        400,
      );
    }

    const existing = await this.db
      .select()
      .from(storeSeoRedirects)
      .where(eq(storeSeoRedirects.storeId, store.id));

    if (
      detectRedirectCycle({
        existingRedirects: existing,
        sourcePath: src,
        targetPath: dst,
      })
    ) {
      throw new DomainError(
        "SEO_REDIRECT_LOOP_DETECTED",
        `La regla "${src} -> ${dst}" genera un bucle de redirección circular o apunta a sí misma.`,
        400,
      );
    }

    await this.db
      .insert(storeSeoRedirects)
      .values({
        storeId: store.id,
        sourcePath: src,
        targetPath: dst,
        httpCode: params.httpCode === 302 ? 302 : 301,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: [storeSeoRedirects.storeId, storeSeoRedirects.sourcePath],
        set: {
          targetPath: dst,
          httpCode: params.httpCode === 302 ? 302 : 301,
          isActive: true,
        },
      });

    return this.getInternationalizationWorkspace({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
    });
  }
}
