export type LegalDocumentSlug =
  | "terms"
  | "privacy"
  | "cookies"
  | "dpa"
  | "acceptable-use";

export interface LegalDocumentSection {
  readonly id: string;
  readonly heading: string;
  readonly paragraphs: readonly string[];
  readonly bullets?: readonly string[];
}

export interface LegalDocumentSpec {
  readonly slug: LegalDocumentSlug;
  readonly catalogCode: string;
  readonly title: string;
  readonly summary: string;
  readonly version: string;
  readonly effectiveDate: string;
  readonly sections: readonly LegalDocumentSection[];
}

export const COMMERCIAL_LEGAL_DOCUMENTS: Record<
  LegalDocumentSlug,
  LegalDocumentSpec
> = {
  terms: {
    slug: "terms",
    catalogCode: "#013",
    title: "Términos y condiciones del servicio SaaS",
    summary:
      "Marco contractual que regula la creación, operación, suscripción y propiedad de datos de los comercios alojados en OBSIDIAN Commerce.",
    version: "v1.0",
    effectiveDate: "14 de diciembre de 2026",
    sections: [
      {
        id: "objeto-alcance",
        heading: "1. Objeto y alcance de la plataforma",
        paragraphs: [
          "OBSIDIAN Commerce provee una infraestructura tecnológica Software-as-a-Service (SaaS) multi-tenant que permite a personas naturales, estudios independientes y sociedades mercantiles configurar, publicar y operar tiendas de comercio electrónico.",
          "Cada comercio opera en un entorno lógico aislado identificado por su propio identificador de tienda, conservando plena autonomía sobre su catálogo, precios, políticas de envío y relación directa con sus compradores finales.",
        ],
      },
      {
        id: "titularidad-datos",
        heading: "2. Propiedad intelectual y titularidad de los datos",
        paragraphs: [
          "El comerciante conserva el 100% de la titularidad sobre sus marcas, fotografías de producto, textos editoriales, registros de clientes e historial transaccional.",
          "En caso de cambio a un plan inferior o cancelación a fin de ciclo, OBSIDIAN aplica una política estricta de preservación no destructiva: ningún producto ni comprobante histórico es eliminado automáticamente por reducción de nivel comercial.",
        ],
      },
      {
        id: "planes-facturacion",
        heading: "3. Planes comerciales, prueba gratuita y facturación en USD",
        paragraphs: [
          "La plataforma ofrece niveles Free (US$ 0.00), Starter (US$ 19.00/mes), Professional (US$ 49.00/mes) y Enterprise (US$ 149.00/mes), con opción de ciclo anual con 20% de descuento y una prueba gratuita única de 14 días sin requerir tarjeta de crédito.",
          "OBSIDIAN cobra 0.00% de comisión propia por transacción sobre las ventas del comercio. Únicamente aplican las tarifas directas del procesador de pago vinculado por el comerciante (Stripe, Mercado Pago o entidad bancaria).",
        ],
        bullets: [
          "Las cancelaciones programadas respetan la totalidad de los días ya pagados del ciclo vigente.",
          "Ante un cobro recurrente fallido se habilita una ventana de gracia operativa de 7 días corridos antes de ajustar límites al nivel Free.",
        ],
      },
      {
        id: "responsabilidad-comercio",
        heading: "4. Obligaciones del comercio frente a sus compradores",
        paragraphs: [
          "El comerciante actúa como vendedor directo y responsable fiscal frente a los compradores de su tienda pública, obligándose a publicar políticas veraces de despacho, garantía, devolución e impuestos aplicables en su jurisdicción.",
        ],
      },
    ],
  },
  privacy: {
    slug: "privacy",
    catalogCode: "#014",
    title: "Política de privacidad y protección de datos",
    summary:
      "Principios de minimización, cifrado, aislamiento multi-tenant y derechos de titulares sobre datos personales tratados en la plataforma.",
    version: "v1.0",
    effectiveDate: "14 de diciembre de 2026",
    sections: [
      {
        id: "roles-tratamiento",
        heading: "1. Roles en el tratamiento de datos personales",
        paragraphs: [
          "Respecto a los datos de cuenta y facturación del comerciante titular y su equipo, OBSIDIAN actúa como Responsable del Tratamiento.",
          "Respecto a los datos de compradores finales recolectados en cada tienda pública (/s/{storeSlug}), el comerciante titular actúa como Responsable y OBSIDIAN opera exclusivamente como Encargado tecnológico bajo aislamiento estricto por tienda.",
        ],
      },
      {
        id: "seguridad-credenciales",
        heading: "2. Seguridad criptográfica y bóveda de pagos",
        paragraphs: [
          "Las contraseñas se almacenan únicamente mediante derivación criptográfica scrypt con sal aleatoria única. Las sesiones activas emplean tokens opacos en cookies HttpOnly con capacidad de revocación remota inmediata.",
          "OBSIDIAN jamás almacena números completos de tarjeta (PAN) ni códigos de seguridad (CVV). Toda instrumentación de pago se delega mediante tokens opacos emitidos por pasarelas certificadas PCI-DSS Nivel 1.",
        ],
      },
      {
        id: "derechos-arco",
        heading: "3. Derechos de acceso, rectificación, portabilidad y supresión",
        paragraphs: [
          "Los titulares de cuenta en Latinoamérica, Europa y Estados Unidos pueden solicitar en cualquier momento la exportación estructurada, rectificación o baja definitiva de sus datos personales a través del canal oficial de privacidad en /contact.",
        ],
      },
    ],
  },
  cookies: {
    slug: "cookies",
    catalogCode: "#015",
    title: "Política de cookies y almacenamiento técnico",
    summary:
      "Inventario transparente de cookies estrictamente necesarias para autenticación segura, carrito aislado por tienda y preferencias visuales.",
    version: "v1.0",
    effectiveDate: "14 de diciembre de 2026",
    sections: [
      {
        id: "cookies-esenciales",
        heading: "1. Cookies estrictamente necesarias (Sin rastreo publicitario)",
        paragraphs: [
          "OBSIDIAN Commerce no inyecta píxeles publicitarios de terceros ni comercializa perfiles de navegación en su panel administrativo ni en su sitio comercial.",
          "Utilizamos únicamente almacenamiento técnico indispensable para sostener la sesión autenticada y la integridad transaccional del carrito.",
        ],
        bullets: [
          "obsidian_session (Cookie HttpOnly, SameSite=Lax): mantiene la sesión autenticada del comerciante y protege contra lectura por scripts XSS.",
          "obsidian_buyer_session_{storeSlug} (Cookie HttpOnly aislada): autentica al comprador únicamente dentro de la tienda específica donde inició sesión.",
          "obsidian_visual_mode (localStorage): recuerda la atmósfera elegida (Split Estándar, Oscuro Completo o Protector de Vista sin luz azul).",
          "obsidian_cart_{storeSlug} (localStorage aislado por comercio): conserva las piezas del carrito del comprador sin mezclar ítems entre distintas tiendas.",
        ],
      },
      {
        id: "control-navegador",
        heading: "2. Gestión y limpieza desde el navegador",
        paragraphs: [
          "El usuario puede revocar sesiones activas desde la pantalla Seguridad y sesiones (#092) de su panel o eliminar el almacenamiento local desde las preferencias de su navegador en cualquier momento.",
        ],
      },
    ],
  },
  "acceptable-use": {
    slug: "acceptable-use",
    catalogCode: "#017",
    title: "Política de uso aceptable y prevención de fraude",
    summary:
      "Reglas de integridad comercial, categorías restringidas y resguardo técnico contra abuso de infraestructura o fraude transaccional.",
    version: "v1.0",
    effectiveDate: "14 de diciembre de 2026",
    sections: [
      {
        id: "bienes-prohibidos",
        heading: "1. Productos, servicios y actividades no permitidas",
        paragraphs: [
          "Para proteger la reputación de las pasarelas financieras conectadas y a los consumidores finales, queda prohibido utilizar tiendas alojadas en OBSIDIAN para comercializar bienes ilícitos, falsificaciones de marca registrada, software malicioso, esquemas piramidales o documentos falsificados.",
        ],
      },
      {
        id: "integridad-tecnica",
        heading: "2. Uso legítimo de recursos y APIs",
        paragraphs: [
          "No está permitido ejecutar pruebas de denegación de servicio, intentar eludir los controles de aislamiento multi-tenant, automatizar envíos masivos no solicitados (spam) ni manipular webhooks de confirmación de pago.",
        ],
      },
      {
        id: "medidas-auditoria",
        heading: "3. Suspensión preventiva auditada",
        paragraphs: [
          "Ante evidencia verificable de fraude transaccional o incumplimiento grave de esta política, el equipo de gobierno de la plataforma podrá suspender preventivamente la visibilidad pública del comercio afectado, dejando registro inmutable del motivo y notificando al titular para su descargo.",
        ],
      },
    ],
  },
  dpa: {
    slug: "dpa",
    catalogCode: "#016",
    title: "Acuerdo de tratamiento de datos personales (DPA Internacional)",
    summary:
      "Contrato regulatorio entre el Comerciante (Responsable) y OBSIDIAN Commerce (Encargado) para cumplimiento en Latinoamérica, LGPD, RGPD y comercio transfronterizo.",
    version: "v1.0",
    effectiveDate: "14 de diciembre de 2026",
    sections: [
      {
        id: "alcance-encargo",
        heading: "1. Objeto del encargo y aislamiento por comercio",
        paragraphs: [
          "El presente Acuerdo de Tratamiento de Datos (Data Processing Addendum) regula el procesamiento tecnológico que OBSIDIAN realiza por cuenta exclusiva del Comerciante sobre los datos personales de sus compradores, pedidos y direcciones de entrega.",
          "Toda fila operativa persiste vinculada de forma innegociable al identificador único store_id del comercio, impidiendo cualquier mezcla, perfilamiento cruzado o cesión comercial entre tiendas distintas.",
        ],
      },
      {
        id: "medidas-tecnicas",
        heading: "2. Medidas técnicas y criptográficas obligatorias",
        paragraphs: [
          "OBSIDIAN aplica cifrado en tránsito TLS 1.3, derivación de credenciales mediante scrypt, sesiones opacas hasheadas con SHA-256, tokenización externa PCI-DSS para instrumentos de pago y bitácora inmutable audit_logs con redacción automática de campos sensibles.",
        ],
        bullets: [
          "Notificación documentada ante cualquier incidente de seguridad relevante dentro de las 48 horas siguientes a su confirmación.",
          "Asistencia técnica para atender solicitudes de acceso, rectificación o eliminación presentadas por compradores del comercio.",
        ],
      },
      {
        id: "subencargados-retencion",
        heading: "3. Subencargados de infraestructura y restitución de datos",
        paragraphs: [
          "Los subencargados autorizados se limitan a proveedores certificados de alojamiento de base de datos, red de entrega TLS/SSL y pasarelas financieras activadas expresamente por el Comerciante.",
          "Al término de la suscripción, el Comerciante dispone de herramientas de exportación CSV estructurada para recuperar su catálogo e historial antes de solicitar el borrado definitivo de su instancia.",
        ],
      },
    ],
  },
};

export const COMMERCIAL_LEGAL_LIST: readonly LegalDocumentSpec[] = [
  COMMERCIAL_LEGAL_DOCUMENTS.terms,
  COMMERCIAL_LEGAL_DOCUMENTS.privacy,
  COMMERCIAL_LEGAL_DOCUMENTS.cookies,
  COMMERCIAL_LEGAL_DOCUMENTS.dpa,
  COMMERCIAL_LEGAL_DOCUMENTS["acceptable-use"],
];
