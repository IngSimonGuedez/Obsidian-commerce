import type { CatalogProductOptionAxis } from "@/shared/db/schema";

export interface VariantMatrixCandidate {
  readonly title: string;
  readonly sku: string;
  readonly optionValues: Record<string, string>;
  readonly priceMinor: number;
  readonly compareAtPriceMinor: number | null;
  readonly stockOnHand: number;
  readonly lowStockThreshold: number;
  readonly weightGrams: number | null;
  readonly isDefault: boolean;
}

export const MAX_PRODUCT_OPTION_AXES = 3;
export const MAX_VARIANTS_PER_PRODUCT = 60;
export const MAX_IMAGES_PER_PRODUCT = 8;

/**
 * Normalizes Spanish/Latin diacritics and punctuation into an SEO-safe lowercase URL slug.
 */
export function slugifyCatalogText(input: string): string {
  const cleaned = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
  return cleaned || "pieza";
}

function skuSegment(raw: string, fallback: string): string {
  const cleaned = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 16);
  return cleaned || fallback;
}

/**
 * Deduplicates and cleans up to 3 option axes without mutating caller arrays.
 */
export function normalizeOptionAxes(
  axes: readonly CatalogProductOptionAxis[],
): CatalogProductOptionAxis[] {
  const result: CatalogProductOptionAxis[] = [];
  const seenNames = new Set<string>();

  for (const axis of axes) {
    const name = axis.name.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seenNames.has(key)) continue;

    const seenValues = new Set<string>();
    const values: string[] = [];
    for (const rawVal of axis.values) {
      const val = rawVal.trim();
      if (!val) continue;
      const valKey = val.toLowerCase();
      if (seenValues.has(valKey)) continue;
      seenValues.add(valKey);
      values.push(val);
    }

    if (values.length > 0) {
      seenNames.add(key);
      result.push({ name, values });
    }
  }

  return result;
}

/**
 * Deterministic Cartesian variant matrix builder (`#036`).
 * Preserves merchant edits (SKU, price, stock) when an option combination already exists.
 */
export function buildVariantMatrixFromOptions(params: {
  baseSkuPrefix: string;
  basePriceMinor: number;
  baseCompareAtPriceMinor: number | null;
  baseStockOnHand: number;
  lowStockThreshold?: number;
  weightGrams?: number | null;
  axes: readonly CatalogProductOptionAxis[];
  existingVariants?: readonly VariantMatrixCandidate[];
}): {
  axes: CatalogProductOptionAxis[];
  variants: VariantMatrixCandidate[];
  exceedsLimit: boolean;
  totalCombinations: number;
} {
  const axes = normalizeOptionAxes(params.axes);
  const lowStockThreshold = params.lowStockThreshold ?? 5;
  const weightGrams = params.weightGrams ?? null;
  const prefix = skuSegment(params.baseSkuPrefix, "OBS");

  if (axes.length === 0) {
    const fallbackSku = params.existingVariants?.[0]?.sku?.trim() || `${prefix}-STD`;
    return {
      axes: [],
      exceedsLimit: false,
      totalCombinations: 1,
      variants: [
        {
          title: "Estándar",
          sku: fallbackSku,
          optionValues: {},
          priceMinor: params.existingVariants?.[0]?.priceMinor ?? params.basePriceMinor,
          compareAtPriceMinor:
            params.existingVariants?.[0]?.compareAtPriceMinor ??
            params.baseCompareAtPriceMinor,
          stockOnHand:
            params.existingVariants?.[0]?.stockOnHand ?? params.baseStockOnHand,
          lowStockThreshold:
            params.existingVariants?.[0]?.lowStockThreshold ?? lowStockThreshold,
          weightGrams: params.existingVariants?.[0]?.weightGrams ?? weightGrams,
          isDefault: true,
        },
      ],
    };
  }

  let combinations: Array<Record<string, string>> = [{}];
  for (const axis of axes) {
    const next: Array<Record<string, string>> = [];
    for (const row of combinations) {
      for (const value of axis.values) {
        next.push({ ...row, [axis.name]: value });
      }
    }
    combinations = next;
  }

  const totalCombinations = combinations.length;
  const exceedsLimit =
    axes.length > MAX_PRODUCT_OPTION_AXES ||
    totalCombinations > MAX_VARIANTS_PER_PRODUCT;

  const existingBySignature = new Map<string, VariantMatrixCandidate>();
  for (const existing of params.existingVariants ?? []) {
    const sig = serializeOptionSignature(existing.optionValues);
    existingBySignature.set(sig, existing);
  }

  const usedSkus = new Set<string>();
  const variants = combinations
    .slice(0, MAX_VARIANTS_PER_PRODUCT)
    .map((optionValues, idx) => {
      const sig = serializeOptionSignature(optionValues);
      const preserved = existingBySignature.get(sig);
      const title = Object.values(optionValues).join(" / ");
      const autoSkuBase = [
        prefix,
        ...Object.values(optionValues).map((v) => skuSegment(v, "VAR")),
      ].join("-");

      let candidateSku = (preserved?.sku?.trim() || autoSkuBase).toUpperCase();
      if (usedSkus.has(candidateSku)) {
        candidateSku = `${candidateSku}-${idx + 1}`;
      }
      usedSkus.add(candidateSku);

      return {
        title,
        sku: candidateSku,
        optionValues,
        priceMinor: preserved?.priceMinor ?? params.basePriceMinor,
        compareAtPriceMinor:
          preserved?.compareAtPriceMinor !== undefined
            ? preserved.compareAtPriceMinor
            : params.baseCompareAtPriceMinor,
        stockOnHand: preserved?.stockOnHand ?? params.baseStockOnHand,
        lowStockThreshold: preserved?.lowStockThreshold ?? lowStockThreshold,
        weightGrams:
          preserved?.weightGrams !== undefined ? preserved.weightGrams : weightGrams,
        isDefault: idx === 0,
      };
    });

  return {
    axes,
    variants,
    exceedsLimit,
    totalCombinations,
  };
}

export function serializeOptionSignature(
  optionValues: Record<string, string>,
): string {
  return Object.keys(optionValues)
    .sort((a, b) => a.localeCompare(b))
    .map((k) => `${k.trim().toLowerCase()}=${optionValues[k].trim().toLowerCase()}`)
    .join("|");
}
