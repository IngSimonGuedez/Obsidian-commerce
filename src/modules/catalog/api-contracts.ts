import { z } from "zod";
import {
  MAX_IMAGES_PER_PRODUCT,
  MAX_PRODUCT_OPTION_AXES,
  MAX_VARIANTS_PER_PRODUCT,
} from "@/modules/catalog/variant-matrix";

export const categoryPayloadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre de la categoría debe tener al menos 2 caracteres.")
    .max(120),
  slug: z.string().trim().max(120).optional().nullable(),
  parentId: z.string().uuid().optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
});

export const productOptionAxisSchema = z.object({
  name: z.string().trim().min(1).max(48),
  values: z.array(z.string().trim().min(1).max(48)).min(1).max(30),
});

export const productImagePayloadSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .max(2000)
    .refine(
      (val) =>
        val.startsWith("/uploads/") ||
        val.startsWith("/demo-catalog/") ||
        /^https?:\/\/.+/i.test(val),
      "La imagen debe ser una carga local válida o una URL HTTP(S).",
    ),
  storageKey: z.string().trim().max(320).optional().nullable(),
  altText: z.string().trim().max(180).optional(),
});

export const productVariantPayloadSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(180),
  sku: z.string().trim().min(2, "SKU obligatorio (mín. 2 caracteres).").max(80),
  optionValues: z.record(z.string(), z.string()).default({}),
  priceMinor: z.number().int().min(0),
  compareAtPriceMinor: z.number().int().min(1).nullable().default(null),
  stockOnHand: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).max(10000).default(5),
  weightGrams: z.number().int().min(0).max(1000000).nullable().optional(),
  isDefault: z.boolean().optional(),
});

export const saveProductPayloadSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "El título del producto debe tener al menos 2 caracteres.")
    .max(180),
  slug: z.string().trim().max(160).optional().nullable(),
  subtitle: z.string().trim().max(220).optional().nullable(),
  description: z.string().trim().max(4000).default(""),
  brandName: z.string().trim().max(120).optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  productKind: z.enum(["PHYSICAL", "DIGITAL"]).default("PHYSICAL"),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
  trackInventory: z.boolean().default(true),
  allowBackorder: z.boolean().default(false),
  optionDefinitions: z
    .array(productOptionAxisSchema)
    .max(MAX_PRODUCT_OPTION_AXES)
    .default([]),
  digitalAssetKey: z.string().trim().max(320).optional().nullable(),
  digitalExternalUrl: z.string().trim().max(2000).optional().nullable(),
  digitalDownloadLimit: z.number().int().min(1).max(1000).optional().nullable(),
  images: z.array(productImagePayloadSchema).max(MAX_IMAGES_PER_PRODUCT).default([]),
  variants: z
    .array(productVariantPayloadSchema)
    .min(1, "Debe existir al menos 1 variante.")
    .max(MAX_VARIANTS_PER_PRODUCT),
});

export const quickVariantPatchSchema = z.object({
  variantId: z.string().uuid(),
  sku: z.string().trim().min(2).max(80),
  priceMinor: z.number().int().min(0),
  compareAtPriceMinor: z.number().int().min(1).nullable().default(null),
  lowStockThreshold: z.number().int().min(0).max(10000).default(5),
  weightGrams: z.number().int().min(0).max(1000000).nullable().default(null),
});

export const adjustInventoryPayloadSchema = z.object({
  variantId: z.string().uuid(),
  mode: z.enum(["DELTA", "ABSOLUTE_SET"]),
  quantity: z.number().int().min(-1000000).max(1000000),
  reason: z.enum([
    "RESTOCK",
    "MANUAL_CORRECTION",
    "DAMAGE_LOSS",
    "RETURN",
  ]),
  note: z.string().trim().max(280).optional().nullable(),
});
