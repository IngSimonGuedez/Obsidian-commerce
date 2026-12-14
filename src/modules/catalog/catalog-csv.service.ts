import { and, asc, desc, eq, ne } from "drizzle-orm";
import { resolvePlanEntitlements } from "@/modules/billing/plan-entitlements";
import { slugifyCatalogText } from "@/modules/catalog/variant-matrix";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  catalogCategories,
  catalogImportJobs,
  catalogProductImages,
  catalogProductVariants,
  catalogProducts,
  inventoryMovements,
  type CatalogCsvDuplicateStrategy,
  type ProductKind,
  type ProductStatus,
  type SaasPlanTier,
  type StoreMemberRole,
} from "@/shared/db/schema";
import {
  DomainError,
  DuplicateSkuError,
  PlanProductLimitReachedError,
} from "@/shared/domain/errors";
import { Money, type CurrencyCode } from "@/shared/domain/money";

export const CATALOG_CSV_HEADERS = [
  "sku",
  "title",
  "slug",
  "category_slug",
  "product_kind",
  "status",
  "price_minor",
  "compare_at_price_minor",
  "stock_on_hand",
  "brand_name",
  "description",
] as const;

export interface ParsedCatalogCsvRow {
  readonly rowNumber: number;
  readonly sku: string;
  readonly title: string;
  readonly slug: string;
  readonly categorySlug: string | null;
  readonly productKind: ProductKind;
  readonly status: ProductStatus;
  readonly priceMinor: number;
  readonly compareAtPriceMinor: number | null;
  readonly stockOnHand: number;
  readonly brandName: string | null;
  readonly description: string;
}

export interface CatalogCsvRowValidationError {
  readonly rowNumber: number;
  readonly sku: string;
  readonly message: string;
}

export interface CatalogCsvParseResult {
  readonly rows: readonly ParsedCatalogCsvRow[];
  readonly errors: readonly CatalogCsvRowValidationError[];
}

export interface CatalogImportJobSummary {
  readonly id: string;
  readonly filename: string;
  readonly duplicateStrategy: CatalogCsvDuplicateStrategy;
  readonly totalRows: number;
  readonly importedCount: number;
  readonly skippedCount: number;
  readonly createdAt: string;
}

export interface CatalogImportExportWorkspace {
  readonly store: {
    readonly id: string;
    readonly slug: string;
    readonly name: string;
    readonly currencyCode: CurrencyCode;
    readonly planTier: SaasPlanTier;
  };
  readonly role: StoreMemberRole;
  readonly quota: {
    readonly activeOrDraftProductsCount: number;
    readonly maxProducts: number | null;
    readonly remainingSlots: number | null;
  };
  readonly totalExportableVariantsCount: number;
  readonly sampleTemplateCsv: string;
  readonly recentJobs: readonly CatalogImportJobSummary[];
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Pure RFC-4180 CSV line splitter handling quoted fields, escaped `""`, and CRLF/LF newlines.
 */
export function splitCsvRecords(rawCsv: string): string[][] {
  const clean = rawCsv.replace(/^\uFEFF/, "");
  const records: string[][] = [];
  let currentRecord: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i]!;
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRecord.push(currentCell);
      currentCell = "";
    } else if (ch === "\r" && next === "\n") {
      currentRecord.push(currentCell);
      records.push(currentRecord);
      currentRecord = [];
      currentCell = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      currentRecord.push(currentCell);
      records.push(currentRecord);
      currentRecord = [];
      currentCell = "";
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRecord.length > 0) {
    currentRecord.push(currentCell);
    records.push(currentRecord);
  }

  return records.filter((rec) => rec.some((cell) => cell.trim().length > 0));
}

/**
 * Builds a ready-to-download reference CSV template tailored to the store's currency (`#038`).
 */
export function buildSampleCatalogCsvTemplate(currencyCode: CurrencyCode): string {
  const samplePrice = currencyCode === "CLP" ? 45000 : 8500;
  const sampleCompare = currencyCode === "CLP" ? 54000 : 10500;

  const lines = [
    CATALOG_CSV_HEADERS.join(","),
    [
      "OBS-CER-101",
      "Jarrón Gres Volcánico",
      "jarron-gres-volcanico",
      "objetos-hogar",
      "PHYSICAL",
      "ACTIVE",
      samplePrice,
      sampleCompare,
      14,
      "Taller Andino",
      "Pieza torneada a mano en gres de alta temperatura con esmalte mineral mate.",
    ]
      .map(escapeCsvCell)
      .join(","),
    [
      "OBS-LMP-204",
      "Lámpara Sobremesa Bronce",
      "lampara-sobremesa-bronce",
      "iluminacion",
      "PHYSICAL",
      "DRAFT",
      samplePrice * 2,
      "",
      6,
      "Atelier Sur",
      "Luminaria arquitectónica con difusor cálido y estructura de latón cepillado.",
    ]
      .map(escapeCsvCell)
      .join(","),
  ];

  return `${lines.join("\n")}\n`;
}

/**
 * Pure validator & parser for `#038` CSV product rows.
 */
export function parseCatalogCsvRows(rawCsv: string): CatalogCsvParseResult {
  const records = splitCsvRecords(rawCsv);
  if (records.length < 2) {
    return {
      rows: [],
      errors: [
        {
          rowNumber: 1,
          sku: "—",
          message:
            "El archivo CSV debe incluir la fila de encabezados y al menos 1 producto.",
        },
      ],
    };
  }

  const headerRow = records[0]!.map((h) => h.trim().toLowerCase());
  const idx = (col: string) => headerRow.indexOf(col);

  const skuIdx = idx("sku");
  const titleIdx = idx("title");
  const priceIdx = idx("price_minor");

  if (skuIdx === -1 || titleIdx === -1 || priceIdx === -1) {
    return {
      rows: [],
      errors: [
        {
          rowNumber: 1,
          sku: "—",
          message:
            "Faltan columnas obligatorias en el encabezado: sku, title, price_minor.",
        },
      ],
    };
  }

  const slugIdx = idx("slug");
  const categoryIdx = idx("category_slug");
  const kindIdx = idx("product_kind");
  const statusIdx = idx("status");
  const compareIdx = idx("compare_at_price_minor");
  const stockIdx = idx("stock_on_hand");
  const brandIdx = idx("brand_name");
  const descIdx = idx("description");

  const rows: ParsedCatalogCsvRow[] = [];
  const errors: CatalogCsvRowValidationError[] = [];

  for (let r = 1; r < records.length; r += 1) {
    const rec = records[r]!;
    const rowNumber = r + 1;
    const rawSku = (rec[skuIdx] ?? "").trim().toUpperCase();
    const rawTitle = (rec[titleIdx] ?? "").trim();
    const rawPrice = (rec[priceIdx] ?? "").trim();

    if (!rawSku || rawSku.length > 80) {
      errors.push({
        rowNumber,
        sku: rawSku || "—",
        message: "El código SKU es obligatorio y debe tener hasta 80 caracteres.",
      });
      continue;
    }

    if (rawTitle.length < 2 || rawTitle.length > 180) {
      errors.push({
        rowNumber,
        sku: rawSku,
        message: "El título del producto debe tener entre 2 y 180 caracteres.",
      });
      continue;
    }

    const parsedPrice = Number(rawPrice);
    if (!Number.isInteger(parsedPrice) || parsedPrice < 0) {
      errors.push({
        rowNumber,
        sku: rawSku,
        message:
          "price_minor debe ser un entero mayor o igual a 0 en unidad mínima monetaria.",
      });
      continue;
    }

    const rawCompare = compareIdx >= 0 ? (rec[compareIdx] ?? "").trim() : "";
    let compareAtPriceMinor: number | null = null;
    if (rawCompare !== "") {
      const parsedCompare = Number(rawCompare);
      if (!Number.isInteger(parsedCompare) || parsedCompare <= parsedPrice) {
        errors.push({
          rowNumber,
          sku: rawSku,
          message:
            "compare_at_price_minor debe ser un entero estrictamente mayor a price_minor.",
        });
        continue;
      }
      compareAtPriceMinor = parsedCompare;
    }

    const rawStock = stockIdx >= 0 ? (rec[stockIdx] ?? "").trim() : "0";
    const parsedStock = rawStock === "" ? 0 : Number(rawStock);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      errors.push({
        rowNumber,
        sku: rawSku,
        message: "stock_on_hand debe ser un número entero mayor o igual a 0.",
      });
      continue;
    }

    const rawKind = (kindIdx >= 0 ? rec[kindIdx] ?? "" : "")
      .trim()
      .toUpperCase();
    const productKind: ProductKind =
      rawKind === "DIGITAL" ? "DIGITAL" : "PHYSICAL";

    const rawStatus = (statusIdx >= 0 ? rec[statusIdx] ?? "" : "")
      .trim()
      .toUpperCase();
    const status: ProductStatus =
      rawStatus === "ACTIVE" && productKind === "PHYSICAL"
        ? "ACTIVE"
        : rawStatus === "ARCHIVED"
          ? "ARCHIVED"
          : "DRAFT";

    const rawSlug = slugIdx >= 0 ? (rec[slugIdx] ?? "").trim() : "";
    const slug = slugifyCatalogText(rawSlug || rawTitle) || `pieza-${rowNumber}`;

    const rawCat = categoryIdx >= 0 ? (rec[categoryIdx] ?? "").trim() : "";
    const categorySlug = rawCat ? slugifyCatalogText(rawCat) : null;

    const rawBrand = brandIdx >= 0 ? (rec[brandIdx] ?? "").trim() : "";
    const description = descIdx >= 0 ? (rec[descIdx] ?? "").trim() : "";

    rows.push({
      rowNumber,
      sku: rawSku,
      title: rawTitle,
      slug,
      categorySlug,
      productKind,
      status,
      priceMinor: parsedPrice,
      compareAtPriceMinor,
      stockOnHand: productKind === "DIGITAL" ? 0 : parsedStock,
      brandName: rawBrand || null,
      description,
    });
  }

  return { rows, errors };
}

/**
 * Pure serializer turning store catalog records into an RFC-4180 CSV string (`#038`).
 */
export function serializeCatalogToCsv(
  items: ReadonlyArray<{
    readonly sku: string;
    readonly title: string;
    readonly slug: string;
    readonly categorySlug: string | null;
    readonly productKind: ProductKind;
    readonly status: ProductStatus;
    readonly priceMinor: number;
    readonly compareAtPriceMinor: number | null;
    readonly stockOnHand: number;
    readonly brandName: string | null;
    readonly description: string;
  }>,
): string {
  const lines = [
    CATALOG_CSV_HEADERS.join(","),
    ...items.map((item) =>
      [
        item.sku,
        item.title,
        item.slug,
        item.categorySlug ?? "",
        item.productKind,
        item.status,
        item.priceMinor,
        item.compareAtPriceMinor ?? "",
        item.stockOnHand,
        item.brandName ?? "",
        item.description,
      ]
        .map(escapeCsvCell)
        .join(","),
    ),
  ];
  return `${lines.join("\n")}\n`;
}

/**
 * Bulk CSV Catalog Import & Export Service (`#038` · Epic 011 `RF-02`, `CB-01`, `CB-02`).
 */
export class CatalogCsvService {
  private readonly db: DatabaseClient;
  private readonly audit: AuditService;

  constructor(db: DatabaseClient) {
    this.db = db;
    this.audit = new AuditService(db);
  }

  /**
   * Loads quota telemetry, exportable count, template, and import job history strictly for `storeSlug`.
   */
  public async getImportExportWorkspace(params: {
    actorUserId: string;
    storeSlug: string;
  }): Promise<CatalogImportExportWorkspace> {
    const { store, role } = await requireAuthorizedStoreMembership(
      this.db,
      {
        actorUserId: params.actorUserId,
        storeSlug: params.storeSlug,
      },
    );

    const [products, variants, jobs] = await Promise.all([
      this.db
        .select({ id: catalogProducts.id, status: catalogProducts.status })
        .from(catalogProducts)
        .where(eq(catalogProducts.storeId, store.id)),
      this.db
        .select({ id: catalogProductVariants.id })
        .from(catalogProductVariants)
        .where(eq(catalogProductVariants.storeId, store.id)),
      this.db
        .select()
        .from(catalogImportJobs)
        .where(eq(catalogImportJobs.storeId, store.id))
        .orderBy(desc(catalogImportJobs.createdAt))
        .limit(12),
    ]);

    const activeOrDraftCount = products.filter(
      (p) => p.status !== "ARCHIVED",
    ).length;
    const limits = resolvePlanEntitlements(store.planTier);
    const remainingSlots =
      limits.maxProducts === null
        ? null
        : Math.max(0, limits.maxProducts - activeOrDraftCount);
    const currencyCode = store.defaultCurrencyCode as CurrencyCode;

    return {
      store: {
        id: store.id,
        slug: store.slug,
        name: store.name,
        currencyCode,
        planTier: store.planTier,
      },
      role,
      quota: {
        activeOrDraftProductsCount: activeOrDraftCount,
        maxProducts: limits.maxProducts,
        remainingSlots,
      },
      totalExportableVariantsCount: variants.length,
      sampleTemplateCsv: buildSampleCatalogCsvTemplate(currencyCode),
      recentJobs: jobs.map((job) => ({
        id: job.id,
        filename: job.filename,
        duplicateStrategy: job.duplicateStrategy,
        totalRows: job.totalRows,
        importedCount: job.importedCount,
        skippedCount: job.skippedCount,
        createdAt: job.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Exports 100% of products/variants belonging exclusively to `storeSlug` (`RNF-01`).
   */
  public async exportStoreCatalogCsv(params: {
    actorUserId: string;
    storeSlug: string;
  }): Promise<{ filename: string; csvContent: string; rowsCount: number }> {
    const { store } = await requireAuthorizedStoreMembership(this.db, {
      actorUserId: params.actorUserId,
      storeSlug: params.storeSlug,
    });

    const [products, variants, categories] = await Promise.all([
      this.db
        .select()
        .from(catalogProducts)
        .where(eq(catalogProducts.storeId, store.id))
        .orderBy(asc(catalogProducts.createdAt)),
      this.db
        .select()
        .from(catalogProductVariants)
        .where(eq(catalogProductVariants.storeId, store.id))
        .orderBy(asc(catalogProductVariants.createdAt)),
      this.db
        .select()
        .from(catalogCategories)
        .where(eq(catalogCategories.storeId, store.id)),
    ]);

    const categorySlugById = new Map(categories.map((c) => [c.id, c.slug]));
    const productById = new Map(products.map((p) => [p.id, p]));

    const rows = variants
      .map((v) => {
        const p = productById.get(v.productId);
        if (!p) return null;
        return {
          sku: v.sku,
          title:
            v.title && v.title !== "Estándar" && v.title !== "Edición Estándar"
              ? `${p.title} — ${v.title}`
              : p.title,
          slug: p.slug,
          categorySlug: p.categoryId
            ? categorySlugById.get(p.categoryId) ?? null
            : null,
          productKind: p.productKind,
          status: p.status,
          priceMinor: v.priceMinor,
          compareAtPriceMinor: v.compareAtPriceMinor,
          stockOnHand: v.stockOnHand,
          brandName: p.brandName,
          description: p.description,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const dateStamp = new Date().toISOString().slice(0, 10);
    return {
      filename: `catalogo-${store.slug}-${dateStamp}.csv`,
      csvContent: serializeCatalogToCsv(rows),
      rowsCount: rows.length,
    };
  }

  /**
   * Executes an atomic ACID CSV catalog import (`RF-02`, `CB-01`, `CB-02`):
   * - Enforces `OWNER` / `ADMIN` role
   * - Validates every row + checks intra-CSV and existing store SKU collisions
   * - Enforces `PlanEntitlements` `maxProducts` cap across the entire batch (`CB-01`)
   * - Auto-creates missing category slugs for the store
   * - Records `INITIAL_SEED` Kardex movements for physical stock > 0
   * - Audits the batch in `catalog_import_jobs` and `audit_logs`
   */
  public async importStoreCatalogCsv(params: {
    actorUserId: string;
    storeSlug: string;
    filename?: string;
    csvContent: string;
    duplicateStrategy?: CatalogCsvDuplicateStrategy;
  }): Promise<{
    job: CatalogImportJobSummary;
    importedProducts: ReadonlyArray<{
      readonly id: string;
      readonly sku: string;
      readonly title: string;
      readonly formattedPrice: string;
    }>;
  }> {
    const { store, role } = await requireAuthorizedStoreMembership(
      this.db,
      {
        actorUserId: params.actorUserId,
        storeSlug: params.storeSlug,
      },
    );
    assertStoreAdminRole(role);

    const strategy: CatalogCsvDuplicateStrategy =
      params.duplicateStrategy ?? "REJECT_DUPLICATES";
    const parsed = parseCatalogCsvRows(params.csvContent);

    if (parsed.errors.length > 0) {
      const first = parsed.errors[0]!;
      throw new DomainError(
        "INVALID_CSV_PAYLOAD",
        `Error en fila ${first.rowNumber} (SKU ${first.sku}): ${first.message}`,
        400,
      );
    }

    if (parsed.rows.length > 500) {
      throw new DomainError(
        "CSV_BATCH_TOO_LARGE",
        "Cada lote CSV admite hasta 500 filas por importación transaccional.",
        400,
      );
    }

    // Check duplicate SKUs inside the uploaded CSV itself
    const seenInCsv = new Set<string>();
    for (const row of parsed.rows) {
      if (seenInCsv.has(row.sku)) {
        if (strategy === "REJECT_DUPLICATES") {
          throw new DuplicateSkuError(row.sku);
        }
      }
      seenInCsv.add(row.sku);
    }

    const currencyCode = store.defaultCurrencyCode as CurrencyCode;

    return this.db.transaction(async (tx) => {
      const [existingNonArchived, existingVariants, existingProducts, existingCategories] =
        await Promise.all([
          tx
            .select({ id: catalogProducts.id })
            .from(catalogProducts)
            .where(
              and(
                eq(catalogProducts.storeId, store.id),
                ne(catalogProducts.status, "ARCHIVED"),
              ),
            ),
          tx
            .select({ sku: catalogProductVariants.sku })
            .from(catalogProductVariants)
            .where(eq(catalogProductVariants.storeId, store.id)),
          tx
            .select({ slug: catalogProducts.slug })
            .from(catalogProducts)
            .where(eq(catalogProducts.storeId, store.id)),
          tx
            .select()
            .from(catalogCategories)
            .where(eq(catalogCategories.storeId, store.id)),
        ]);

      const existingSkuSet = new Set(
        existingVariants.map((v) => v.sku.toUpperCase()),
      );
      const usedSlugSet = new Set(existingProducts.map((p) => p.slug));
      const categoryIdBySlug = new Map(
        existingCategories.map((c) => [c.slug, c.id]),
      );

      const rowsToInsert: ParsedCatalogCsvRow[] = [];
      let skippedCount = 0;

      for (const row of parsed.rows) {
        if (existingSkuSet.has(row.sku)) {
          if (strategy === "REJECT_DUPLICATES") {
            throw new DuplicateSkuError(row.sku);
          }
          skippedCount += 1;
          continue;
        }
        existingSkuSet.add(row.sku);
        rowsToInsert.push(row);
      }

      // `CB-01`: Strict plan product quota verification across non-archived additions
      const limits = resolvePlanEntitlements(store.planTier);
      const nonArchivedAdditions = rowsToInsert.filter(
        (r) => r.status !== "ARCHIVED",
      ).length;

      if (
        limits.maxProducts !== null &&
        existingNonArchived.length + nonArchivedAdditions > limits.maxProducts
      ) {
        throw new PlanProductLimitReachedError(
          store.planTier,
          limits.maxProducts,
        );
      }

      const importedProducts: Array<{
        id: string;
        sku: string;
        title: string;
        formattedPrice: string;
      }> = [];

      for (let i = 0; i < rowsToInsert.length; i += 1) {
        const row = rowsToInsert[i]!;

        // Resolve or auto-create category slug isolated to `store.id`
        let categoryId: string | null = null;
        if (row.categorySlug) {
          const foundCatId = categoryIdBySlug.get(row.categorySlug);
          if (foundCatId) {
            categoryId = foundCatId;
          } else {
            const humanCatName = row.categorySlug
              .split("-")
              .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : ""))
              .join(" ");
            const [createdCat] = await tx
              .insert(catalogCategories)
              .values({
                storeId: store.id,
                name: humanCatName || row.categorySlug,
                slug: row.categorySlug,
                sortOrder: categoryIdBySlug.size,
              })
              .returning();
            if (createdCat) {
              categoryIdBySlug.set(row.categorySlug, createdCat.id);
              categoryId = createdCat.id;
            }
          }
        }

        // Guarantee unique slug per store
        let finalSlug = row.slug;
        let suffix = 2;
        while (usedSlugSet.has(finalSlug)) {
          finalSlug = `${row.slug}-${suffix}`;
          suffix += 1;
        }
        usedSlugSet.add(finalSlug);

        const [createdProd] = await tx
          .insert(catalogProducts)
          .values({
            storeId: store.id,
            categoryId,
            title: row.title,
            slug: finalSlug,
            description: row.description,
            brandName: row.brandName,
            productKind: row.productKind,
            status: row.status,
            trackInventory: row.productKind === "PHYSICAL",
            allowBackorder: false,
            optionDefinitions: [],
          })
          .returning();

        const demoImageIndex = ((i % 20) + 1).toString().padStart(2, "0");
        await tx.insert(catalogProductImages).values({
          productId: createdProd!.id,
          storeId: store.id,
          url: `/demo-catalog/piece-${demoImageIndex}.png`,
          altText: row.title,
          sortOrder: 0,
        });

        const [createdVariant] = await tx
          .insert(catalogProductVariants)
          .values({
            productId: createdProd!.id,
            storeId: store.id,
            title: "Edición Estándar",
            sku: row.sku,
            optionValues: {},
            priceMinor: row.priceMinor,
            compareAtPriceMinor: row.compareAtPriceMinor,
            stockOnHand: row.stockOnHand,
            lowStockThreshold: 3,
            isDefault: true,
          })
          .returning();

        if (row.productKind === "PHYSICAL" && row.stockOnHand > 0) {
          await tx.insert(inventoryMovements).values({
            storeId: store.id,
            productId: createdProd!.id,
            variantId: createdVariant!.id,
            actorUserId: params.actorUserId,
            reason: "INITIAL_SEED",
            deltaQuantity: row.stockOnHand,
            previousStock: 0,
            newStock: row.stockOnHand,
            note: `Carga masiva CSV (${params.filename ?? "lote.csv"})`,
          });
        }

        importedProducts.push({
          id: createdProd!.id,
          sku: row.sku,
          title: row.title,
          formattedPrice: Money.fromMinor(row.priceMinor, currencyCode).format(),
        });
      }

      const safeFilename = (params.filename ?? "catalogo-importado.csv")
        .trim()
        .slice(0, 180);

      const [jobRow] = await tx
        .insert(catalogImportJobs)
        .values({
          storeId: store.id,
          actorUserId: params.actorUserId,
          filename: safeFilename || "catalogo-importado.csv",
          duplicateStrategy: strategy,
          totalRows: parsed.rows.length,
          importedCount: importedProducts.length,
          skippedCount,
        })
        .returning();

      const txAudit = new AuditService(tx as unknown as DatabaseClient);
      await txAudit.record({
        storeId: store.id,
        actorUserId: params.actorUserId,
        action: "CATALOG_CSV_IMPORTED",
        entityType: "catalog_import_jobs",
        entityId: jobRow!.id,
        metadata: {
          filename: safeFilename,
          duplicateStrategy: strategy,
          totalRows: parsed.rows.length,
          importedCount: importedProducts.length,
          skippedCount,
        },
      });

      return {
        job: {
          id: jobRow!.id,
          filename: jobRow!.filename,
          duplicateStrategy: jobRow!.duplicateStrategy,
          totalRows: jobRow!.totalRows,
          importedCount: jobRow!.importedCount,
          skippedCount: jobRow!.skippedCount,
          createdAt: jobRow!.createdAt.toISOString(),
        },
        importedProducts,
      };
    });
  }
}
