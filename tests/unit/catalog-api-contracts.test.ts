import { describe, expect, it } from "vitest";
import { canCreateAdditionalProduct } from "@/modules/billing/plan-entitlements";
import {
  adjustInventoryPayloadSchema,
  categoryPayloadSchema,
  saveProductPayloadSchema,
} from "@/modules/catalog/api-contracts";
import { buildVariantMatrixFromOptions } from "@/modules/catalog/variant-matrix";

describe("Epic 005 — Catalog API Contracts, Entitlements & Cartesian Variant Matrix", () => {
  it("builds deterministic Cartesian variants up to 3 option axes and enforces the 60-variant cap", () => {
    const res = buildVariantMatrixFromOptions({
      baseSkuPrefix: "Lámpara Akari",
      basePriceMinor: 42000,
      baseCompareAtPriceMinor: 50000,
      baseStockOnHand: 6,
      axes: [
        { name: "Color", values: ["Carbón", "Alabastro"] },
        { name: "Tamaño", values: ["S", "M", "L"] },
        { name: "Acabado", values: ["Mate", "Cepillado"] },
      ],
    });

    expect(res.axes).toHaveLength(3);
    expect(res.variants).toHaveLength(12);
    expect(res.exceedsLimit).toBe(false);
    expect(res.variants[0].sku).toBe("LAMPARA-AKARI-CARBON-S-MATE");

    const huge = buildVariantMatrixFromOptions({
      baseSkuPrefix: "OBS",
      basePriceMinor: 1000,
      baseCompareAtPriceMinor: null,
      baseStockOnHand: 1,
      axes: [
        { name: "Talla", values: ["1", "2", "3", "4", "5", "6", "7", "8"] },
        { name: "Color", values: ["A", "B", "C", "D", "E", "F", "G", "H"] },
      ],
    });
    expect(huge.totalCombinations).toBe(64);
    expect(huge.exceedsLimit).toBe(true);
    expect(huge.variants).toHaveLength(60);
  });

  it("enforces SaaS plan product limits across Free, Starter, Professional, and Enterprise", () => {
    expect(canCreateAdditionalProduct({ planTier: "FREE", currentNonArchivedCount: 24 }).allowed).toBe(true);
    expect(canCreateAdditionalProduct({ planTier: "FREE", currentNonArchivedCount: 25 }).allowed).toBe(false);
    expect(canCreateAdditionalProduct({ planTier: "STARTER", currentNonArchivedCount: 250 }).allowed).toBe(false);
    expect(canCreateAdditionalProduct({ planTier: "PROFESSIONAL", currentNonArchivedCount: 2499 }).remaining).toBe(1);
    expect(canCreateAdditionalProduct({ planTier: "ENTERPRISE", currentNonArchivedCount: 99999 }).allowed).toBe(true);
  });

  it("validates Zod contracts for products, categories, and inventory movements", () => {
    const validProduct = saveProductPayloadSchema.safeParse({
      title: "Mesa Baja Basalto",
      productKind: "PHYSICAL",
      status: "ACTIVE",
      variants: [
        {
          title: "Estándar",
          sku: "BSL-001",
          priceMinor: 890000,
          compareAtPriceMinor: null,
          stockOnHand: 4,
        },
      ],
    });
    expect(validProduct.success).toBe(true);

    const unsafeImg = saveProductPayloadSchema.safeParse({
      title: "Mesa Baja Basalto",
      images: [{ url: "javascript:alert(1)" }],
      variants: [{ title: "Estándar", sku: "BSL-001", priceMinor: 100 }],
    });
    expect(unsafeImg.success).toBe(false);

    expect(
      categoryPayloadSchema.safeParse({ name: "Objetos de Estudio" }).success,
    ).toBe(true);

    expect(
      adjustInventoryPayloadSchema.safeParse({
        variantId: "550e8400-e29b-41d4-a716-446655440000",
        mode: "DELTA",
        quantity: 5,
        reason: "RESTOCK",
      }).success,
    ).toBe(true);
  });
});
