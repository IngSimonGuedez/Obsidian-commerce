import { describe, expect, it } from "vitest";
import {
  storefrontThemeConfigSchema,
  upsertStorefrontPageSchema,
} from "@/modules/storefront/api-contracts";
import {
  STOREFRONT_TEMPLATE_PRESETS,
  buildDefaultThemeConfig,
  calculateContrastRatio,
  evaluateThemeContrast,
} from "@/modules/storefront/theme-config";

describe("Epic 006 — Storefront Theme Presets, WCAG 2.1 Contrast & Zod Contracts", () => {
  it("ships 3 official MVP templates that all satisfy WCAG AA (>= 4.5:1) by default", () => {
    expect(STOREFRONT_TEMPLATE_PRESETS).toHaveLength(3);

    for (const preset of STOREFRONT_TEMPLATE_PRESETS) {
      const cfg = buildDefaultThemeConfig({
        storeName: "Casa Andina",
        templateId: preset.id,
      });
      const parsed = storefrontThemeConfigSchema.safeParse(cfg);
      expect(parsed.success).toBe(true);
      expect(evaluateThemeContrast(cfg.palette)).toEqual([]);
    }
  });

  it("computes exact WCAG 2.1 contrast ratios and flags unreadable color pairs (CB-02)", () => {
    expect(calculateContrastRatio("#FFFFFF", "#000000")).toBe(21);
    expect(calculateContrastRatio("#FFFFFF", "#FFFFFF")).toBe(1);

    const lowContrastPalette = {
      ...STOREFRONT_TEMPLATE_PRESETS[0].defaultPalette,
      surfaceBg: "#FFFFFF",
      textPrimary: "#C8C8C8", // ~1.69:1 -> must trigger warning
    };
    const warnings = evaluateThemeContrast(lowContrastPalette);
    expect(warnings.length).toBeGreaterThanOrEqual(1);
    expect(warnings[0]?.ratio).toBeLessThan(4.5);
  });

  it("validates custom storefront page slugs and rejects unsafe characters", () => {
    expect(
      upsertStorefrontPageSchema.safeParse({
        slug: "preguntas-frecuentes",
        title: "Preguntas Frecuentes",
        bodyMarkdown: "Contenido claro.",
        isPublished: true,
      }).success,
    ).toBe(true);

    expect(
      upsertStorefrontPageSchema.safeParse({
        slug: "bad slug/with spaces",
        title: "Inválida",
        bodyMarkdown: "",
      }).success,
    ).toBe(false);
  });
});
