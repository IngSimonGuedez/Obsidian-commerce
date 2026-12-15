import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { slugifyCatalogText } from "@/modules/catalog/variant-matrix";
import { sha256Hex } from "@/modules/identity/password";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  catalogProducts,
  catalogProductVariants,
  multichannelConnections,
  storeApiKeys,
  storeMultiStorefronts,
  storeOrders,
  stores,
  type SalesChannelCode,
  type SalesChannelStatus,
  type SupportedPanelLocale,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import type { CurrencyCode } from "@/shared/domain/money";
import { nowUtc } from "@/shared/domain/utc-date";

export const SALES_CHANNELS_CATALOG: ReadonlyArray<{
  readonly code: SalesChannelCode;
  readonly name: string;
  readonly category: string;
  readonly description: string;
}> = [
  {
    code: "INSTAGRAM_SHOP",
    name: "Instagram Shopping",
    category: "Social Commerce",
    description: "Etiquetado directo de productos en Reels, Stories y catálogo Meta.",
  },
  {
    code: "FACEBOOK_COMMERCE",
    name: "Facebook Shops",
    category: "Social Commerce",
    description: "Sincronización de inventario y variantes hacia Meta Commerce Manager.",
  },
  {
    code: "GOOGLE_SHOPPING",
    name: "Google Merchant Center",
    category: "Search & Shopping",
    description: "Feed estructurado GTIN/SKU para fichas gratuitas y Shopping Ads.",
  },
  {
    code: "MERCADO_LIBRE",
    name: "Mercado Libre LATAM",
    category: "Marketplace Regional",
    description: "Publicación y sincronización de existencias en CO, MX, CL, AR, PE y BR.",
  },
  {
    code: "AMAZON_SELLER",
    name: "Amazon Seller Central",
    category: "Marketplace Global",
    description: "Conector de catálogo y precios para expansión internacional FBM/FBA.",
  },
  {
    code: "TIKTOK_SHOP",
    name: "TikTok Shop",
    category: "Social Commerce",
    description: "Catálogo en vivo para campañas de creadores y checkout directo.",
  },
];

const CHANNEL_NAME_MAP = new Map<SalesChannelCode, string>(
  SALES_CHANNELS_CATALOG.map((c) => [c.code, c.name]),
);

export function buildOpenApi31Spec(storeSlug?: string) {
  return {
    openapi: "3.1.0",
    info: {
      title: "OBSIDIAN Commerce Public API v1",
      version: "1.0.0",
      description: storeSlug
        ? `API pública headless y multicanal aislada para el comercio ${storeSlug}.`
        : "API pública multi-tenant autenticada por Bearer API Key SHA-256.",
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "obs_live_<token>",
        },
      },
    },
    security: [{ bearerAuth: [] }],
    paths: {
      "/api/v1/catalog": {
        get: {
          summary: "Listar productos activos y variantes del comercio",
          description: "Requiere scope read:catalog.",
          responses: {
            "200": { description: "Listado de catálogo activo" },
            "401": { description: "API Key inválida o revocada" },
            "403": { description: "Scope insuficiente" },
          },
        },
      },
      "/api/v1/orders": {
        get: {
          summary: "Consultar pedidos recientes del comercio",
          description: "Requiere scope read:orders.",
          responses: {
            "200": { description: "Listado de pedidos del comercio" },
            "401": { description: "API Key inválida o revocada" },
            "403": { description: "Scope insuficiente" },
          },
        },
      },
      "/api/v1/openapi": {
        get: {
          summary: "Especificación OpenAPI 3.1.0",
          responses: { "200": { description: "Documento JSON OpenAPI 3.1.0" } },
        },
      },
    },
  };
}

export interface MultichannelConnectionView {
  readonly id: string;
  readonly channelCode: SalesChannelCode;
  readonly channelName: string;
  readonly accountHandle: string;
  readonly status: SalesChannelStatus;
  readonly syncIntervalMinutes: number;
  readonly syncedProductsCount: number;
  readonly lastSyncSummary: string;
  readonly lastSyncedAt: string | null;
}

export interface MultiStorefrontView {
  readonly id: string;
  readonly name: string;
  readonly handle: string;
  readonly localeCode: SupportedPanelLocale;
  readonly currencyCode: CurrencyCode;
  readonly themeTemplateId: string;
  readonly customHostname: string | null;
  readonly isActive: boolean;
  readonly previewPath: string;
}

export interface MultichannelWorkspaceView {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly currencyCode: CurrencyCode;
  };
  readonly channels: readonly MultichannelConnectionView[];
  readonly storefronts: readonly MultiStorefrontView[];
  readonly activeApiKeysCount: number;
  readonly activeProductsCount: number;
  readonly openApiUrl: string;
}

export class MultichannelPublicApiService {
  private readonly audit: AuditService;

  constructor(private readonly db: DatabaseClient) {
    this.audit = new AuditService(db);
  }

  async getWorkspace(
    actorUserId: string,
    storeSlug: string,
  ): Promise<MultichannelWorkspaceView> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });

    const channelRows = await this.db
      .select()
      .from(multichannelConnections)
      .where(eq(multichannelConnections.storeId, auth.store.id))
      .orderBy(asc(multichannelConnections.channelCode));

    const storefrontRows = await this.db
      .select()
      .from(storeMultiStorefronts)
      .where(eq(storeMultiStorefronts.storeId, auth.store.id))
      .orderBy(desc(storeMultiStorefronts.createdAt));

    const keyRows = await this.db
      .select({ id: storeApiKeys.id })
      .from(storeApiKeys)
      .where(
        and(
          eq(storeApiKeys.storeId, auth.store.id),
          isNull(storeApiKeys.revokedAt),
        ),
      );

    const activeProducts = await this.db
      .select({ id: catalogProducts.id })
      .from(catalogProducts)
      .where(
        and(
          eq(catalogProducts.storeId, auth.store.id),
          eq(catalogProducts.status, "ACTIVE"),
        ),
      );

    return {
      store: {
        id: auth.store.id,
        slug: auth.store.slug,
        name: auth.store.name,
        currencyCode: auth.store.defaultCurrencyCode as CurrencyCode,
      },
      channels: channelRows.map((c) => ({
        id: c.id,
        channelCode: c.channelCode,
        channelName: CHANNEL_NAME_MAP.get(c.channelCode) ?? c.channelCode,
        accountHandle: c.accountHandle,
        status: c.status,
        syncIntervalMinutes: c.syncIntervalMinutes,
        syncedProductsCount: c.syncedProductsCount,
        lastSyncSummary: c.lastSyncSummary,
        lastSyncedAt: c.lastSyncedAt ? c.lastSyncedAt.toISOString() : null,
      })),
      storefronts: storefrontRows.map((s) => ({
        id: s.id,
        name: s.name,
        handle: s.handle,
        localeCode: s.localeCode,
        currencyCode: s.currencyCode as CurrencyCode,
        themeTemplateId: s.themeTemplateId,
        customHostname: s.customHostname,
        isActive: s.isActive,
        previewPath: `/s/${auth.store.slug}?sf=${s.handle}&currency=${s.currencyCode}`,
      })),
      activeApiKeysCount: keyRows.length,
      activeProductsCount: activeProducts.length,
      openApiUrl: "/api/v1/openapi",
    };
  }

  async connectChannel(
    actorUserId: string,
    storeSlug: string,
    input: {
      channelCode: SalesChannelCode;
      accountHandle: string;
      status?: SalesChannelStatus;
      syncIntervalMinutes?: number;
    },
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const interval = Math.min(
      1440,
      Math.max(15, Math.trunc(input.syncIntervalMinutes ?? 60)),
    );
    const status = input.status ?? "CONNECTED";

    await this.db
      .insert(multichannelConnections)
      .values({
        storeId: auth.store.id,
        channelCode: input.channelCode,
        accountHandle: input.accountHandle.trim(),
        status,
        syncIntervalMinutes: interval,
        updatedAt: nowUtc(),
      })
      .onConflictDoUpdate({
        target: [
          multichannelConnections.storeId,
          multichannelConnections.channelCode,
        ],
        set: {
          accountHandle: input.accountHandle.trim(),
          status,
          syncIntervalMinutes: interval,
          updatedAt: nowUtc(),
        },
      });

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "multichannel.channel.connected",
      entityType: "multichannel_connection",
      entityId: input.channelCode,
      metadata: { status, interval },
    });
  }

  async triggerChannelSync(
    actorUserId: string,
    storeSlug: string,
    channelCode: SalesChannelCode,
  ): Promise<{ syncedProductsCount: number }> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const [conn] = await this.db
      .select()
      .from(multichannelConnections)
      .where(
        and(
          eq(multichannelConnections.storeId, auth.store.id),
          eq(multichannelConnections.channelCode, channelCode),
        ),
      )
      .limit(1);

    if (!conn || conn.status !== "CONNECTED") {
      throw new DomainError(
        "CHANNEL_NOT_ACTIVE",
        "El canal debe estar conectado y activo para ejecutar la sincronización.",
        409,
      );
    }

    const activeProducts = await this.db
      .select({ id: catalogProducts.id })
      .from(catalogProducts)
      .where(
        and(
          eq(catalogProducts.storeId, auth.store.id),
          eq(catalogProducts.status, "ACTIVE"),
        ),
      );

    const count = activeProducts.length;
    const now = nowUtc();
    const summary = `Feed sincronizado: ${count} producto(s) activo(s) exportado(s) a ${CHANNEL_NAME_MAP.get(channelCode) ?? channelCode}`;

    await this.db
      .update(multichannelConnections)
      .set({
        syncedProductsCount: count,
        lastSyncSummary: summary,
        lastSyncedAt: now,
        updatedAt: now,
      })
      .where(eq(multichannelConnections.id, conn.id));

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "multichannel.channel.synced",
      entityType: "multichannel_connection",
      entityId: channelCode,
      metadata: { syncedProductsCount: count },
    });

    return { syncedProductsCount: count };
  }

  async createMultiStorefront(
    actorUserId: string,
    storeSlug: string,
    input: {
      name: string;
      handle: string;
      localeCode: SupportedPanelLocale;
      currencyCode: CurrencyCode;
      themeTemplateId?: string;
      customHostname?: string | null;
    },
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const cleanHandle = slugifyCatalogText(input.handle || input.name);
    if (!cleanHandle) {
      throw new DomainError(
        "INVALID_STOREFRONT_HANDLE",
        "El identificador (handle) del storefront es inválido.",
        400,
      );
    }

    const existing = await this.db
      .select({ id: storeMultiStorefronts.id })
      .from(storeMultiStorefronts)
      .where(
        and(
          eq(storeMultiStorefronts.storeId, auth.store.id),
          eq(storeMultiStorefronts.handle, cleanHandle),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      throw new DomainError(
        "STOREFRONT_HANDLE_EXISTS",
        "Ya existe un storefront adicional con ese handle en la tienda.",
        409,
      );
    }

    const [created] = await this.db
      .insert(storeMultiStorefronts)
      .values({
        storeId: auth.store.id,
        name: input.name.trim(),
        handle: cleanHandle,
        localeCode: input.localeCode,
        currencyCode: input.currencyCode,
        themeTemplateId: input.themeTemplateId?.trim() || "atelier-split",
        customHostname: input.customHostname?.trim() || null,
        isActive: true,
      })
      .returning();

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId,
      action: "multichannel.storefront.created",
      entityType: "store_multi_storefront",
      entityId: created.id,
      metadata: { handle: cleanHandle, currencyCode: input.currencyCode },
    });
  }

  async toggleMultiStorefront(
    actorUserId: string,
    storeSlug: string,
    storefrontId: string,
    isActive: boolean,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const updated = await this.db
      .update(storeMultiStorefronts)
      .set({ isActive })
      .where(
        and(
          eq(storeMultiStorefronts.id, storefrontId),
          eq(storeMultiStorefronts.storeId, auth.store.id),
        ),
      )
      .returning();

    if (updated.length === 0) {
      throw new ResourceNotFoundError("Storefront adicional");
    }
  }

  async authenticatePublicApiKey(rawBearerKey: string | null | undefined): Promise<{
    keyId: string;
    storeId: string;
    storeSlug: string;
    currencyCode: CurrencyCode;
    scopes: readonly string[];
  }> {
    const clean = (rawBearerKey ?? "").trim();
    if (!clean) {
      throw new DomainError(
        "INVALID_API_KEY",
        "Cabecera Authorization Bearer requerida.",
        401,
      );
    }

    const hash = sha256Hex(clean);
    const [row] = await this.db
      .select({
        keyId: storeApiKeys.id,
        storeId: storeApiKeys.storeId,
        scopes: storeApiKeys.scopes,
        revokedAt: storeApiKeys.revokedAt,
        storeSlug: stores.slug,
        currencyCode: stores.defaultCurrencyCode,
      })
      .from(storeApiKeys)
      .innerJoin(stores, eq(storeApiKeys.storeId, stores.id))
      .where(eq(storeApiKeys.keyHash, hash))
      .limit(1);

    if (!row || row.revokedAt !== null) {
      throw new DomainError(
        "INVALID_API_KEY",
        "API Key inválida o revocada.",
        401,
      );
    }

    await this.db
      .update(storeApiKeys)
      .set({ lastUsedAt: nowUtc() })
      .where(eq(storeApiKeys.id, row.keyId));

    return {
      keyId: row.keyId,
      storeId: row.storeId,
      storeSlug: row.storeSlug,
      currencyCode: row.currencyCode as CurrencyCode,
      scopes: row.scopes,
    };
  }

  async listPublicApiCatalog(rawBearerKey: string | null | undefined) {
    const auth = await this.authenticatePublicApiKey(rawBearerKey);
    if (!auth.scopes.includes("read:catalog")) {
      throw new DomainError(
        "INSUFFICIENT_API_SCOPE",
        "La API Key no posee el scope read:catalog.",
        403,
      );
    }

    const products = await this.db
      .select()
      .from(catalogProducts)
      .where(
        and(
          eq(catalogProducts.storeId, auth.storeId),
          eq(catalogProducts.status, "ACTIVE"),
        ),
      )
      .orderBy(asc(catalogProducts.title));

    const variants = await this.db
      .select()
      .from(catalogProductVariants)
      .where(eq(catalogProductVariants.storeId, auth.storeId));

    const variantsByProduct = new Map<
      string,
      Array<{
        id: string;
        sku: string;
        title: string;
        priceMinor: number;
        stockOnHand: number;
      }>
    >();
    for (const v of variants) {
      const list = variantsByProduct.get(v.productId) ?? [];
      list.push({
        id: v.id,
        sku: v.sku,
        title: v.title,
        priceMinor: v.priceMinor,
        stockOnHand: v.stockOnHand,
      });
      variantsByProduct.set(v.productId, list);
    }

    return {
      storeSlug: auth.storeSlug,
      currencyCode: auth.currencyCode,
      products: products.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        description: p.description,
        variants: variantsByProduct.get(p.id) ?? [],
      })),
    };
  }

  async listPublicApiOrders(rawBearerKey: string | null | undefined) {
    const auth = await this.authenticatePublicApiKey(rawBearerKey);
    if (!auth.scopes.includes("read:orders")) {
      throw new DomainError(
        "INSUFFICIENT_API_SCOPE",
        "La API Key no posee el scope read:orders.",
        403,
      );
    }

    const rows = await this.db
      .select({
        id: storeOrders.id,
        orderNumber: storeOrders.orderNumber,
        status: storeOrders.status,
        paymentStatus: storeOrders.paymentStatus,
        currencyCode: storeOrders.currencyCode,
        totalMinor: storeOrders.totalMinor,
        createdAt: storeOrders.createdAt,
      })
      .from(storeOrders)
      .where(eq(storeOrders.storeId, auth.storeId))
      .orderBy(desc(storeOrders.createdAt))
      .limit(50);

    return {
      storeSlug: auth.storeSlug,
      orders: rows.map((r) => ({
        id: r.id,
        orderNumber: r.orderNumber,
        status: r.status,
        paymentStatus: r.paymentStatus,
        currencyCode: r.currencyCode,
        totalMinor: r.totalMinor,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }
}
