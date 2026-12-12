import { and, eq } from "drizzle-orm";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { CategoryService } from "@/modules/catalog/category.service";
import { buildVariantMatrixFromOptions } from "@/modules/catalog/variant-matrix";
import { AuditService } from "@/modules/platform-ops/audit.service";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import type { DatabaseClient } from "@/shared/db/client";
import {
  catalogCategories,
  catalogProducts,
  type CatalogProductOptionAxis,
  type ProductKind,
  type ProductStatus,
} from "@/shared/db/schema";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";

interface DemoCategorySpec {
  key: string;
  name: string;
  slug: string;
  parentKey?: string;
  description: string;
  sortOrder: number;
}

interface DemoProductSpec {
  index: number;
  title: string;
  subtitle: string;
  brandName: string;
  categoryKey: string;
  kind: ProductKind;
  status: ProductStatus;
  usdPrice: number;
  usdCompareAt?: number;
  baseStock: number;
  lowStockThreshold?: number;
  trackInventory?: boolean;
  allowBackorder?: boolean;
  hasHistoricalOrders?: boolean;
  description: string;
  axes: CatalogProductOptionAxis[];
  digitalExternalUrl?: string;
  digitalDownloadLimit?: number;
  customStocks?: number[];
}

const DEMO_CATEGORIES: readonly DemoCategorySpec[] = [
  {
    key: "lighting",
    name: "Iluminación Arquitectónica",
    slug: "iluminacion-arquitectonica",
    description: "Luminarias de aluminio anodizado, vidrio soplado y bronce.",
    sortOrder: 1,
  },
  {
    key: "table-lamps",
    name: "Lámparas de Mesa y Pie",
    slug: "lamparas-mesa-pie",
    parentKey: "lighting",
    description: "Ediciones cálidas de escritorio y lectura nocturna.",
    sortOrder: 2,
  },
  {
    key: "furniture",
    name: "Mobiliario Monolítico",
    slug: "mobiliario-monolitico",
    description: "Piezas estructurales en piedra basalto, acero y roble.",
    sortOrder: 3,
  },
  {
    key: "acoustics",
    name: "Acústica y Objetos",
    slug: "acustica-objetos",
    description: "Instrumentos de sonido, cristalería técnica y objetos de mesa.",
    sortOrder: 4,
  },
  {
    key: "textiles",
    name: "Textiles y Atelier",
    slug: "textiles-atelier",
    description: "Prendas pesadas de algodón y alfombras tejidas en telar.",
    sortOrder: 5,
  },
  {
    key: "digital",
    name: "Archivo Digital y Guías",
    slug: "archivo-digital-guias",
    description: "Manuales editoriales, perfiles LUT y planos técnicos CAD.",
    sortOrder: 6,
  },
];

const DEMO_PRODUCTS: readonly DemoProductSpec[] = [
  {
    index: 1,
    title: "Lámpara Akari Obsidian 04",
    subtitle: "Edición numerada en aluminio anodizado",
    brandName: "Atelier Sur",
    categoryKey: "table-lamps",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 280,
    usdCompareAt: 340,
    baseStock: 12,
    hasHistoricalOrders: true,
    description:
      "Geometría cilíndrica de aluminio cepillado con difusor mineral antirreflejo y atenuación continua táctil.",
    axes: [
      { name: "Acabado", values: ["Carbón", "Aluminio"] },
      { name: "Luz", values: ["2700K", "3000K"] },
    ],
    customStocks: [14, 8, 4, 0],
  },
  {
    index: 2,
    title: "Mesa Auxiliar Basalto 01",
    subtitle: "Piedra volcánica sellada a mano",
    brandName: "Casa Cordillera",
    categoryKey: "furniture",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 540,
    baseStock: 6,
    description:
      "Plinto macizo tallado en bloque único de basalto andino con base protectora de latón.",
    axes: [
      { name: "Piedra", values: ["Basalto Mate", "Travertino"] },
      { name: "Altura", values: ["42cm", "52cm"] },
    ],
    customStocks: [6, 3, 5, 2],
  },
  {
    index: 3,
    title: "Altavoz Monolito K-09",
    subtitle: "Acústica coaxial de campo cercano",
    brandName: "Klang Studio",
    categoryKey: "acoustics",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 690,
    usdCompareAt: 780,
    baseStock: 9,
    description:
      "Caja fresada en CNC con amplificación Clase D de 180W, entrada óptica balanceada y Bluetooth sin compresión.",
    axes: [{ name: "Edición", values: ["Negro Mineral", "Plata Mate"] }],
    customStocks: [9, 4],
  },
  {
    index: 4,
    title: "Chaqueta Técnica Atelier Sur",
    subtitle: "Sarga japonesa impermeable 3 capas",
    brandName: "Atelier Sur",
    categoryKey: "textiles",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 245,
    baseStock: 10,
    description:
      "Corte arquitectónico limpio con costuras termoselladas, cremallera oculta YKK y cuello alto estructurado.",
    axes: [
      { name: "Color", values: ["Carbón", "Arena"] },
      { name: "Talla", values: ["S", "M", "L"] },
    ],
    customStocks: [7, 11, 2, 5, 9, 4],
  },
  {
    index: 5,
    title: "Garrafa Térmica Borosilicato",
    subtitle: "Doble pared soplada a boca",
    brandName: "Vitro Lab",
    categoryKey: "acoustics",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 68,
    usdCompareAt: 85,
    baseStock: 28,
    description:
      "Capacidad de 950 ml apta para infusiones frías o filtrados de especialidad sin condensación exterior.",
    axes: [],
  },
  {
    index: 6,
    title: "Bandeja Bronce Bruñido",
    subtitle: "Pátina mineral envejecida",
    brandName: "Fundición Norte",
    categoryKey: "acoustics",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 115,
    baseStock: 16,
    description:
      "Superficie torneada para organizar objetos de escritorio, llaves o cristalería de bar.",
    axes: [{ name: "Formato", values: ["Circular 24cm", "Ovalada 34cm"] }],
    customStocks: [16, 7],
  },
  {
    index: 7,
    title: "Lámpara Colgante Meridiano",
    subtitle: "Perfil lineal suspendido en latón",
    brandName: "Atelier Sur",
    categoryKey: "lighting",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 410,
    baseStock: 5,
    description:
      "Barra LED CRI 97 de 140 cm para mesas de comedor o estaciones de trabajo creativas.",
    axes: [{ name: "Longitud", values: ["120cm", "160cm"] }],
    customStocks: [5, 0],
  },
  {
    index: 8,
    title: "Silla Cantilever Mineral",
    subtitle: "Tubular acero pavonado y cuero vegetal",
    brandName: "Casa Cordillera",
    categoryKey: "furniture",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 485,
    usdCompareAt: 560,
    baseStock: 7,
    description:
      "Asiento suspendido ergonómico en baqueta curtida al tanino con flexibilidad estructural calibrada.",
    axes: [{ name: "Cuero", values: ["Tabaco", "Ónix"] }],
    customStocks: [7, 4],
  },
  {
    index: 9,
    title: "Reloj de Escritorio Crono 02",
    subtitle: "Movimiento silencioso de cuarzo suizo",
    brandName: "Klang Studio",
    categoryKey: "acoustics",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 175,
    baseStock: 3,
    lowStockThreshold: 5,
    description:
      "Esfera mate de lectura instantánea con manecillas fresadas y bloque posterior macizo.",
    axes: [],
  },
  {
    index: 10,
    title: "Panel Acústico Fieltro Merino",
    subtitle: "Módulo absorbente NRC 0.85 (Set x4)",
    brandName: "Klang Studio",
    categoryKey: "acoustics",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 190,
    baseStock: 18,
    description:
      "Lana merino prensada de 12 mm con montaje magnético limpio para estudios y salas de reunión.",
    axes: [{ name: "Tono", values: ["Grafito", "Travertino"] }],
    customStocks: [18, 12],
  },
  {
    index: 11,
    title: "Sudadera Pesada 480g",
    subtitle: "Algodón orgánico peinado sin logos",
    brandName: "Atelier Sur",
    categoryKey: "textiles",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 118,
    usdCompareAt: 145,
    baseStock: 22,
    description:
      "Tejido french terry de gramaje pesado con caída estructurada y puños acanalados de alta recuperación.",
    axes: [{ name: "Talla", values: ["M", "L", "XL"] }],
    customStocks: [22, 15, 3],
  },
  {
    index: 12,
    title: "Candelabro Acero Pavonado",
    subtitle: "Soldadura invisible a inglete",
    brandName: "Fundición Norte",
    categoryKey: "lighting",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 92,
    baseStock: 19,
    description:
      "Pieza escultórica para dos velas cónicas tratada con aceite mineral protector.",
    axes: [],
  },
  {
    index: 13,
    title: "Mesa Baja Travertino 140",
    subtitle: "Próximo lanzamiento de galería",
    brandName: "Casa Cordillera",
    categoryKey: "furniture",
    kind: "PHYSICAL",
    status: "DRAFT",
    usdPrice: 890,
    baseStock: 2,
    description:
      "Mesa central con poro abierto natural y patas en T de espesor arquitectónico (borrador en preparación).",
    axes: [],
  },
  {
    index: 14,
    title: "Vaciabolsillos Ónix Pulido",
    subtitle: "Bloque sólido con veteado único",
    brandName: "Fundición Norte",
    categoryKey: "acoustics",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 74,
    baseStock: 21,
    description:
      "Cada unidad presenta vetas irrepetibles de piedra natural tallada en torno de baja velocidad.",
    axes: [],
  },
  {
    index: 15,
    title: "Auriculares Referencia Studio R1",
    subtitle: "Transductores magnéticos planares",
    brandName: "Klang Studio",
    categoryKey: "acoustics",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 360,
    usdCompareAt: 420,
    baseStock: 4,
    lowStockThreshold: 5,
    description:
      "Respuesta neutra de monitoreo 10Hz–40kHz con diadema de acero resorte y almohadillas perforadas.",
    axes: [],
  },
  {
    index: 16,
    title: "Alfombra Tejida Lana Andina",
    subtitle: "Telar artesanal de trama densa",
    brandName: "Casa Cordillera",
    categoryKey: "textiles",
    kind: "PHYSICAL",
    status: "ACTIVE",
    usdPrice: 620,
    baseStock: 6,
    description:
      "Lana virgen sin blanqueadores químicos hilada en gradiente mineral cálido.",
    axes: [{ name: "Dimensión", values: ["200x300cm", "240x340cm"] }],
    customStocks: [6, 2],
  },
  {
    index: 17,
    title: "Manual Editorial OBSIDIAN v2 (PDF)",
    subtitle: "Sistema completo de retículas y jerarquía",
    brandName: "OBSIDIAN Press",
    categoryKey: "digital",
    kind: "DIGITAL",
    status: "ACTIVE",
    usdPrice: 49,
    usdCompareAt: 69,
    baseStock: 0,
    trackInventory: false,
    allowBackorder: true,
    description:
      "Documento de 140 páginas con especificaciones tipográficas, proporciones de espacio negativo y paletas calibradas WCAG AA.",
    axes: [],
    digitalExternalUrl:
      "https://cdn.obsidian-commerce.dev/guides/manual-editorial-obsidian-v2.pdf",
    digitalDownloadLimit: 5,
  },
  {
    index: 18,
    title: "LUTs Cinematográficos Monolith 12",
    subtitle: "Perfiles .CUBE para fotografía de producto",
    brandName: "OBSIDIAN Press",
    categoryKey: "digital",
    kind: "DIGITAL",
    status: "ACTIVE",
    usdPrice: 38,
    baseStock: 0,
    trackInventory: false,
    allowBackorder: true,
    description:
      "12 curvas de gradación mineral mate compatibles con Lightroom, Capture One y DaVinci Resolve.",
    axes: [{ name: "Licencia", values: ["Personal", "Estudio"] }],
    digitalExternalUrl:
      "https://cdn.obsidian-commerce.dev/packs/monolith-luts-pack.zip",
    digitalDownloadLimit: 10,
  },
  {
    index: 19,
    title: "Planos CAD Mobiliario Modular DWG",
    subtitle: "Librería BIM y despiece CNC en borrador",
    brandName: "Casa Cordillera",
    categoryKey: "digital",
    kind: "DIGITAL",
    status: "DRAFT",
    usdPrice: 95,
    baseStock: 0,
    trackInventory: false,
    allowBackorder: true,
    description:
      "Planos técnicos listos para corte router en tablero marino y perfiles metálicos (pendiente adjuntar paquete final).",
    axes: [],
  },
  {
    index: 20,
    title: "Pack Tipográfico y Retículas SaaS",
    subtitle: "Plantillas Figma + Tokens CSS listos",
    brandName: "OBSIDIAN Press",
    categoryKey: "digital",
    kind: "DIGITAL",
    status: "ACTIVE",
    usdPrice: 79,
    usdCompareAt: 110,
    baseStock: 0,
    trackInventory: false,
    allowBackorder: true,
    description:
      "Colección de tokens multi-atmósfera (Oscuro, Claro, Protector de Vista) y componentes editoriales documentados.",
    axes: [],
    digitalExternalUrl:
      "https://cdn.obsidian-commerce.dev/assets/reticulas-saas-obsidian.zip",
    digitalDownloadLimit: 4,
  },
];

const USD_FX_APPROX: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 0.92,
  MXN: 18.5,
  COP: 4000,
  PEN: 3.75,
  CLP: 920,
  ARS: 1000,
  BRL: 5.6,
  DOP: 60,
};

function convertUsdToStoreMinorUnits(
  usdAmount: number,
  currencyCode: CurrencyCode,
): number {
  const rate = USD_FX_APPROX[currencyCode] ?? 1;
  const decimals = CURRENCY_CATALOG[currencyCode]?.minorUnits ?? 2;
  const converted = Math.round(usdAmount * rate);
  return decimals === 0 ? converted : converted * 100;
}

export interface DemoCatalogSeedResult {
  readonly storeSlug: string;
  readonly categoriesCreated: number;
  readonly productsCreated: number;
  readonly skippedExisting: number;
}

/**
 * Idempotently populates up to 20 realistic architectural products (physical + digital),
 * 6 hierarchical categories, multi-axis variants, studio PNG images, and Kardex movements.
 */
export async function seedDemoCatalogForStore(params: {
  db: DatabaseClient;
  actorUserId: string;
  storeSlug: string;
}): Promise<DemoCatalogSeedResult> {
  const { store, role } = await requireAuthorizedStoreMembership(params.db, {
    actorUserId: params.actorUserId,
    storeSlug: params.storeSlug,
  });
  assertStoreAdminRole(role);

  const categoryService = new CategoryService(params.db);
  const catalogService = new CatalogService(params.db);
  const audit = new AuditService(params.db);
  const currencyCode = store.defaultCurrencyCode as CurrencyCode;

  // 1. Ensure categories exist cleanly by slug
  const existingCategories = await params.db
    .select()
    .from(catalogCategories)
    .where(eq(catalogCategories.storeId, store.id));
  const categoryIdByKey = new Map<string, string>();
  for (const cat of existingCategories) {
    const match = DEMO_CATEGORIES.find((d) => d.slug === cat.slug);
    if (match) categoryIdByKey.set(match.key, cat.id);
  }

  let categoriesCreated = 0;
  for (const spec of DEMO_CATEGORIES) {
    if (categoryIdByKey.has(spec.key)) continue;
    const parentId = spec.parentKey
      ? (categoryIdByKey.get(spec.parentKey) ?? null)
      : null;
    const created = await categoryService.createCategory({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
      name: spec.name,
      slug: spec.slug,
      parentId,
      description: spec.description,
      sortOrder: spec.sortOrder,
    });
    categoryIdByKey.set(spec.key, created.id);
    categoriesCreated += 1;
  }

  // 2. Seed up to 20 demo products respecting store's Free quota (max 25 total)
  const existingProducts = await params.db
    .select({
      slug: catalogProducts.slug,
      status: catalogProducts.status,
    })
    .from(catalogProducts)
    .where(eq(catalogProducts.storeId, store.id));

  const existingSlugs = new Set(existingProducts.map((p) => p.slug));
  let nonArchivedCount = existingProducts.filter(
    (p) => p.status !== "ARCHIVED",
  ).length;

  let productsCreated = 0;
  let skippedExisting = 0;

  for (const spec of DEMO_PRODUCTS) {
    const expectedSlug = spec.title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (existingSlugs.has(expectedSlug)) {
      skippedExisting += 1;
      continue;
    }

    if (store.planTier === "FREE" && nonArchivedCount >= 25) {
      break;
    }

    const basePriceMinor = convertUsdToStoreMinorUnits(spec.usdPrice, currencyCode);
    const compareAtPriceMinor = spec.usdCompareAt
      ? convertUsdToStoreMinorUnits(spec.usdCompareAt, currencyCode)
      : null;

    const matrix = buildVariantMatrixFromOptions({
      baseSkuPrefix: `OBS-${String(spec.index).padStart(2, "0")}`,
      basePriceMinor,
      baseCompareAtPriceMinor: compareAtPriceMinor,
      baseStockOnHand: spec.baseStock,
      lowStockThreshold: spec.lowStockThreshold ?? 5,
      axes: spec.axes,
    });

    const variantsWithCustomStocks = matrix.variants.map((v, idx) => ({
      ...v,
      stockOnHand:
        spec.customStocks && spec.customStocks[idx] !== undefined
          ? spec.customStocks[idx]
          : v.stockOnHand,
    }));

    const imgNum = String(spec.index).padStart(2, "0");
    const created = await catalogService.createProduct({
      actorUserId: params.actorUserId,
      storeSlug: store.slug,
      title: spec.title,
      slug: expectedSlug,
      subtitle: spec.subtitle,
      description: spec.description,
      brandName: spec.brandName,
      categoryId: categoryIdByKey.get(spec.categoryKey) ?? null,
      productKind: spec.kind,
      status: spec.status,
      trackInventory: spec.trackInventory ?? spec.kind === "PHYSICAL",
      allowBackorder: spec.allowBackorder ?? false,
      optionDefinitions: matrix.axes,
      digitalExternalUrl: spec.digitalExternalUrl ?? null,
      digitalDownloadLimit: spec.digitalDownloadLimit ?? null,
      images: [
        {
          url: `/demo-catalog/piece-${imgNum}.png`,
          altText: `${spec.title} — Lámina principal`,
        },
      ],
      variants: variantsWithCustomStocks,
    });

    if (spec.hasHistoricalOrders) {
      await params.db
        .update(catalogProducts)
        .set({ hasHistoricalOrders: true })
        .where(
          and(
            eq(catalogProducts.id, created.id),
            eq(catalogProducts.storeId, store.id),
          ),
        );
    }

    productsCreated += 1;
    if (spec.status !== "ARCHIVED") {
      nonArchivedCount += 1;
    }
  }

  if (productsCreated > 0 || categoriesCreated > 0) {
    await audit.record({
      storeId: store.id,
      actorUserId: params.actorUserId,
      action: "catalog.demo_seeded",
      entityType: "store",
      entityId: store.id,
      metadata: { categoriesCreated, productsCreated },
    });
  }

  return {
    storeSlug: store.slug,
    categoriesCreated,
    productsCreated,
    skippedExisting,
  };
}
