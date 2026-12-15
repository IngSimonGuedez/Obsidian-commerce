import { asc, eq } from "drizzle-orm";
import { AuditService } from "@/modules/platform-ops/audit.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  saasGlobalProviders,
  saasGlobalThemes,
  users,
  type GlobalProviderCategory,
  type GlobalProviderStatus,
  type PaymentConfigMode,
  type SaasPlanTier,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

export interface GlobalThemeCatalogItem {
  readonly templateId: string;
  readonly name: string;
  readonly tagline: string;
  readonly idealFor: string;
  readonly minPlanTier: SaasPlanTier;
  readonly previewImageUrl: string;
  readonly accentHex: string;
  readonly isActive: boolean;
  readonly isFeatured: boolean;
  readonly updatedAt: string;
}

export interface GlobalProviderRegistryItem {
  readonly providerCode: string;
  readonly category: GlobalProviderCategory;
  readonly displayName: string;
  readonly regionScope: string;
  readonly mode: PaymentConfigMode;
  readonly status: GlobalProviderStatus;
  readonly endpointHint: string;
  readonly updatedAt: string;
}

const DEFAULT_GLOBAL_THEMES: ReadonlyArray<
  Omit<GlobalThemeCatalogItem, "updatedAt">
> = [
  {
    templateId: "atelier-split",
    name: "Atelier Split",
    tagline: "Cabecera carbón arquitectónica y galería blanca de alto contraste.",
    idealFor: "Diseño industrial, mobiliario, tecnología y objetos D2C",
    minPlanTier: "FREE",
    previewImageUrl: "/demo-catalog/piece-01.png",
    accentHex: "#0787A4",
    isActive: true,
    isFeatured: true,
  },
  {
    templateId: "boutique-editorial",
    name: "Boutique Editorial",
    tagline: "Composición de revista impresa con tipografía serif cálida y foco fotográfico.",
    idealFor: "Moda de autor, joyería contemporánea, cerámica y arte",
    minPlanTier: "FREE",
    previewImageUrl: "/demo-catalog/piece-05.png",
    accentHex: "#9C5B2B",
    isActive: true,
    isFeatured: true,
  },
  {
    templateId: "retail-catalog",
    name: "Catálogo Retail",
    tagline: "Exploración veloz para catálogos extensos con filtros e indicadores de stock.",
    idealFor: "Multimarca, electrónica especializada y equipamiento",
    minPlanTier: "FREE",
    previewImageUrl: "/demo-catalog/piece-11.png",
    accentHex: "#0B7A75",
    isActive: true,
    isFeatured: false,
  },
  {
    templateId: "monolith-luxury",
    name: "Monolith Luxury",
    tagline: "Escaparate monocromo de gran formato con transiciones editoriales silenciosas.",
    idealFor: "Colecciones cápsula de alto ticket y ediciones numeradas",
    minPlanTier: "STARTER",
    previewImageUrl: "/demo-catalog/piece-16.png",
    accentHex: "#161A1C",
    isActive: true,
    isFeatured: true,
  },
  {
    templateId: "galeria-arquitectura",
    name: "Galería Arquitectura",
    tagline: "Retícula suiza asimétrica preparada para catálogos internacionales multidioma.",
    idealFor: "Estudios globales con venta transfronteriza multimoneda",
    minPlanTier: "PROFESSIONAL",
    previewImageUrl: "/demo-catalog/piece-19.png",
    accentHex: "#0787A4",
    isActive: true,
    isFeatured: false,
  },
];

const DEFAULT_GLOBAL_PROVIDERS: ReadonlyArray<
  Omit<GlobalProviderRegistryItem, "updatedAt">
> = [
  {
    providerCode: "STRIPE_GLOBAL",
    category: "PAYMENTS",
    displayName: "Stripe Connect & Billing Global",
    regionScope: "Global + México / Brasil / EE. UU. / Europa",
    mode: "SANDBOX",
    status: "OPERATIONAL",
    endpointHint: "api.stripe.com · Webhooks HMAC SHA-256",
  },
  {
    providerCode: "MERCADOPAGO_LATAM",
    category: "PAYMENTS",
    displayName: "Mercado Pago Checkout & Suscripciones",
    regionScope: "CO · MX · CL · AR · PE · BR · UY",
    mode: "SANDBOX",
    status: "OPERATIONAL",
    endpointHint: "api.mercadopago.com · Tarjetas y efectivo local",
  },
  {
    providerCode: "TRANSACTIONAL_MAIL_CLUSTER",
    category: "EMAIL",
    displayName: "Motor SMTP / API de Correo Transaccional",
    regionScope: "Global DKIM + SPF verificado",
    mode: "LIVE",
    status: "OPERATIONAL",
    endpointHint: "mail.obsidian.commerce · Confirmaciones y alertas",
  },
  {
    providerCode: "EDGE_DNS_SSL_PROVISIONER",
    category: "DNS_SSL",
    displayName: "Aprovisionador TLS 1.3 & Certificados ACME",
    regionScope: "Anycast Edge (Dominios personalizados #070)",
    mode: "LIVE",
    status: "OPERATIONAL",
    endpointHint: "cname.obsidian.commerce · Renovación automática",
  },
  {
    providerCode: "OBJECT_STORAGE_VAULT",
    category: "STORAGE",
    displayName: "Bóveda S3 / R2 de Medios y Entregables Digitales",
    regionScope: "Multi-región Américas",
    mode: "LIVE",
    status: "OPERATIONAL",
    endpointHint: "assets.obsidian.commerce · Galerías y descargas firmadas",
  },
];

/**
 * Superadmin Global Storefront Themes (`#127` -> `#004` `/templates`) &
 * Global Infrastructure Providers (`#134`) Governance Service (`RF-05`).
 */
export class GlobalThemesAndProvidersService {
  private readonly db: DatabaseClient;
  private readonly audit: AuditService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.audit = new AuditService(db);
  }

  private async assertSuperadmin(actorUserId: string): Promise<void> {
    const [actor] = await this.db
      .select({ platformRole: users.platformRole })
      .from(users)
      .where(eq(users.id, actorUserId))
      .limit(1);

    if (!actor || actor.platformRole !== "PLATFORM_SUPERADMIN") {
      throw new DomainError(
        "SUPERADMIN_REQUIRED",
        "Se requiere rol PLATFORM_SUPERADMIN para gobernar plantillas y proveedores globales.",
        403,
      );
    }
  }

  public async ensureSeeds(): Promise<void> {
    const [existingTheme, existingProvider] = await Promise.all([
      this.db
        .select({ id: saasGlobalThemes.templateId })
        .from(saasGlobalThemes)
        .limit(1),
      this.db
        .select({ code: saasGlobalProviders.providerCode })
        .from(saasGlobalProviders)
        .limit(1),
    ]);

    if (existingTheme.length === 0) {
      for (const theme of DEFAULT_GLOBAL_THEMES) {
        await this.db
          .insert(saasGlobalThemes)
          .values(theme)
          .onConflictDoNothing({ target: saasGlobalThemes.templateId });
      }
    }

    if (existingProvider.length === 0) {
      for (const prov of DEFAULT_GLOBAL_PROVIDERS) {
        await this.db
          .insert(saasGlobalProviders)
          .values(prov)
          .onConflictDoNothing({ target: saasGlobalProviders.providerCode });
      }
    }
  }

  /**
   * Public query for `#004` `/templates` — lists strictly `isActive = true` themes.
   */
  public async listActiveThemesForPublicGallery(): Promise<
    readonly GlobalThemeCatalogItem[]
  > {
    await this.ensureSeeds();
    const rows = await this.db
      .select()
      .from(saasGlobalThemes)
      .where(eq(saasGlobalThemes.isActive, true))
      .orderBy(asc(saasGlobalThemes.templateId));

    return rows.map((r) => ({
      templateId: r.templateId,
      name: r.name,
      tagline: r.tagline,
      idealFor: r.idealFor,
      minPlanTier: r.minPlanTier,
      previewImageUrl: r.previewImageUrl,
      accentHex: r.accentHex,
      isActive: r.isActive,
      isFeatured: r.isFeatured,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  public async listAllThemesForSuperadmin(
    actorUserId: string,
  ): Promise<readonly GlobalThemeCatalogItem[]> {
    await this.assertSuperadmin(actorUserId);
    await this.ensureSeeds();
    const rows = await this.db
      .select()
      .from(saasGlobalThemes)
      .orderBy(asc(saasGlobalThemes.templateId));

    return rows.map((r) => ({
      templateId: r.templateId,
      name: r.name,
      tagline: r.tagline,
      idealFor: r.idealFor,
      minPlanTier: r.minPlanTier,
      previewImageUrl: r.previewImageUrl,
      accentHex: r.accentHex,
      isActive: r.isActive,
      isFeatured: r.isFeatured,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  public async updateGlobalTheme(params: {
    actorUserId: string;
    templateId: string;
    minPlanTier: SaasPlanTier;
    isActive: boolean;
    isFeatured?: boolean;
  }): Promise<readonly GlobalThemeCatalogItem[]> {
    await this.assertSuperadmin(params.actorUserId);
    await this.ensureSeeds();

    const [existing] = await this.db
      .select()
      .from(saasGlobalThemes)
      .where(eq(saasGlobalThemes.templateId, params.templateId))
      .limit(1);

    if (!existing) {
      throw new ResourceNotFoundError("La plantilla global");
    }

    await this.db
      .update(saasGlobalThemes)
      .set({
        minPlanTier: params.minPlanTier,
        isActive: params.isActive,
        isFeatured: params.isFeatured ?? existing.isFeatured,
        updatedAt: nowUtc(),
      })
      .where(eq(saasGlobalThemes.templateId, params.templateId));

    await this.audit.record({
      actorUserId: params.actorUserId,
      action: "SUPERADMIN_GLOBAL_THEME_UPDATED",
      entityType: "saas_global_themes",
      entityId: params.templateId,
      metadata: {
        minPlanTier: params.minPlanTier,
        isActive: params.isActive,
      },
    });

    return this.listAllThemesForSuperadmin(params.actorUserId);
  }

  public async listAllProvidersForSuperadmin(
    actorUserId: string,
  ): Promise<readonly GlobalProviderRegistryItem[]> {
    await this.assertSuperadmin(actorUserId);
    await this.ensureSeeds();
    const rows = await this.db
      .select()
      .from(saasGlobalProviders)
      .orderBy(asc(saasGlobalProviders.providerCode));

    return rows.map((r) => ({
      providerCode: r.providerCode,
      category: r.category,
      displayName: r.displayName,
      regionScope: r.regionScope,
      mode: r.mode,
      status: r.status,
      endpointHint: r.endpointHint,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  public async updateGlobalProvider(params: {
    actorUserId: string;
    providerCode: string;
    mode: PaymentConfigMode;
    status: GlobalProviderStatus;
  }): Promise<readonly GlobalProviderRegistryItem[]> {
    await this.assertSuperadmin(params.actorUserId);
    await this.ensureSeeds();

    const [existing] = await this.db
      .select()
      .from(saasGlobalProviders)
      .where(eq(saasGlobalProviders.providerCode, params.providerCode))
      .limit(1);

    if (!existing) {
      throw new ResourceNotFoundError("El proveedor global");
    }

    await this.db
      .update(saasGlobalProviders)
      .set({
        mode: params.mode,
        status: params.status,
        updatedAt: nowUtc(),
      })
      .where(eq(saasGlobalProviders.providerCode, params.providerCode));

    await this.audit.record({
      actorUserId: params.actorUserId,
      action: "SUPERADMIN_GLOBAL_PROVIDER_UPDATED",
      entityType: "saas_global_providers",
      entityId: params.providerCode,
      metadata: { mode: params.mode, status: params.status },
    });

    return this.listAllProvidersForSuperadmin(params.actorUserId);
  }
}
