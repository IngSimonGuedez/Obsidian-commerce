import { z } from "zod";

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Ingresa un color hexadecimal válido (#RRGGBB).");

export const storefrontThemeConfigSchema = z.object({
  templateId: z.enum(["atelier-split", "boutique-editorial", "retail-catalog"]),
  palette: z.object({
    headerBg: hexColorSchema,
    headerText: hexColorSchema,
    surfaceBg: hexColorSchema,
    cardBg: hexColorSchema,
    textPrimary: hexColorSchema,
    textSecondary: hexColorSchema,
    accent: hexColorSchema,
    accentText: hexColorSchema,
  }),
  typography: z.object({
    headingFont: z.enum(["inter", "manrope", "instrument-serif"]),
    bodyFont: z.enum(["inter", "manrope"]),
  }),
  hero: z.object({
    eyebrow: z.string().trim().max(60),
    headline: z.string().trim().min(2).max(140),
    subheadline: z.string().trim().max(320),
    ctaLabel: z.string().trim().min(1).max(40),
    ctaHref: z.string().trim().min(1).max(160),
    alignment: z.enum(["left", "center"]),
    showFeaturedBadge: z.boolean(),
  }),
  sections: z.object({
    showAnnouncementBar: z.boolean(),
    announcementText: z.string().trim().max(140),
    showCategoriesStrip: z.boolean(),
    showFeaturedProducts: z.boolean(),
    featuredTitle: z.string().trim().min(2).max(80),
    showTrustStrip: z.boolean(),
  }),
  navigation: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(40),
        href: z.string().trim().min(1).max(160),
      }),
    )
    .min(1)
    .max(8),
  seo: z.object({
    metaTitle: z.string().trim().min(2).max(120),
    metaDescription: z.string().trim().max(260),
    ogImageUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (v) => v === "" || /^https?:\/\/.+/i.test(v) || v.startsWith("/"),
        "La imagen OpenGraph debe ser una URL válida o ruta interna.",
      ),
    allowIndexing: z.boolean(),
  }),
});

export const publishStorefrontActionSchema = z.object({
  action: z.enum(["publish", "discard"]).default("publish"),
});

export const upsertStorefrontPageSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/i, "El slug solo admite letras, números y guiones."),
  title: z.string().trim().min(2).max(180),
  bodyMarkdown: z.string().max(12000),
  isPublished: z.boolean().default(true),
});
