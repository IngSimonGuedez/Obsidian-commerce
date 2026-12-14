import { and, desc, eq } from "drizzle-orm";
import { slugifyCatalogText } from "@/modules/catalog/variant-matrix";
import { AuditService } from "@/modules/platform-ops/audit.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  saasCmsEntries,
  users,
  type SaasCmsEntryStatus,
  type SaasCmsEntryType,
} from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

export interface SaasCmsEntryView {
  readonly id: string;
  readonly entryType: SaasCmsEntryType;
  readonly slug: string;
  readonly title: string;
  readonly excerpt: string;
  readonly bodyMarkdown: string;
  readonly category: string;
  readonly authorName: string;
  readonly readingMinutes: number;
  readonly companyName: string | null;
  readonly countryCode: string | null;
  readonly headlineMetric: string | null;
  readonly quoteAuthorRole: string | null;
  readonly coverImageUrl: string | null;
  readonly isFeatured: boolean;
  readonly status: SaasCmsEntryStatus;
  readonly publishedAt: string | null;
  readonly updatedAt: string;
}

export interface SaveSaasCmsEntryInput {
  readonly id?: string;
  readonly entryType: SaasCmsEntryType;
  readonly slug?: string;
  readonly title: string;
  readonly excerpt: string;
  readonly bodyMarkdown: string;
  readonly category: string;
  readonly authorName: string;
  readonly readingMinutes?: number;
  readonly companyName?: string | null;
  readonly countryCode?: string | null;
  readonly headlineMetric?: string | null;
  readonly quoteAuthorRole?: string | null;
  readonly coverImageUrl?: string | null;
  readonly isFeatured?: boolean;
  readonly status: SaasCmsEntryStatus;
}

const INITIAL_CMS_SEED: ReadonlyArray<
  Omit<SaveSaasCmsEntryInput, "id"> & { readonly slug: string }
> = [
  {
    entryType: "CASE_STUDY",
    slug: "casa-bruma-bogota-conversion-movil",
    title: "Cómo Casa Bruma triplicó su facturación directa en Colombia y México",
    excerpt:
      "El estudio bogotano de objetos arquitectónicos migró 180 referencias a OBSIDIAN, unificando cobros en COP y USD con 0% de comisión propia del SaaS.",
    bodyMarkdown:
      "Casa Bruma operaba con pedidos manuales por mensajería y hojas de cálculo desconectadas. Al trasladar su catálogo con el importador CSV y activar Mercado Pago junto a Stripe, eliminó sobreventas en lanzamientos limitados y redujo a cero las discrepancias de inventario gracias al libro Kardex inmutable.",
    category: "Diseño y Objetos",
    authorName: "Camila Restrepo",
    quoteAuthorRole: "Cofundadora · Casa Bruma (Bogotá, CO)",
    companyName: "Casa Bruma",
    countryCode: "CO",
    headlineMetric: "+184% conversión móvil",
    coverImageUrl: "/demo-catalog/piece-03.png",
    readingMinutes: 4,
    isFeatured: true,
    status: "PUBLISHED",
  },
  {
    entryType: "CASE_STUDY",
    slug: "taller-cordillera-santiago-clp-sin-decimales",
    title: "Taller Cordillera: precisión contable en pesos chilenos y despacho en 14 horas",
    excerpt:
      "Con precios enteros en CLP, cálculo automático de IVA 19% y comprobantes fiscales listos para imprimir, el equipo redujo 70% su carga operativa.",
    bodyMarkdown:
      "Las plataformas genéricas solían introducir errores de redondeo decimal en pesos chilenos. Con el motor monetario ISO 4217 de OBSIDIAN y el tablero de órdenes en tiempo real, Taller Cordillera procesa cientos de despachos mensuales desde Santiago hacia todo el Cono Sur.",
    category: "Mobiliario de Autor",
    authorName: "Matías Valenzuela",
    quoteAuthorRole: "Director de Operaciones · Taller Cordillera (Santiago, CL)",
    companyName: "Taller Cordillera",
    countryCode: "CL",
    headlineMetric: "-70% tiempo operativo",
    coverImageUrl: "/demo-catalog/piece-09.png",
    readingMinutes: 4,
    isFeatured: false,
    status: "PUBLISHED",
  },
  {
    entryType: "CASE_STUDY",
    slug: "estudio-lumen-cdmx-recompra-fidelizacion",
    title: "Estudio Lumen elevó su tasa de recompra al 41% con fidelización y cupones",
    excerpt:
      "La marca mexicana de iluminación técnica combinó segmentos VIP automáticos y recordatorios de carrito para recuperar ventas de alto ticket.",
    bodyMarkdown:
      "Mediante la suite de retención integrada en OBSIDIAN, Estudio Lumen identificó compradores recurrentes y automatizó beneficios por puntos acumulados, logrando sostener un ticket promedio superior a US$ 310 sin depender de marketplaces externos.",
    category: "Iluminación Técnica",
    authorName: "Sofía Mondragón",
    quoteAuthorRole: "Directora Comercial · Estudio Lumen (CDMX, MX)",
    companyName: "Estudio Lumen",
    countryCode: "MX",
    headlineMetric: "41% tasa de recompra",
    coverImageUrl: "/demo-catalog/piece-14.png",
    readingMinutes: 5,
    isFeatured: false,
    status: "PUBLISHED",
  },
  {
    entryType: "BLOG_POST",
    slug: "arquitectura-precios-iso-4217-latinoamerica",
    title: "Por qué almacenar dinero en enteros menores evita pérdidas contables en LATAM",
    excerpt:
      "Guía práctica sobre manejo de centavos en USD/MXN/PEN frente a monedas sin decimales como CLP, impuestos incluidos y conciliación de pasarelas.",
    bodyMarkdown: `## El costo oculto de la coma flotante en comercio electrónico

Cuando una tienda calcula descuentos porcentuales e impuestos jurisdiccionales (IVA 19%, IGV 18%, ITBMS 7%) usando números \`float\`, aparecen descuadres de centavos entre lo cobrado por la pasarela y el comprobante del cliente.

### Tres reglas de ingeniería financiera para escalar sin fricción

1. **Unidad mínima entera (\`amount_minor\`):** Representa siempre US$ 49.00 como \`4900\` y $35.000 CLP como \`35000\` junto a su código ISO 4217.
2. **Descuentos en puntos base:** Un cupón del 15% se evalúa como \`1500 bps\` con tope estricto en el subtotal del pedido para impedir totales negativos.
3. **Webhooks idempotentes:** Cada confirmación de Stripe o Mercado Pago debe registrarse por \`provider_event_id\` antes de descontar inventario.`,
    category: "Ingeniería Comercial",
    authorName: "Equipo de Arquitectura OBSIDIAN",
    readingMinutes: 6,
    coverImageUrl: "/demo-catalog/piece-01.png",
    isFeatured: true,
    status: "PUBLISHED",
  },
  {
    entryType: "BLOG_POST",
    slug: "guia-impuestos-iva-igv-itbms-tiendas-online",
    title: "Guía regional de IVA, IGV e ITBMS para marcas D2C que venden en varios países",
    excerpt:
      "Cuándo publicar precios con impuesto incluido frente a impuesto adicionado en el checkout según las expectativas del comprador latinoamericano.",
    bodyMarkdown: `## Transparencia tributaria que protege la conversión

En la mayoría de mercados minoristas de América Latina, el comprador espera que el precio exhibido en la ficha de producto ya contemple el impuesto al consumo. Sorprenderlo en el último paso del checkout eleva el abandono de bolsa.

### Buenas prácticas recomendadas

- Configura la etiqueta oficial de tu jurisdicción (\`IVA\`, \`IGV\`, \`ITBMS\`) y verifica el desglose neto/impuesto en tus comprobantes imprimibles.
- Mantén tarifas de envío claras y ofrece un umbral visible de envío gratuito para elevar el ticket promedio.`,
    category: "Fiscalidad LATAM",
    authorName: "Unidad Fiscal OBSIDIAN",
    readingMinutes: 5,
    coverImageUrl: "/demo-catalog/piece-06.png",
    isFeatured: false,
    status: "PUBLISHED",
  },
  {
    entryType: "BLOG_POST",
    slug: "como-eliminar-sobreventas-kardex-transaccional",
    title: "Lanzamientos de alta demanda: cómo evitar sobreventas con reserva ACID y Kardex",
    excerpt:
      "Qué ocurre bajo el capó cuando veinte compradores intentan adquirir simultáneamente la última unidad disponible de una colección.",
    bodyMarkdown: `## El inventario no es un contador decorativo

Durante un lanzamiento o campaña promocional, las consultas concurrentes sin bloqueo atómico provocan vender dos veces la misma pieza física.

### Trazabilidad completa desde el alta hasta la post-venta

Cada ajuste manual, carga por CSV, reserva de checkout o devolución aprobada con reingreso al almacén genera un asiento inmutable en el libro Kardex con saldo previo, variación y responsable.`,
    category: "Operaciones y Logística",
    authorName: "Equipo de Producto OBSIDIAN",
    readingMinutes: 5,
    coverImageUrl: "/demo-catalog/piece-12.png",
    isFeatured: false,
    status: "PUBLISHED",
  },
];

function mapEntryRow(
  row: typeof saasCmsEntries.$inferSelect,
): SaasCmsEntryView {
  return {
    id: row.id,
    entryType: row.entryType,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    bodyMarkdown: row.bodyMarkdown,
    category: row.category,
    authorName: row.authorName,
    readingMinutes: row.readingMinutes,
    companyName: row.companyName,
    countryCode: row.countryCode,
    headlineMetric: row.headlineMetric,
    quoteAuthorRole: row.quoteAuthorRole,
    coverImageUrl: row.coverImageUrl,
    isFeatured: row.isFeatured,
    status: row.status,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Global Commercial SaaS CMS Service (`#132` Superadmin -> `#007` `/customers` & `#009` `/blog`).
 * Enforces strict `PUBLISHED`-only visibility on public surfaces (`CB-04`) and `PLATFORM_SUPERADMIN` audited writes.
 */
export class PlatformCmsService {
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
        "Se requiere rol PLATFORM_SUPERADMIN para gestionar el CMS comercial de la plataforma.",
        403,
      );
    }
  }

  /**
   * Idempotently seeds the initial curated LATAM Case Studies (`#007`) and Blog Articles (`#009`)
   * whenever `saas_cms_entries` is empty.
   */
  public async ensureDefaultCmsSeed(): Promise<void> {
    const existing = await this.db
      .select({ id: saasCmsEntries.id })
      .from(saasCmsEntries)
      .limit(1);
    if (existing.length > 0) return;

    const now = nowUtc();
    for (const item of INITIAL_CMS_SEED) {
      await this.db
        .insert(saasCmsEntries)
        .values({
          entryType: item.entryType,
          slug: item.slug,
          title: item.title,
          excerpt: item.excerpt,
          bodyMarkdown: item.bodyMarkdown,
          category: item.category,
          authorName: item.authorName,
          readingMinutes: item.readingMinutes ?? 5,
          companyName: item.companyName ?? null,
          countryCode: item.countryCode ?? null,
          headlineMetric: item.headlineMetric ?? null,
          quoteAuthorRole: item.quoteAuthorRole ?? null,
          coverImageUrl: item.coverImageUrl ?? null,
          isFeatured: Boolean(item.isFeatured),
          status: item.status,
          publishedAt: item.status === "PUBLISHED" ? now : null,
          updatedAt: now,
        })
        .onConflictDoNothing({ target: saasCmsEntries.slug });
    }
  }

  /**
   * Public query for `#007` `/customers` — returns strictly `PUBLISHED` Case Studies (`CB-04`).
   */
  public async listPublishedCaseStudies(): Promise<readonly SaasCmsEntryView[]> {
    await this.ensureDefaultCmsSeed();
    const rows = await this.db
      .select()
      .from(saasCmsEntries)
      .where(
        and(
          eq(saasCmsEntries.entryType, "CASE_STUDY"),
          eq(saasCmsEntries.status, "PUBLISHED"),
        ),
      )
      .orderBy(desc(saasCmsEntries.isFeatured), desc(saasCmsEntries.publishedAt));
    return rows.map(mapEntryRow);
  }

  /**
   * Public query for `#009` `/blog` — returns strictly `PUBLISHED` Blog Posts (`CB-04`).
   */
  public async listPublishedBlogPosts(): Promise<readonly SaasCmsEntryView[]> {
    await this.ensureDefaultCmsSeed();
    const rows = await this.db
      .select()
      .from(saasCmsEntries)
      .where(
        and(
          eq(saasCmsEntries.entryType, "BLOG_POST"),
          eq(saasCmsEntries.status, "PUBLISHED"),
        ),
      )
      .orderBy(desc(saasCmsEntries.isFeatured), desc(saasCmsEntries.publishedAt));
    return rows.map(mapEntryRow);
  }

  /**
   * Public reader for `/blog/[slug]` — returns `null` if missing OR still in `DRAFT` (`CB-04`).
   */
  public async getPublishedBlogPostBySlug(
    slug: string,
  ): Promise<SaasCmsEntryView | null> {
    await this.ensureDefaultCmsSeed();
    const [row] = await this.db
      .select()
      .from(saasCmsEntries)
      .where(
        and(
          eq(saasCmsEntries.slug, slug.trim().toLowerCase()),
          eq(saasCmsEntries.entryType, "BLOG_POST"),
          eq(saasCmsEntries.status, "PUBLISHED"),
        ),
      )
      .limit(1);
    return row ? mapEntryRow(row) : null;
  }

  /**
   * Superadmin `#132` — lists all `DRAFT` and `PUBLISHED` CMS entries across both collections.
   */
  public async listAllCmsEntries(
    actorUserId: string,
  ): Promise<readonly SaasCmsEntryView[]> {
    await this.assertSuperadmin(actorUserId);
    await this.ensureDefaultCmsSeed();
    const rows = await this.db
      .select()
      .from(saasCmsEntries)
      .orderBy(desc(saasCmsEntries.updatedAt));
    return rows.map(mapEntryRow);
  }

  /**
   * Superadmin `#132` — creates or updates a Blog Post or Case Study with immutable audit trail (`RF-04`).
   */
  public async saveCmsEntry(
    actorUserId: string,
    input: SaveSaasCmsEntryInput,
  ): Promise<SaasCmsEntryView> {
    await this.assertSuperadmin(actorUserId);

    const cleanTitle = input.title.trim();
    const cleanExcerpt = input.excerpt.trim();
    const cleanBody = input.bodyMarkdown.trim();
    if (cleanTitle.length < 4 || cleanExcerpt.length < 10 || cleanBody.length < 15) {
      throw new DomainError(
        "INVALID_CMS_CONTENT",
        "Título, resumen y contenido editorial son obligatorios.",
        400,
      );
    }

    const normalizedSlug = slugifyCatalogText(input.slug?.trim() || cleanTitle);
    if (!normalizedSlug) {
      throw new DomainError("INVALID_CMS_SLUG", "Slug editorial inválido.", 400);
    }

    const now = nowUtc();

    if (input.id) {
      const [existing] = await this.db
        .select()
        .from(saasCmsEntries)
        .where(eq(saasCmsEntries.id, input.id))
        .limit(1);
      if (!existing) {
        throw new ResourceNotFoundError("La entrada CMS");
      }

      const [updated] = await this.db
        .update(saasCmsEntries)
        .set({
          entryType: input.entryType,
          slug: normalizedSlug,
          title: cleanTitle,
          excerpt: cleanExcerpt,
          bodyMarkdown: cleanBody,
          category: input.category.trim() || "General",
          authorName: input.authorName.trim() || "Equipo OBSIDIAN",
          readingMinutes: Math.max(1, Math.min(60, input.readingMinutes ?? 5)),
          companyName: input.companyName?.trim() || null,
          countryCode: input.countryCode?.trim().toUpperCase().slice(0, 2) || null,
          headlineMetric: input.headlineMetric?.trim() || null,
          quoteAuthorRole: input.quoteAuthorRole?.trim() || null,
          coverImageUrl: input.coverImageUrl?.trim() || null,
          isFeatured: Boolean(input.isFeatured),
          status: input.status,
          publishedAt:
            input.status === "PUBLISHED"
              ? existing.publishedAt ?? now
              : null,
          updatedAt: now,
        })
        .where(eq(saasCmsEntries.id, existing.id))
        .returning();

      await this.audit.record({
        actorUserId,
        action: "SUPERADMIN_CMS_ENTRY_UPDATED",
        entityType: "saas_cms_entries",
        entityId: updated!.id,
        metadata: {
          slug: updated!.slug,
          entryType: updated!.entryType,
          status: updated!.status,
        },
      });

      return mapEntryRow(updated!);
    }

    const [dupSlug] = await this.db
      .select({ id: saasCmsEntries.id })
      .from(saasCmsEntries)
      .where(eq(saasCmsEntries.slug, normalizedSlug))
      .limit(1);
    if (dupSlug) {
      throw new DomainError(
        "CMS_SLUG_ALREADY_EXISTS",
        `Ya existe una publicación con el slug "${normalizedSlug}".`,
        409,
      );
    }

    const [created] = await this.db
      .insert(saasCmsEntries)
      .values({
        entryType: input.entryType,
        slug: normalizedSlug,
        title: cleanTitle,
        excerpt: cleanExcerpt,
        bodyMarkdown: cleanBody,
        category: input.category.trim() || "General",
        authorName: input.authorName.trim() || "Equipo OBSIDIAN",
        readingMinutes: Math.max(1, Math.min(60, input.readingMinutes ?? 5)),
        companyName: input.companyName?.trim() || null,
        countryCode: input.countryCode?.trim().toUpperCase().slice(0, 2) || null,
        headlineMetric: input.headlineMetric?.trim() || null,
        quoteAuthorRole: input.quoteAuthorRole?.trim() || null,
        coverImageUrl: input.coverImageUrl?.trim() || null,
        isFeatured: Boolean(input.isFeatured),
        status: input.status,
        publishedAt: input.status === "PUBLISHED" ? now : null,
        updatedAt: now,
      })
      .returning();

    await this.audit.record({
      actorUserId,
      action: "SUPERADMIN_CMS_ENTRY_CREATED",
      entityType: "saas_cms_entries",
      entityId: created!.id,
      metadata: {
        slug: created!.slug,
        entryType: created!.entryType,
        status: created!.status,
      },
    });

    return mapEntryRow(created!);
  }

  /**
   * Superadmin `#132` — toggles `DRAFT` <-> `PUBLISHED` status with audit log.
   */
  public async setCmsEntryStatus(params: {
    actorUserId: string;
    entryId: string;
    status: SaasCmsEntryStatus;
  }): Promise<SaasCmsEntryView> {
    await this.assertSuperadmin(params.actorUserId);

    const [existing] = await this.db
      .select()
      .from(saasCmsEntries)
      .where(eq(saasCmsEntries.id, params.entryId))
      .limit(1);
    if (!existing) {
      throw new ResourceNotFoundError("La entrada CMS");
    }

    const now = nowUtc();
    const [updated] = await this.db
      .update(saasCmsEntries)
      .set({
        status: params.status,
        publishedAt:
          params.status === "PUBLISHED" ? existing.publishedAt ?? now : null,
        updatedAt: now,
      })
      .where(eq(saasCmsEntries.id, existing.id))
      .returning();

    await this.audit.record({
      actorUserId: params.actorUserId,
      action: "SUPERADMIN_CMS_ENTRY_STATUS_CHANGED",
      entityType: "saas_cms_entries",
      entityId: updated!.id,
      metadata: {
        slug: updated!.slug,
        previousStatus: existing.status,
        newStatus: params.status,
      },
    });

    return mapEntryRow(updated!);
  }
}
