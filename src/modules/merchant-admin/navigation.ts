export interface MerchantNavChild {
  readonly id: string;
  readonly label: string;
  readonly catalogRef: string;
  readonly relativePath: string;
  readonly availableInEpic004: boolean;
  readonly roadmapTag?: string;
}

export interface MerchantNavSection {
  readonly id: string;
  readonly code: string;
  readonly label: string;
  readonly defaultRelativePath: string;
  readonly availableInEpic004: boolean;
  readonly roadmapTag?: string;
  readonly children: readonly MerchantNavChild[];
}

/**
 * Canonical 10-section hierarchical Merchant Admin menu defined in
 * `docs/architecture-overview.md` §4 and `docs/page-catalog.md` §3.
 */
export const MERCHANT_TEN_SECTIONS: readonly MerchantNavSection[] = [
  {
    id: "general",
    code: ".01",
    label: "General",
    defaultRelativePath: "",
    availableInEpic004: true,
    children: [
      {
        id: "dashboard",
        label: "Panel principal",
        catalogRef: "#028",
        relativePath: "",
        availableInEpic004: true,
      },
      {
        id: "notifications",
        label: "Notificaciones",
        catalogRef: "#029",
        relativePath: "/notifications",
        availableInEpic004: true,
      },
      {
        id: "activity",
        label: "Actividad reciente",
        catalogRef: "#030",
        relativePath: "/activity",
        availableInEpic004: true,
      },
    ],
  },
  {
    id: "catalog",
    code: ".02",
    label: "Catálogo",
    defaultRelativePath: "/products",
    availableInEpic004: true,
    children: [
      {
        id: "products",
        label: "Productos",
        catalogRef: "#031",
        relativePath: "/products",
        availableInEpic004: true,
      },
      {
        id: "product-new",
        label: "Nueva pieza",
        catalogRef: "#032",
        relativePath: "/products/new",
        availableInEpic004: true,
      },
      {
        id: "categories",
        label: "Categorías",
        catalogRef: "#034",
        relativePath: "/categories",
        availableInEpic004: true,
      },
      {
        id: "brands",
        label: "Marcas",
        catalogRef: "#035",
        relativePath: "/brands",
        availableInEpic004: true,
      },
      {
        id: "variants",
        label: "Variantes y SKUs",
        catalogRef: "#036",
        relativePath: "/variants",
        availableInEpic004: true,
      },
      {
        id: "inventory",
        label: "Inventario y Kardex",
        catalogRef: "#037",
        relativePath: "/inventory",
        availableInEpic004: true,
      },
      {
        id: "products-import-export",
        label: "Importar y exportar CSV",
        catalogRef: "#038",
        relativePath: "/products/import-export",
        availableInEpic004: true,
      },
    ],
  },
  {
    id: "sales",
    code: ".03",
    label: "Ventas",
    defaultRelativePath: "/orders",
    availableInEpic004: true,
    children: [
      {
        id: "orders-all",
        label: "Todos los pedidos",
        catalogRef: "#039",
        relativePath: "/orders",
        availableInEpic004: true,
      },
      {
        id: "orders-pending",
        label: "Pendientes",
        catalogRef: "#041",
        relativePath: "/orders?filter=pending",
        availableInEpic004: true,
      },
      {
        id: "orders-shipped",
        label: "Enviados",
        catalogRef: "#042",
        relativePath: "/orders?filter=shipped",
        availableInEpic004: true,
      },
      {
        id: "orders-cancelled",
        label: "Cancelados",
        catalogRef: "#043",
        relativePath: "/orders?filter=cancelled",
        availableInEpic004: true,
      },
      {
        id: "orders-receipts",
        label: "Facturas y comprobantes",
        catalogRef: "#045",
        relativePath: "/orders?filter=receipts",
        availableInEpic004: true,
      },
      {
        id: "orders-returns",
        label: "Devoluciones y reembolsos",
        catalogRef: "#044",
        relativePath: "/returns",
        availableInEpic004: true,
      },
      {
        id: "b2b-accounts",
        label: "Cuentas B2B mayoristas",
        catalogRef: "B2B-01",
        relativePath: "/b2b",
        availableInEpic004: true,
      },
      {
        id: "b2b-price-lists",
        label: "Listas y volumen B2B",
        catalogRef: "B2B-02",
        relativePath: "/b2b/price-lists",
        availableInEpic004: true,
      },
      {
        id: "b2b-quotes",
        label: "Cotizaciones (RFQ)",
        catalogRef: "B2B-03",
        relativePath: "/b2b/quotes",
        availableInEpic004: true,
      },
      {
        id: "b2b-approvals",
        label: "Flujos de aprobación B2B",
        catalogRef: "B2B-04",
        relativePath: "/b2b/approvals",
        availableInEpic004: true,
      },
      {
        id: "pos-terminal",
        label: "Terminal POS presencial",
        catalogRef: "POS-01",
        relativePath: "/pos",
        availableInEpic004: true,
      },
      {
        id: "pos-registers",
        label: "Apertura y arqueo de caja",
        catalogRef: "POS-02",
        relativePath: "/pos/registers",
        availableInEpic004: true,
      },
      {
        id: "pos-branches",
        label: "Sucursales y stock",
        catalogRef: "POS-03",
        relativePath: "/pos/branches",
        availableInEpic004: true,
      },
      {
        id: "logistics-shipments",
        label: "Etiquetas y rastreo",
        catalogRef: "LOG-01",
        relativePath: "/logistics",
        availableInEpic004: true,
      },
      {
        id: "logistics-carriers",
        label: "Transportistas",
        catalogRef: "LOG-02",
        relativePath: "/logistics/carriers",
        availableInEpic004: true,
      },
      {
        id: "logistics-warehouses",
        label: "Multi-almacén",
        catalogRef: "LOG-03",
        relativePath: "/logistics/warehouses",
        availableInEpic004: true,
      },
      {
        id: "logistics-returns",
        label: "Logística inversa",
        catalogRef: "LOG-04",
        relativePath: "/logistics/returns",
        availableInEpic004: true,
      },
    ],
  },
  {
    id: "customers",
    code: ".04",
    label: "Clientes",
    defaultRelativePath: "/customers",
    availableInEpic004: true,
    children: [
      {
        id: "customers-dir",
        label: "Directorio de clientes",
        catalogRef: "#046",
        relativePath: "/customers",
        availableInEpic004: true,
      },
      {
        id: "customers-segments",
        label: "Segmentos de clientes",
        catalogRef: "#048",
        relativePath: "/customers/segments",
        availableInEpic004: true,
      },
      {
        id: "customers-reviews",
        label: "Reseñas y valoraciones",
        catalogRef: "#049",
        relativePath: "/reviews",
        availableInEpic004: true,
      },
    ],
  },
  {
    id: "marketing",
    code: ".05",
    label: "Marketing",
    defaultRelativePath: "/marketing",
    availableInEpic004: true,
    children: [
      {
        id: "marketing-hub",
        label: "Centro de marketing",
        catalogRef: "#050",
        relativePath: "/marketing",
        availableInEpic004: true,
      },
      {
        id: "marketing-coupons",
        label: "Cupones de descuento",
        catalogRef: "#051",
        relativePath: "/marketing/coupons",
        availableInEpic004: true,
      },
      {
        id: "marketing-promotions",
        label: "Promociones",
        catalogRef: "#052",
        relativePath: "/marketing/promotions",
        availableInEpic004: true,
      },
      {
        id: "marketing-abandoned",
        label: "Carritos abandonados",
        catalogRef: "#053",
        relativePath: "/marketing/abandoned-carts",
        availableInEpic004: true,
      },
      {
        id: "marketing-campaigns",
        label: "Campañas",
        catalogRef: "#054",
        relativePath: "/marketing/campaigns",
        availableInEpic004: true,
      },
      {
        id: "marketing-loyalty",
        label: "Programa de fidelización",
        catalogRef: "#055",
        relativePath: "/marketing/loyalty",
        availableInEpic004: true,
      },
      {
        id: "ai-assistant",
        label: "Asistente IA",
        catalogRef: "AI-01",
        relativePath: "/ai",
        availableInEpic004: true,
      },
      {
        id: "ai-copywriter",
        label: "Generador IA de contenido",
        catalogRef: "AI-02",
        relativePath: "/ai/copywriter",
        availableInEpic004: true,
      },
      {
        id: "ai-forecast",
        label: "Predicción y recomendaciones",
        catalogRef: "AI-03",
        relativePath: "/ai/forecast",
        availableInEpic004: true,
      },
    ],
  },
  {
    id: "storefront",
    code: ".06",
    label: "Diseño de tienda",
    defaultRelativePath: "/storefront/editor",
    availableInEpic004: true,
    children: [
      {
        id: "theme-editor",
        label: "Editor visual y temas",
        catalogRef: "#056–#062",
        relativePath: "/storefront/editor",
        availableInEpic004: true,
      },
      {
        id: "storefront-pages-seo",
        label: "Páginas legales y SEO",
        catalogRef: "#059 / #076",
        relativePath: "/storefront/editor?tab=seo",
        availableInEpic004: true,
      },
      {
        id: "storefront-media",
        label: "Banners y multimedia",
        catalogRef: "#061",
        relativePath: "/storefront/media",
        availableInEpic004: true,
      },
      {
        id: "seo-metadata",
        label: "Metadatos y URLs SEO",
        catalogRef: "#077",
        relativePath: "/seo/metadata",
        availableInEpic004: true,
      },
      {
        id: "seo-redirects",
        label: "Redirecciones y sitemap",
        catalogRef: "#078",
        relativePath: "/seo/redirects",
        availableInEpic004: true,
      },
      {
        id: "multichannel-hub",
        label: "Canales y marketplaces",
        catalogRef: "MCH-01",
        relativePath: "/channels",
        availableInEpic004: true,
      },
      {
        id: "multichannel-storefronts",
        label: "Multi-storefront",
        catalogRef: "MCH-02",
        relativePath: "/channels/storefronts",
        availableInEpic004: true,
      },
      {
        id: "multichannel-developers",
        label: "Ecosistema API v1",
        catalogRef: "MCH-03",
        relativePath: "/channels/developers",
        availableInEpic004: true,
      },
    ],
  },
  {
    id: "analytics",
    code: ".07",
    label: "Analítica",
    defaultRelativePath: "/analytics/sales",
    availableInEpic004: true,
    children: [
      {
        id: "analytics-sales",
        label: "Resumen de ventas",
        catalogRef: "#071",
        relativePath: "/analytics/sales",
        availableInEpic004: true,
      },
      {
        id: "analytics-products",
        label: "Reportes de productos",
        catalogRef: "#072",
        relativePath: "/analytics/products",
        availableInEpic004: true,
      },
      {
        id: "analytics-orders",
        label: "Reportes de pedidos",
        catalogRef: "#073",
        relativePath: "/analytics/orders",
        availableInEpic004: true,
      },
      {
        id: "analytics-customers",
        label: "Reportes de clientes",
        catalogRef: "#074",
        relativePath: "/analytics/customers",
        availableInEpic004: true,
      },
      {
        id: "analytics-conversions",
        label: "Análisis de conversiones",
        catalogRef: "#075",
        relativePath: "/analytics/conversions",
        availableInEpic004: true,
      },
    ],
  },
  {
    id: "integrations",
    code: ".08",
    label: "Integraciones",
    defaultRelativePath: "/apps",
    availableInEpic004: false,
    roadmapTag: "Fase 2 · 013",
    children: [
      {
        id: "apps-webhooks",
        label: "Apps y webhooks",
        catalogRef: "#079–#081",
        relativePath: "/apps",
        availableInEpic004: false,
        roadmapTag: "Fase 2 · 013",
      },
    ],
  },
  {
    id: "settings",
    code: ".09",
    label: "Configuración",
    defaultRelativePath: "/settings/general",
    availableInEpic004: true,
    children: [
      {
        id: "settings-general",
        label: "General y fiscal",
        catalogRef: "#063",
        relativePath: "/settings/general",
        availableInEpic004: true,
      },
      {
        id: "settings-payments",
        label: "Métodos de pago",
        catalogRef: "#064",
        relativePath: "/settings/payments",
        availableInEpic004: true,
      },
      {
        id: "settings-shipping",
        label: "Métodos de envío",
        catalogRef: "#065",
        relativePath: "/settings/shipping",
        availableInEpic004: true,
      },
      {
        id: "settings-shipping-zones",
        label: "Zonas de envío",
        catalogRef: "#066",
        relativePath: "/settings/shipping-zones",
        availableInEpic004: true,
      },
      {
        id: "settings-taxes",
        label: "Impuestos",
        catalogRef: "#067",
        relativePath: "/settings/taxes",
        availableInEpic004: true,
      },
      {
        id: "settings-currencies",
        label: "Monedas",
        catalogRef: "#068",
        relativePath: "/settings/currencies",
        availableInEpic004: true,
      },
      {
        id: "settings-languages",
        label: "Idiomas y traducciones",
        catalogRef: "#069",
        relativePath: "/settings/languages",
        availableInEpic004: true,
      },
      {
        id: "settings-domains",
        label: "Dominios personalizados",
        catalogRef: "#070",
        relativePath: "/settings/domains",
        availableInEpic004: true,
      },
      {
        id: "apps-marketplace",
        label: "Marketplace de apps",
        catalogRef: "#079",
        relativePath: "/apps",
        availableInEpic004: true,
      },
      {
        id: "apps-installed",
        label: "Apps instaladas",
        catalogRef: "#080",
        relativePath: "/apps/installed",
        availableInEpic004: true,
      },
      {
        id: "settings-webhooks",
        label: "API y webhooks",
        catalogRef: "#081",
        relativePath: "/settings/webhooks",
        availableInEpic004: true,
      },
      {
        id: "settings-team",
        label: "Miembros del equipo",
        catalogRef: "#082",
        relativePath: "/settings/team",
        availableInEpic004: true,
      },
      {
        id: "settings-roles",
        label: "Roles y permisos",
        catalogRef: "#083",
        relativePath: "/settings/roles",
        availableInEpic004: true,
      },
      {
        id: "settings-invitations",
        label: "Invitaciones y accesos",
        catalogRef: "#084",
        relativePath: "/settings/invitations",
        availableInEpic004: true,
      },
      {
        id: "help-center",
        label: "Centro de ayuda",
        catalogRef: "#089",
        relativePath: "/support",
        availableInEpic004: true,
      },
      {
        id: "support-tickets",
        label: "Solicitudes de soporte",
        catalogRef: "#090",
        relativePath: "/support/tickets",
        availableInEpic004: true,
      },
      {
        id: "account-profile",
        label: "Perfil de usuario",
        catalogRef: "#091",
        relativePath: "/account/profile",
        availableInEpic004: true,
      },
      {
        id: "account-security",
        label: "Seguridad y sesiones",
        catalogRef: "#092",
        relativePath: "/account/security",
        availableInEpic004: true,
      },
    ],
  },
  {
    id: "billing",
    code: ".10",
    label: "Mi suscripción",
    defaultRelativePath: "/billing",
    availableInEpic004: true,
    children: [
      {
        id: "my-plan",
        label: "Mi plan y cupos",
        catalogRef: "#085",
        relativePath: "/billing",
        availableInEpic004: true,
      },
      {
        id: "change-plan",
        label: "Cambiar de plan",
        catalogRef: "#086",
        relativePath: "/billing/plans",
        availableInEpic004: true,
      },
      {
        id: "billing-invoices",
        label: "Historial de facturación",
        catalogRef: "#087",
        relativePath: "/billing/invoices",
        availableInEpic004: true,
      },
      {
        id: "billing-payment-methods",
        label: "Métodos de pago",
        catalogRef: "#088",
        relativePath: "/billing/payment-methods",
        availableInEpic004: true,
      },
    ],
  },
] as const;

export function buildStoreHref(storeSlug: string, relativePath: string): string {
  return `/stores/${storeSlug}${relativePath}`;
}

export function resolveActiveSectionId(
  pathname: string,
  storeSlug: string,
): string {
  const prefix = `/stores/${storeSlug}`;
  const sub = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : "";

  if (
    sub.startsWith("/products") ||
    sub.startsWith("/categories") ||
    sub.startsWith("/brands") ||
    sub.startsWith("/variants") ||
    sub.startsWith("/inventory")
  ) {
    return "catalog";
  }

  if (
    sub.startsWith("/orders") ||
    sub.startsWith("/returns") ||
    sub.startsWith("/b2b") ||
    sub.startsWith("/pos") ||
    sub.startsWith("/logistics")
  ) {
    return "sales";
  }

  if (sub.startsWith("/customers") || sub.startsWith("/reviews")) {
    return "customers";
  }

  if (sub.startsWith("/marketing") || sub.startsWith("/ai")) {
    return "marketing";
  }

  if (
    sub.startsWith("/storefront") ||
    sub.startsWith("/seo") ||
    sub.startsWith("/channels")
  ) {
    return "storefront";
  }

  if (sub.startsWith("/analytics")) {
    return "analytics";
  }

  if (sub.startsWith("/billing")) {
    return "billing";
  }

  if (
    sub.startsWith("/settings") ||
    sub.startsWith("/apps") ||
    sub.startsWith("/support") ||
    sub.startsWith("/account")
  ) {
    return "settings";
  }
  return "general";
}
