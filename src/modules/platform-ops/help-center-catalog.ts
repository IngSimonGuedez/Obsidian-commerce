export type HelpCenterTopicKey =
  | "ALL"
  | "CATALOG_CSV"
  | "PAYMENTS_LATAM"
  | "TAXES_BILLING"
  | "STOREFRONT_SEO"
  | "SAAS_PLANS";

export interface HelpCenterArticle {
  readonly id: string;
  readonly slug: string;
  readonly topic: Exclude<HelpCenterTopicKey, "ALL">;
  readonly topicLabel: string;
  readonly title: string;
  readonly summary: string;
  readonly readingMinutes: number;
  readonly steps: readonly string[];
  readonly tip: string;
  readonly relatedRelativePath: string;
  readonly relatedActionLabel: string;
}

export const HELP_CENTER_TOPICS: ReadonlyArray<{
  readonly key: HelpCenterTopicKey;
  readonly label: string;
}> = [
  { key: "ALL", label: "Todas las guías" },
  { key: "CATALOG_CSV", label: "Catálogo y CSV" },
  { key: "PAYMENTS_LATAM", label: "Pagos LATAM y Global" },
  { key: "TAXES_BILLING", label: "Impuestos y Facturación" },
  { key: "STOREFRONT_SEO", label: "Diseño y SEO" },
  { key: "SAAS_PLANS", label: "Suscripción SaaS" },
];

export const HELP_CENTER_ARTICLES: readonly HelpCenterArticle[] = [
  {
    id: "hc-01",
    slug: "importar-catalogo-masivo-csv",
    topic: "CATALOG_CSV",
    topicLabel: "Catálogo y CSV",
    title: "Cómo importar y exportar productos masivamente por CSV sin errores de SKU",
    summary:
      "Carga decenas o cientos de referencias físicas y digitales respetando precios en unidad menor entera, Kardex inicial y límites de tu plan.",
    readingMinutes: 4,
    steps: [
      "Descarga la plantilla oficial desde Catálogo → Importar y exportar CSV (#038).",
      "Completa sku, title, price_minor (ej. 4500 para US$ 45.00 o 35000 para $35.000 CLP) y stock_on_hand.",
      "Elige la política frente a SKUs repetidos: Rechazar lote completo o Saltar SKUs existentes en tu tienda.",
      "Revisa la tabla de previsualización antes de confirmar para asentar automáticamente el stock en el libro Kardex.",
    ],
    tip: "En monedas sin decimales como CLP, price_minor coincide exactamente con el valor en pesos enteros.",
    relatedRelativePath: "/products/import-export",
    relatedActionLabel: "Abrir importador CSV",
  },
  {
    id: "hc-02",
    slug: "configurar-pasarelas-stripe-mercadopago-transferencia",
    topic: "PAYMENTS_LATAM",
    topicLabel: "Pagos LATAM y Global",
    title: "Conectar Stripe, Mercado Pago y transferencia bancaria verificable",
    summary:
      "Combina cobros instantáneos con tarjeta internacional, billeteras locales en Latinoamérica y liquidación manual con 0% de comisión propia del SaaS.",
    readingMinutes: 5,
    steps: [
      "Ingresa a Configuración → Métodos de pago (#064) en el panel de tu comercio.",
      "Activa Stripe o Mercado Pago en modo SANDBOX para pruebas o LIVE con tu llave pública.",
      "Si operas con transferencia bancaria local (PSE, SPEI, Yape/Plin o CBU), redacta las instrucciones claras para el comprador.",
      "Los webhooks firmados concilian pagos de manera idempotente sin duplicar cargos ni descontar stock dos veces.",
    ],
    tip: "OBSIDIAN aplica 0% de recargo propio sobre tus ventas en todos los planes comerciales.",
    relatedRelativePath: "/settings/payments",
    relatedActionLabel: "Configurar pasarelas",
  },
  {
    id: "hc-03",
    slug: "configurar-iva-igv-itbms-precios",
    topic: "TAXES_BILLING",
    topicLabel: "Impuestos y Facturación",
    title: "Configuración de IVA, IGV o ITBMS incluido o sumado en el checkout",
    summary:
      "Ajusta la tasa tributaria exacta en puntos base (ej. 19% IVA Colombia/Chile, 16% México, 18% IGV Perú, 7% ITBMS Panamá) y genera comprobantes.",
    readingMinutes: 3,
    steps: [
      "Dirígete a Configuración → Impuestos (#067) y define la etiqueta fiscal visible para tu país.",
      "Indica si los precios publicados de tu catálogo ya incluyen el impuesto (estándar B2C LATAM) o si se adiciona al subtotal.",
      "Completa razón social e identificación fiscal en General y fiscal (#063) para tus comprobantes imprimibles (#045).",
    ],
    tip: "Una vez que tu comercio registra su primer pedido pagado, la moneda base queda protegida para preservar integridad contable.",
    relatedRelativePath: "/settings/taxes",
    relatedActionLabel: "Revisar reglas fiscales",
  },
  {
    id: "hc-04",
    slug: "interpretar-embudo-conversion-dead-stock",
    topic: "CATALOG_CSV",
    topicLabel: "Catálogo y CSV",
    title: "Cómo detectar stock inmovilizado y cuellos de botella en Analítica",
    summary:
      "Usa los reportes #071–#075 para identificar piezas sin rotación y destrabar abandonos entre carrito y pago.",
    readingMinutes: 4,
    steps: [
      "Abre Analítica → Reportes de productos (#072) para revisar la tabla de piezas activas con 0 ventas y capital retenido.",
      "Consulta Análisis de conversiones (#075) para localizar en qué etapa del embudo cae el mayor porcentaje de visitantes.",
      "Activa un cupón o regla de envío gratis desde Marketing (#051–#052) para acelerar rotación del inventario estancado.",
    ],
    tip: "Puedes exportar cualquier corte financiero de Analítica en formato CSV para tu contabilidad mensual.",
    relatedRelativePath: "/analytics/sales",
    relatedActionLabel: "Ir a Analítica",
  },
  {
    id: "hc-05",
    slug: "editor-visual-contraste-wcag-seo",
    topic: "STOREFRONT_SEO",
    topicLabel: "Diseño y SEO",
    title: "Publicar tu escaparate con contraste WCAG AA y sitemap.xml automático",
    summary:
      "Personaliza colores, tipografía y bloques en borrador antes de publicar hacia tu tienda pública.",
    readingMinutes: 4,
    steps: [
      "Abre Diseño de tienda → Editor visual y temas (#056) y elige entre las 3 arquitecturas editoriales.",
      "Verifica el indicador automático de contraste WCAG AA al ajustar colores de fondo y acento.",
      "Configura metadatos Open Graph e indexación en la pestaña SEO (#076) y pulsa Publicar cambios.",
    ],
    tip: "Tus ediciones en borrador nunca alteran la tienda pública activa hasta que confirmas la publicación.",
    relatedRelativePath: "/storefront/editor",
    relatedActionLabel: "Abrir editor visual",
  },
  {
    id: "hc-06",
    slug: "planes-trial-14-dias-downgrade-seguro",
    topic: "SAAS_PLANS",
    topicLabel: "Suscripción SaaS",
    title: "Cambio de plan, prueba gratuita de 14 días y política de downgrade sin pérdida",
    summary:
      "Escala entre Free, Starter, Professional y Enterprise con ahorro anual del 20% en USD.",
    readingMinutes: 3,
    steps: [
      "Consulta tu consumo actual de catálogo y miembros en Mi suscripción → Mi plan y cupos (#085).",
      "Activa tu prueba de 14 días sin tarjeta en planes pagos elegibles o cambia a ciclo anual con 20% de descuento.",
      "Si bajas a un plan con menor cupo de productos, tus piezas actuales jamás se borran: solo se bloquean nuevas altas hasta ajustar el cupo.",
    ],
    tip: "Ante fallos de renovación bancaria dispones de 7 días de período de gracia operativo antes de cualquier restricción.",
    relatedRelativePath: "/billing",
    relatedActionLabel: "Ver mi suscripción",
  },
];

/**
 * Pure deterministic filter for `#089` Merchant Help Center Knowledge Base.
 */
export function filterHelpCenterArticles(params: {
  topic?: HelpCenterTopicKey;
  query?: string;
}): readonly HelpCenterArticle[] {
  const topic = params.topic ?? "ALL";
  const normalizedQuery = (params.query ?? "").trim().toLowerCase();

  return HELP_CENTER_ARTICLES.filter((article) => {
    if (topic !== "ALL" && article.topic !== topic) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack = [
      article.title,
      article.summary,
      article.topicLabel,
      ...article.steps,
      article.tip,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}
