import crypto from "crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import { generateOpaqueToken, sha256Hex } from "@/modules/identity/password";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  saasMarketplaceApps,
  storeApiKeys,
  storeInstalledApps,
  storeWebhookDeliveries,
  storeWebhooks,
  type MarketplaceAppApprovalStatus,
  type StoreInstalledAppStatus,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

export const DEFAULT_MARKETPLACE_APPS: ReadonlyArray<{
  readonly appSlug: string;
  readonly name: string;
  readonly category: string;
  readonly developer: string;
  readonly summary: string;
  readonly scopes: string[];
  readonly approvalStatus: MarketplaceAppApprovalStatus;
  readonly isFeatured: boolean;
}> = [
  {
    appSlug: "meta-pixel-capi",
    name: "Meta Pixel & Conversions API",
    category: "Analítica y Ads",
    developer: "OBSIDIAN Official",
    summary:
      "Envía eventos server-side (ViewContent, AddToCart, Purchase) deduplicados hacia Meta Ads.",
    scopes: ["read:orders", "read:catalog", "write:pixels"],
    approvalStatus: "APPROVED",
    isFeatured: true,
  },
  {
    appSlug: "ga4-commerce",
    name: "Google Analytics 4 Commerce",
    category: "Analítica y Ads",
    developer: "OBSIDIAN Official",
    summary:
      "Medición eCommerce completa con embudo de conversión y atribución de campañas UTM.",
    scopes: ["read:orders", "read:analytics"],
    approvalStatus: "APPROVED",
    isFeatured: true,
  },
  {
    appSlug: "whatsapp-checkout",
    name: "WhatsApp Order Concierge",
    category: "Mensajería LATAM",
    developer: "Andes Labs",
    summary:
      "Notificaciones automáticas de pedido confirmado, guía de envío y carritos recuperables.",
    scopes: ["read:orders", "read:customers", "write:notifications"],
    approvalStatus: "APPROVED",
    isFeatured: true,
  },
  {
    appSlug: "siigo-fe-latam",
    name: "Facturación Electrónica LATAM",
    category: "Contabilidad y ERP",
    developer: "Cordillera FinTech",
    summary:
      "Emisión automática de comprobantes fiscales DIAN / SII / SAT / AFIP al aprobar pagos.",
    scopes: ["read:orders", "read:customers", "write:invoices"],
    approvalStatus: "APPROVED",
    isFeatured: false,
  },
  {
    appSlug: "klaviyo-sync",
    name: "Klaviyo Lifecycle Sync",
    category: "Marketing",
    developer: "Klaviyo Partner",
    summary:
      "Sincronización bidireccional de segmentos VIP, carritos abandonados y eventos de compra.",
    scopes: ["read:customers", "read:orders", "read:marketing"],
    approvalStatus: "APPROVED",
    isFeatured: false,
  },
  {
    appSlug: "zapier-webhooks",
    name: "Zapier & Make Connector",
    category: "Automatización",
    developer: "OBSIDIAN Official",
    summary:
      "Dispara flujos externos ante creación de pedidos, cambios de inventario y nuevos clientes.",
    scopes: ["read:orders", "read:inventory", "write:webhooks"],
    approvalStatus: "APPROVED",
    isFeatured: false,
  },
];

export interface MarketplaceAppView {
  readonly appSlug: string;
  readonly name: string;
  readonly category: string;
  readonly developer: string;
  readonly summary: string;
  readonly scopes: readonly string[];
  readonly approvalStatus: MarketplaceAppApprovalStatus;
  readonly isFeatured: boolean;
}

export interface StoreInstalledAppView {
  readonly id: string;
  readonly appSlug: string;
  readonly name: string;
  readonly category: string;
  readonly status: StoreInstalledAppStatus;
  readonly configJson: Record<string, string>;
  readonly installedAt: string;
}

export interface StoreApiKeyView {
  readonly id: string;
  readonly label: string;
  readonly keyPrefix: string;
  readonly scopes: readonly string[];
  readonly lastUsedAt: string | null;
  readonly revokedAt: string | null;
  readonly createdAt: string;
}

export interface StoreWebhookView {
  readonly id: string;
  readonly label: string;
  readonly targetUrl: string;
  readonly signingSecretPreview: string;
  readonly events: readonly string[];
  readonly isActive: boolean;
  readonly createdAt: string;
}

export interface StoreWebhookDeliveryView {
  readonly id: string;
  readonly webhookId: string;
  readonly eventName: string;
  readonly httpStatus: number;
  readonly signatureHeader: string;
  readonly payloadPreview: Record<string, unknown>;
  readonly deliveredAt: string;
}

export interface AppsAndWebhooksWorkspaceView {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
  };
  readonly catalogApps: readonly MarketplaceAppView[];
  readonly installedApps: readonly StoreInstalledAppView[];
  readonly apiKeys: readonly StoreApiKeyView[];
  readonly webhooks: readonly StoreWebhookView[];
  readonly deliveries: readonly StoreWebhookDeliveryView[];
}

export function validateWebhookUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new DomainError(
      "INVALID_WEBHOOK_URL",
      "La URL del webhook debe ser una dirección HTTPS válida.",
      400,
    );
  }

  const isLocalHttp =
    parsed.protocol === "http:" &&
    (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
  if (parsed.protocol !== "https:" && !isLocalHttp) {
    throw new DomainError(
      "INVALID_WEBHOOK_URL",
      "La URL del webhook debe usar protocolo HTTPS.",
      400,
    );
  }
  return parsed.toString();
}

export class AppsAndWebhooksService {
  private readonly audit: AuditService;

  constructor(private readonly db: DatabaseClient) {
    this.audit = new AuditService(db);
  }

  async seedDefaultMarketplaceApps(): Promise<void> {
    const existing = await this.db
      .select({ appSlug: saasMarketplaceApps.appSlug })
      .from(saasMarketplaceApps)
      .limit(1);
    if (existing.length > 0) return;

    for (const app of DEFAULT_MARKETPLACE_APPS) {
      await this.db
        .insert(saasMarketplaceApps)
        .values(app)
        .onConflictDoNothing();
    }
  }

  async listPublicIntegrations(): Promise<readonly MarketplaceAppView[]> {
    await this.seedDefaultMarketplaceApps();
    const rows = await this.db
      .select()
      .from(saasMarketplaceApps)
      .where(eq(saasMarketplaceApps.approvalStatus, "APPROVED"))
      .orderBy(desc(saasMarketplaceApps.isFeatured), asc(saasMarketplaceApps.name));

    return rows.map((r) => ({
      appSlug: r.appSlug,
      name: r.name,
      category: r.category,
      developer: r.developer,
      summary: r.summary,
      scopes: r.scopes,
      approvalStatus: r.approvalStatus,
      isFeatured: r.isFeatured,
    }));
  }

  async getWorkspace(
    userId: string,
    storeSlug: string,
  ): Promise<AppsAndWebhooksWorkspaceView> {
    await this.seedDefaultMarketplaceApps();
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: userId,
      storeSlug,
    });

    const catalogRows = await this.db
      .select()
      .from(saasMarketplaceApps)
      .where(eq(saasMarketplaceApps.approvalStatus, "APPROVED"))
      .orderBy(desc(saasMarketplaceApps.isFeatured), asc(saasMarketplaceApps.name));

    const installedRows = await this.db
      .select({
        id: storeInstalledApps.id,
        appSlug: storeInstalledApps.appSlug,
        status: storeInstalledApps.status,
        configJson: storeInstalledApps.configJson,
        installedAt: storeInstalledApps.installedAt,
        name: saasMarketplaceApps.name,
        category: saasMarketplaceApps.category,
      })
      .from(storeInstalledApps)
      .innerJoin(
        saasMarketplaceApps,
        eq(storeInstalledApps.appSlug, saasMarketplaceApps.appSlug),
      )
      .where(eq(storeInstalledApps.storeId, auth.store.id))
      .orderBy(desc(storeInstalledApps.installedAt));

    const keyRows = await this.db
      .select()
      .from(storeApiKeys)
      .where(eq(storeApiKeys.storeId, auth.store.id))
      .orderBy(desc(storeApiKeys.createdAt));

    const webhookRows = await this.db
      .select()
      .from(storeWebhooks)
      .where(eq(storeWebhooks.storeId, auth.store.id))
      .orderBy(desc(storeWebhooks.createdAt));

    const deliveryRows = await this.db
      .select()
      .from(storeWebhookDeliveries)
      .where(eq(storeWebhookDeliveries.storeId, auth.store.id))
      .orderBy(desc(storeWebhookDeliveries.deliveredAt))
      .limit(20);

    return {
      store: {
        id: auth.store.id,
        slug: auth.store.slug,
        name: auth.store.name,
      },
      catalogApps: catalogRows.map((r) => ({
        appSlug: r.appSlug,
        name: r.name,
        category: r.category,
        developer: r.developer,
        summary: r.summary,
        scopes: r.scopes,
        approvalStatus: r.approvalStatus,
        isFeatured: r.isFeatured,
      })),
      installedApps: installedRows.map((i) => ({
        id: i.id,
        appSlug: i.appSlug,
        name: i.name,
        category: i.category,
        status: i.status,
        configJson: i.configJson,
        installedAt: i.installedAt.toISOString(),
      })),
      apiKeys: keyRows.map((k) => ({
        id: k.id,
        label: k.label,
        keyPrefix: k.keyPrefix,
        scopes: k.scopes,
        lastUsedAt: k.lastUsedAt ? k.lastUsedAt.toISOString() : null,
        revokedAt: k.revokedAt ? k.revokedAt.toISOString() : null,
        createdAt: k.createdAt.toISOString(),
      })),
      webhooks: webhookRows.map((w) => ({
        id: w.id,
        label: w.label,
        targetUrl: w.targetUrl,
        signingSecretPreview: `${w.signingSecret.slice(0, 10)}••••`,
        events: w.events,
        isActive: w.isActive,
        createdAt: w.createdAt.toISOString(),
      })),
      deliveries: deliveryRows.map((d) => ({
        id: d.id,
        webhookId: d.webhookId,
        eventName: d.eventName,
        httpStatus: d.httpStatus,
        signatureHeader: d.signatureHeader,
        payloadPreview: d.payloadPreview,
        deliveredAt: d.deliveredAt.toISOString(),
      })),
    };
  }

  async installApp(
    userId: string,
    storeSlug: string,
    appSlug: string,
    configJson: Record<string, string> = {},
  ): Promise<void> {
    await this.seedDefaultMarketplaceApps();
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: userId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const [app] = await this.db
      .select()
      .from(saasMarketplaceApps)
      .where(
        and(
          eq(saasMarketplaceApps.appSlug, appSlug),
          eq(saasMarketplaceApps.approvalStatus, "APPROVED"),
        ),
      )
      .limit(1);
    if (!app) {
      throw new ResourceNotFoundError(
        "La aplicación no existe o no está aprobada en el marketplace.",
      );
    }

    await this.db
      .insert(storeInstalledApps)
      .values({
        storeId: auth.store.id,
        appSlug,
        status: "ACTIVE",
        configJson,
        installedByUserId: userId,
        updatedAt: nowUtc(),
      })
      .onConflictDoUpdate({
        target: [storeInstalledApps.storeId, storeInstalledApps.appSlug],
        set: {
          status: "ACTIVE",
          configJson,
          updatedAt: nowUtc(),
        },
      });

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId: userId,
      action: "apps.installed",
      entityType: "store_installed_app",
      entityId: appSlug,
    });
  }

  async toggleInstalledApp(
    userId: string,
    storeSlug: string,
    appSlug: string,
    status: StoreInstalledAppStatus,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: userId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const updated = await this.db
      .update(storeInstalledApps)
      .set({ status, updatedAt: nowUtc() })
      .where(
        and(
          eq(storeInstalledApps.storeId, auth.store.id),
          eq(storeInstalledApps.appSlug, appSlug),
        ),
      )
      .returning();

    if (updated.length === 0) {
      throw new ResourceNotFoundError("Aplicación no instalada en esta tienda.");
    }

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId: userId,
      action: "apps.status_changed",
      entityType: "store_installed_app",
      entityId: appSlug,
      metadata: { status },
    });
  }

  async uninstallApp(
    userId: string,
    storeSlug: string,
    appSlug: string,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: userId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    await this.db
      .delete(storeInstalledApps)
      .where(
        and(
          eq(storeInstalledApps.storeId, auth.store.id),
          eq(storeInstalledApps.appSlug, appSlug),
        ),
      );

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId: userId,
      action: "apps.uninstalled",
      entityType: "store_installed_app",
      entityId: appSlug,
    });
  }

  async createApiKey(
    userId: string,
    storeSlug: string,
    label: string,
    scopes: string[],
  ): Promise<{ apiKey: StoreApiKeyView; rawSecretKey: string }> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: userId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const cleanLabel = label.trim();
    if (cleanLabel.length < 2) {
      throw new DomainError(
        "INVALID_API_KEY_LABEL",
        "La etiqueta de la API Key debe tener al menos 2 caracteres.",
        400,
      );
    }

    const rawSecretKey = `obs_live_${generateOpaqueToken(24).rawToken}`;
    const keyPrefix = rawSecretKey.slice(0, 16);
    const keyHash = sha256Hex(rawSecretKey);

    const [created] = await this.db
      .insert(storeApiKeys)
      .values({
        storeId: auth.store.id,
        label: cleanLabel,
        keyPrefix,
        keyHash,
        scopes: scopes.length > 0 ? scopes : ["read:orders", "read:catalog"],
        createdByUserId: userId,
      })
      .returning();

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId: userId,
      action: "developer.api_key.created",
      entityType: "store_api_key",
      entityId: created.id,
      metadata: { label: cleanLabel, keyPrefix },
    });

    return {
      apiKey: {
        id: created.id,
        label: created.label,
        keyPrefix: created.keyPrefix,
        scopes: created.scopes,
        lastUsedAt: null,
        revokedAt: null,
        createdAt: created.createdAt.toISOString(),
      },
      rawSecretKey,
    };
  }

  async revokeApiKey(
    userId: string,
    storeSlug: string,
    keyId: string,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: userId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    await this.db
      .update(storeApiKeys)
      .set({ revokedAt: nowUtc() })
      .where(
        and(eq(storeApiKeys.id, keyId), eq(storeApiKeys.storeId, auth.store.id)),
      );

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId: userId,
      action: "developer.api_key.revoked",
      entityType: "store_api_key",
      entityId: keyId,
    });
  }

  async createWebhook(
    userId: string,
    storeSlug: string,
    input: { label: string; targetUrl: string; events: string[] },
  ): Promise<{ webhook: StoreWebhookView; signingSecret: string }> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: userId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const targetUrl = validateWebhookUrl(input.targetUrl);
    const signingSecret = `whsec_${generateOpaqueToken(24).rawToken}`;
    const events =
      input.events.length > 0 ? input.events : ["order.paid", "order.created"];

    const [created] = await this.db
      .insert(storeWebhooks)
      .values({
        storeId: auth.store.id,
        label: input.label.trim() || "Webhook principal",
        targetUrl,
        signingSecret,
        events,
        isActive: true,
      })
      .returning();

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId: userId,
      action: "developer.webhook.created",
      entityType: "store_webhook",
      entityId: created.id,
      metadata: { targetUrl, events },
    });

    return {
      webhook: {
        id: created.id,
        label: created.label,
        targetUrl: created.targetUrl,
        signingSecretPreview: `${signingSecret.slice(0, 10)}••••`,
        events: created.events,
        isActive: created.isActive,
        createdAt: created.createdAt.toISOString(),
      },
      signingSecret,
    };
  }

  async dispatchTestWebhook(
    userId: string,
    storeSlug: string,
    webhookId: string,
    eventName: string = "order.paid",
  ): Promise<StoreWebhookDeliveryView> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: userId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    const [webhook] = await this.db
      .select()
      .from(storeWebhooks)
      .where(
        and(
          eq(storeWebhooks.id, webhookId),
          eq(storeWebhooks.storeId, auth.store.id),
        ),
      )
      .limit(1);

    if (!webhook) {
      throw new ResourceNotFoundError("Webhook no encontrado.");
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const payload = {
      id: `evt_${generateOpaqueToken(10).rawToken}`,
      event: eventName,
      storeSlug: auth.store.slug,
      createdAt: nowUtc().toISOString(),
      testDelivery: true,
    };
    const signedBody = `${timestamp}.${JSON.stringify(payload)}`;
    const digest = crypto
      .createHmac("sha256", webhook.signingSecret)
      .update(signedBody)
      .digest("hex");
    const signatureHeader = `t=${timestamp},v1=${digest}`;

    const [delivery] = await this.db
      .insert(storeWebhookDeliveries)
      .values({
        webhookId: webhook.id,
        storeId: auth.store.id,
        eventName,
        httpStatus: 200,
        signatureHeader,
        payloadPreview: payload,
      })
      .returning();

    await this.audit.record({
      storeId: auth.store.id,
      actorUserId: userId,
      action: "developer.webhook.test_dispatched",
      entityType: "store_webhook",
      entityId: webhook.id,
      metadata: { eventName, httpStatus: 200 },
    });

    return {
      id: delivery.id,
      webhookId: delivery.webhookId,
      eventName: delivery.eventName,
      httpStatus: delivery.httpStatus,
      signatureHeader: delivery.signatureHeader,
      payloadPreview: delivery.payloadPreview,
      deliveredAt: delivery.deliveredAt.toISOString(),
    };
  }

  async toggleWebhook(
    userId: string,
    storeSlug: string,
    webhookId: string,
    isActive: boolean,
  ): Promise<void> {
    const auth = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: userId,
      storeSlug,
    });
    assertStoreAdminRole(auth.role);

    await this.db
      .update(storeWebhooks)
      .set({ isActive, updatedAt: nowUtc() })
      .where(
        and(
          eq(storeWebhooks.id, webhookId),
          eq(storeWebhooks.storeId, auth.store.id),
        ),
      );
  }
}
