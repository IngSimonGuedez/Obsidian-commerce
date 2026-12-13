export type StorefrontTemplateId =
  | "atelier-split"
  | "boutique-editorial"
  | "retail-catalog";

export type StorefrontFontChoice = "inter" | "manrope" | "instrument-serif";

export interface StorefrontPaletteConfig {
  headerBg: string;
  headerText: string;
  surfaceBg: string;
  cardBg: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentText: string;
}

export interface StorefrontNavItem {
  label: string;
  href: string;
}

export interface StorefrontThemeConfig {
  templateId: StorefrontTemplateId;
  palette: StorefrontPaletteConfig;
  typography: {
    headingFont: StorefrontFontChoice;
    bodyFont: "inter" | "manrope";
  };
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    ctaLabel: string;
    ctaHref: string;
    alignment: "left" | "center";
    showFeaturedBadge: boolean;
  };
  sections: {
    showAnnouncementBar: boolean;
    announcementText: string;
    showCategoriesStrip: boolean;
    showFeaturedProducts: boolean;
    featuredTitle: string;
    showTrustStrip: boolean;
  };
  navigation: StorefrontNavItem[];
  seo: {
    metaTitle: string;
    metaDescription: string;
    ogImageUrl: string;
    allowIndexing: boolean;
  };
}

export interface StorefrontTemplatePreset {
  readonly id: StorefrontTemplateId;
  readonly name: string;
  readonly tagline: string;
  readonly idealFor: string;
  readonly defaultPalette: StorefrontPaletteConfig;
  readonly defaultHeadingFont: StorefrontFontChoice;
  readonly defaultBodyFont: "inter" | "manrope";
  readonly defaultHeroAlignment: "left" | "center";
}

export const STOREFRONT_TEMPLATE_PRESETS: readonly StorefrontTemplatePreset[] = [
  {
    id: "atelier-split",
    name: "Atelier Split",
    tagline: "Cabecera carbón elegante y galería blanca limpia de alto contraste.",
    idealFor: "Marcas modernas, diseño, tecnología y objetos",
    defaultPalette: {
      headerBg: "#161A1C",
      headerText: "#FFFFFF",
      surfaceBg: "#FFFFFF",
      cardBg: "#F8F9FA",
      textPrimary: "#171B1D",
      textSecondary: "#5C6569",
      accent: "#067A94",
      accentText: "#FFFFFF",
    },
    defaultHeadingFont: "inter",
    defaultBodyFont: "inter",
    defaultHeroAlignment: "left",
  },
  {
    id: "boutique-editorial",
    name: "Boutique Editorial",
    tagline: "Ritmo de revista impresa con tipografía serif y fotografía protagónica.",
    idealFor: "Moda, joyería, decoración y marcas de autor",
    defaultPalette: {
      headerBg: "#1F1D1A",
      headerText: "#FAF7F2",
      surfaceBg: "#FAF7F2",
      cardBg: "#FFFFFF",
      textPrimary: "#231F1A",
      textSecondary: "#635A4F",
      accent: "#9C5B2B",
      accentText: "#FFFFFF",
    },
    defaultHeadingFont: "instrument-serif",
    defaultBodyFont: "manrope",
    defaultHeroAlignment: "center",
  },
  {
    id: "retail-catalog",
    name: "Catálogo Retail",
    tagline: "Conversión rápida con filtros visibles, badges claros y foco en stock.",
    idealFor: "Retail multimarca, electrónica y catálogos amplios",
    defaultPalette: {
      headerBg: "#0F172A",
      headerText: "#FFFFFF",
      surfaceBg: "#F8FAFC",
      cardBg: "#FFFFFF",
      textPrimary: "#0F172A",
      textSecondary: "#475569",
      accent: "#0B7A75",
      accentText: "#FFFFFF",
    },
    defaultHeadingFont: "manrope",
    defaultBodyFont: "inter",
    defaultHeroAlignment: "left",
  },
] as const;

export function getTemplatePreset(id: string): StorefrontTemplatePreset {
  return (
    STOREFRONT_TEMPLATE_PRESETS.find((t) => t.id === id) ??
    STOREFRONT_TEMPLATE_PRESETS[0]
  );
}

export function buildDefaultThemeConfig(params: {
  storeName: string;
  templateId?: string | null;
}): StorefrontThemeConfig {
  const mappedTemplate: StorefrontTemplateId =
    params.templateId === "atelier-editorial"
      ? "boutique-editorial"
      : params.templateId === "industrial-grid"
        ? "retail-catalog"
        : params.templateId === "boutique-editorial" ||
            params.templateId === "retail-catalog" ||
            params.templateId === "atelier-split"
          ? params.templateId
          : "atelier-split";

  const preset = getTemplatePreset(mappedTemplate);

  return {
    templateId: preset.id,
    palette: { ...preset.defaultPalette },
    typography: {
      headingFont: preset.defaultHeadingFont,
      bodyFont: preset.defaultBodyFont,
    },
    hero: {
      eyebrow: "Nueva Colección",
      headline: `${params.storeName} — Diseño y selección directa`,
      subheadline:
        "Explora nuestro catálogo actualizado con precios transparentes, variantes verificadas y despacho nacional.",
      ctaLabel: "Explorar catálogo",
      ctaHref: "/catalog",
      alignment: preset.defaultHeroAlignment,
      showFeaturedBadge: true,
    },
    sections: {
      showAnnouncementBar: true,
      announcementText: "Envíos nacionales verificados · Atención directa de tienda",
      showCategoriesStrip: true,
      showFeaturedProducts: true,
      featuredTitle: "Piezas destacadas",
      showTrustStrip: true,
    },
    navigation: [
      { label: "Inicio", href: "/" },
      { label: "Catálogo", href: "/catalog" },
      { label: "Envíos", href: "/pages/shipping" },
      { label: "Contacto", href: "/contact" },
    ],
    seo: {
      metaTitle: `${params.storeName} | Tienda Online Oficial`,
      metaDescription: `Compra online en ${params.storeName}. Catálogo actualizado, disponibilidad en tiempo real y atención directa.`,
      ogImageUrl: "",
      allowIndexing: true,
    },
  };
}

export function buildDefaultStorefrontPages(storeName: string): Array<{
  slug: string;
  title: string;
  bodyMarkdown: string;
  isSystemLegal: boolean;
}> {
  return [
    {
      slug: "shipping",
      title: "Políticas de Envío y Devoluciones",
      isSystemLegal: true,
      bodyMarkdown: `En **${storeName}** procesamos cada pedido con confirmación inmediata de inventario.\n\n### Tiempos de despacho\n- Preparación estándar: 1 a 2 días hábiles.\n- Entregas nacionales: 2 a 5 días hábiles según destino.\n\n### Cambios y devoluciones\nPuedes solicitar cambio o devolución dentro de los primeros 15 días naturales desde la entrega escribiendo a nuestro canal de contacto.`,
    },
    {
      slug: "privacy",
      title: "Política de Privacidad",
      isSystemLegal: true,
      bodyMarkdown: `**${storeName}** protege los datos personales de sus compradores bajo principios de minimización y uso exclusivo para el cumplimiento de pedidos.\n\nLos datos suministrados durante la compra o contacto jamás se comercializan con terceros no autorizados.`,
    },
    {
      slug: "terms",
      title: "Términos y Condiciones",
      isSystemLegal: true,
      bodyMarkdown: `Al realizar una compra en **${storeName}**, aceptas las condiciones de precio publicado, impuestos aplicables según jurisdicción y plazos de despacho indicados al momento de confirmar tu orden.`,
    },
    {
      slug: "about",
      title: `Sobre ${storeName}`,
      isSystemLegal: false,
      bodyMarkdown: `Somos **${storeName}**, un comercio independiente dedicado a ofrecer productos cuidadosamente seleccionados con trazabilidad, calidad y servicio cercano.`,
    },
  ];
}

function parseHexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Exact WCAG 2.1 contrast ratio (`1.0` to `21.0`) between two 6-digit hex colors.
 */
export function calculateContrastRatio(hexA: string, hexB: string): number {
  const rgbA = parseHexToRgb(hexA);
  const rgbB = parseHexToRgb(hexB);
  if (!rgbA || !rgbB) return 1;
  const lumA = relativeLuminance(rgbA);
  const lumB = relativeLuminance(rgbB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export interface ContrastWarningItem {
  readonly pairLabel: string;
  readonly ratio: number;
  readonly minimum: number;
}

/**
 * Evaluates key color pairs against WCAG 2.1 AA (`>= 4.5:1`) for `#058` / `CB-02`.
 */
export function evaluateThemeContrast(
  palette: StorefrontPaletteConfig,
): ContrastWarningItem[] {
  const checks: Array<{ label: string; fg: string; bg: string; min: number }> = [
    {
      label: "Texto principal sobre fondo",
      fg: palette.textPrimary,
      bg: palette.surfaceBg,
      min: 4.5,
    },
    {
      label: "Texto de cabecera sobre fondo de cabecera",
      fg: palette.headerText,
      bg: palette.headerBg,
      min: 4.5,
    },
    {
      label: "Texto de botón sobre color de acento",
      fg: palette.accentText,
      bg: palette.accent,
      min: 4.5,
    },
  ];

  const warnings: ContrastWarningItem[] = [];
  for (const check of checks) {
    const ratio = calculateContrastRatio(check.fg, check.bg);
    if (ratio < check.min) {
      warnings.push({
        pairLabel: check.label,
        ratio,
        minimum: check.min,
      });
    }
  }
  return warnings;
}

export function normalizeStorefrontThemeConfig(
  raw: unknown,
  fallbackStoreName: string,
): StorefrontThemeConfig {
  const base = buildDefaultThemeConfig({ storeName: fallbackStoreName });
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Partial<StorefrontThemeConfig>;

  return {
    templateId:
      obj.templateId === "boutique-editorial" ||
      obj.templateId === "retail-catalog" ||
      obj.templateId === "atelier-split"
        ? obj.templateId
        : base.templateId,
    palette: {
      ...base.palette,
      ...(obj.palette && typeof obj.palette === "object" ? obj.palette : {}),
    },
    typography: {
      ...base.typography,
      ...(obj.typography && typeof obj.typography === "object"
        ? obj.typography
        : {}),
    },
    hero: {
      ...base.hero,
      ...(obj.hero && typeof obj.hero === "object" ? obj.hero : {}),
    },
    sections: {
      ...base.sections,
      ...(obj.sections && typeof obj.sections === "object" ? obj.sections : {}),
    },
    navigation:
      Array.isArray(obj.navigation) && obj.navigation.length > 0
        ? obj.navigation
            .filter(
              (item): item is StorefrontNavItem =>
                Boolean(item) &&
                typeof item.label === "string" &&
                typeof item.href === "string",
            )
            .slice(0, 8)
        : base.navigation,
    seo: {
      ...base.seo,
      ...(obj.seo && typeof obj.seo === "object" ? obj.seo : {}),
    },
  };
}
