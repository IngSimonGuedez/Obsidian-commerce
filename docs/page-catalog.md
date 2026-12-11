# Catálogo Maestro de las 138 Páginas y Rutas Funcionales
> **Propósito:** Inventario oficial de alcance funcional del Ecommerce SaaS, mapeado a plantillas reutilizables, fases de lanzamiento y épicas SDD en [`specs/`](../specs/).

---

## Resumen Ejecutivo de Alcance por Entorno y Fase

> **Nota arquitectónica clave:** 138 páginas funcionales **no** equivalen a 138 diseños aislados. Mediante layouts compartidos, vistas parametrizadas por filtros (ej. estados de pedido) y formularios unificados (crear/editar), la **Fase 1 (MVP Comercial)** cubre **55 páginas lógicas** construyendo aproximadamente **38 interfaces únicas reutilizables**.

| Bloque / Entorno | Total Páginas | Fase 1 (MVP Comercial) | Fase 2 (Profesional) | Épicas SDD Asociadas |
|------------------|--------------:|-----------------------:|---------------------:|----------------------|
| **01. Sitio Público Comercial SaaS** | 17 | 10 | 7 | `002` (MVP) · `009`/`012` (Expansión) |
| **02. Autenticación y Onboarding** | 10 | 7 | 3 | `003` (MVP) · `013` (2FA/Equipos avanzados) |
| **03. Panel del Comerciante** | 66 | 24 | 42 | `004`, `005`, `006`, `007`, `008` (MVP) · `010`–`013` (Fase 2) |
| **04. Tienda Pública del Comprador** | 22 | 15 | 7 | `006`, `007` (MVP) · `010`, `012` (Fase 2) |
| **05. Superadministrador SaaS** | 23 | 9 | 14 | `009` (MVP) · `011`, `013` (Fase 2) |
| **TOTAL PLATAFORMA CORE** | **138** | **65 rutas *(~48 pantallas únicas)*** | **73 rutas** | **`001` a `013`** *(+ `014`–`018` en Fase 3)* |

---

## 1. Sitio Público Comercial del SaaS (17 páginas)

*Entorno orientado a presentar, demostrar y vender suscripciones de la plataforma.*

### 1.1 Páginas Comerciales (1–12)

| N.º | Página | Qué debe incluir | Ruta Lógica Sugerida | Fase | Épica SDD |
|----:|--------|------------------|----------------------|------|-----------|
| 001 | Inicio | Presentación, beneficios, demostración y CTA | `/` | Fase 1 (MVP) | `002-commercial-website` |
| 002 | Funcionalidades | Todos los módulos de la plataforma | `/features` | Fase 1 (MVP) | `002-commercial-website` |
| 003 | Cómo funciona | Proceso paso a paso para crear una tienda | `/how-it-works` | Fase 1 (MVP) | `002-commercial-website` |
| 004 | Plantillas | Galería de diseños disponibles para tiendas | `/templates` | Fase 2 | `012-internationalization-and-domains` |
| 005 | Precios | Planes mensuales y anuales (`Free`, `Starter`, `Pro`, `Enterprise`) | `/pricing` | Fase 1 (MVP) | `002-commercial-website` |
| 006 | Comparativa | Matriz detallada de diferencias y límites entre planes | `/pricing/compare` | Fase 2 | `002-commercial-website` *(sección integrada en `/pricing` en MVP)* |
| 007 | Casos de éxito | Tiendas y negocios reales que utilizan el SaaS | `/customers` | Fase 2 | `011-analytics-and-reports` *(CMS)* |
| 008 | Integraciones | Pasarelas LATAM/globales, envíos, marketing y apps | `/integrations` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 009 | Recursos / Blog | Artículos, guías de comercio y novedades | `/blog` | Fase 2 | `009-superadmin-control-center` *(CMS)* |
| 010 | Contacto | Formulario comercial y canales de atención | `/contact` | Fase 1 (MVP) | `002-commercial-website` |
| 011 | Preguntas frecuentes | FAQ comercial sobre planes, cobros y alcance | `/faq` | Fase 1 (MVP) | `002-commercial-website` |
| 012 | Solicitar demostración | Agenda o formulario de demostración comercial | `/demo` | Fase 2 | `002-commercial-website` |

### 1.2 Páginas Legales del SaaS (13–17)

*Reutilizan una única plantilla de documento legal versionado (`LegalDocumentLayout`).*

| N.º | Página | Qué debe incluir | Ruta Lógica Sugerida | Fase | Épica SDD |
|----:|--------|------------------|----------------------|------|-----------|
| 013 | Términos y condiciones | Contrato de servicio SaaS para comerciantes | `/legal/terms` | Fase 1 (MVP) | `002-commercial-website` |
| 014 | Política de privacidad | Tratamiento de datos personales de usuarios SaaS | `/legal/privacy` | Fase 1 (MVP) | `002-commercial-website` |
| 015 | Política de cookies | Declaración y preferencias de cookies | `/legal/cookies` | Fase 1 (MVP) | `002-commercial-website` |
| 016 | Acuerdo de tratamiento de datos | DPA para cumplimiento internacional de privacidad | `/legal/dpa` | Fase 2 | `012-internationalization-and-domains` |
| 017 | Política de uso aceptable | Productos prohibidos y reglas antifraude en tiendas | `/legal/acceptable-use` | Fase 1 (MVP) | `002-commercial-website` |

---

## 2. Autenticación, Acceso y Onboarding (10 páginas)

*Ciclo completo de identidad del comerciante, acceso multi-tienda y configuración guiada inicial.*

| N.º | Página | Propósito Clave | Ruta Lógica Sugerida | Fase | Épica SDD |
|----:|--------|-----------------|----------------------|------|-----------|
| 018 | Iniciar sesión | Acceso con email y contraseña + protección rate-limit | `/auth/login` | Fase 1 (MVP) | `003-auth-and-onboarding` |
| 019 | Crear cuenta | Registro inicial de comerciante en la plataforma | `/auth/register` | Fase 1 (MVP) | `003-auth-and-onboarding` |
| 020 | Verificar correo electrónico | Confirmación de email por token/código | `/auth/verify-email` | Fase 1 (MVP) | `003-auth-and-onboarding` |
| 021 | Recuperar contraseña | Solicitud de enlace seguro de recuperación | `/auth/forgot-password` | Fase 1 (MVP) | `003-auth-and-onboarding` |
| 022 | Restablecer contraseña | Definición de nueva contraseña con token válido | `/auth/reset-password` | Fase 1 (MVP) | `003-auth-and-onboarding` |
| 023 | Verificación de dos factores | Segundo factor TOTP / código de respaldo | `/auth/two-factor` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 024 | Invitación de miembros al equipo | Flujo de envío/estado de invitación a colaboradores | `/auth/team-invite` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 025 | Aceptar invitación | Alta o vinculación de colaborador invitado a una tienda | `/auth/accept-invite` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 026 | Seleccionar o crear una tienda | Selector multi-tienda para cuentas con ≥1 comercio | `/stores` | Fase 1 (MVP) | `003-auth-and-onboarding` |
| 027 | Onboarding inicial | Wizard guiado: empresa, tienda, país, moneda, rubro, tipo de productos, diseño inicial, pagos y envíos | `/onboarding` | Fase 1 (MVP) | `003-auth-and-onboarding` |

---

## 3. Panel del Propietario de la Tienda — Merchant Admin (66 páginas)

*Todas las rutas operan bajo el contexto aislado `/stores/{storeSlug}/...`.*

### A. Dashboard (28–30)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 028 | Panel principal | Ventas totales, ingresos netos, pedidos pendientes, top productos, clientes nuevos, conversión, gráficas y comparativa | `/dashboard` | Fase 1 (MVP) | `004-merchant-core-and-settings` |
| 029 | Notificaciones | Alertas de nuevos pedidos, stock bajo y avisos de cuenta | `/notifications` | Fase 1 (MVP) | `004-merchant-core-and-settings` |
| 030 | Actividad reciente | Bitácora cronológica de eventos operativos del comercio | `/activity` | Fase 2 | `013-apps-webhooks-and-rbac` |

### B. Productos y Catálogo (31–38)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 031 | Listado de productos | Tabla filtrable por estado, categoría, stock y búsqueda | `/products` | Fase 1 (MVP) | `005-catalog-and-inventory` |
| 032 | Crear producto | Alta de producto físico/digital, imágenes, precio, descuento, SKU *(comparte `ProductEditorForm` con #033)* | `/products/new` | Fase 1 (MVP) | `005-catalog-and-inventory` |
| 033 | Editar producto | Edición completa de producto existente *(misma vista que #032)* | `/products/[productId]` | Fase 1 (MVP) | `005-catalog-and-inventory` |
| 034 | Categorías | Árbol y ordenamiento de categorías de la tienda | `/categories` | Fase 1 (MVP) | `005-catalog-and-inventory` |
| 035 | Marcas | Gestión de marcas/fabricantes del catálogo | `/brands` | Fase 2 | `005-catalog-and-inventory` *(campo base en MVP, CRUD dedicado en Fase 2)* |
| 036 | Variantes y atributos | Tallas, colores, opciones combinadas, precios y SKUs por variante | `/attributes` | Fase 1 (MVP) | `005-catalog-and-inventory` |
| 037 | Inventario | Control de existencias, alertas de agotamiento y ajuste rápido | `/inventory` | Fase 1 (MVP) | `005-catalog-and-inventory` |
| 038 | Importar y exportar productos | Carga y descarga masiva por CSV/XLSX con validación | `/products/import-export` | Fase 2 | `011-analytics-and-reports` |

### C. Gestión de Pedidos (39–45)

*Nota: Las páginas #039, #041, #042 y #043 comparten la misma interfaz `OrderListTable` con pestañas de estado prefiltradas.*

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 039 | Todos los pedidos | Listado maestro con filtros por estado, pago, fecha y cliente | `/orders` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 040 | Detalles del pedido | Líneas compradas, cliente, pago, envío, historial y cambio de estado | `/orders/[orderId]` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 041 | Pedidos pendientes | Vista filtrada de pedidos por preparar/confirmar *(comparte vista con #039)* | `/orders?status=pending` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 042 | Pedidos enviados | Vista filtrada de pedidos despachados/entregados *(comparte vista con #039)* | `/orders?status=shipped` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 043 | Pedidos cancelados | Vista filtrada de pedidos anulados *(comparte vista con #039)* | `/orders?status=cancelled` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 044 | Devoluciones y reembolsos | Solicitudes de devolución, aprobación y reverso de pago/stock | `/returns` | Fase 2 | `010-marketing-and-promotions` *(reembolso manual simple incluido en #040 en MVP)* |
| 045 | Facturas y comprobantes | Comprobantes descargables de venta generados por pedido | `/invoices` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |

### D. Clientes y Relaciones Comerciales (46–49)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 046 | Directorio de clientes | Listado de compradores con total gastado y número de pedidos | `/customers` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 047 | Perfil del cliente | Ficha individual, direcciones e historial de compras en la tienda | `/customers/[customerId]` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 048 | Segmentos de clientes | Agrupación dinámica (VIP, recurrentes, inactivos, ubicación) | `/customers/segments` | Fase 2 | `010-marketing-and-promotions` |
| 049 | Reseñas y valoraciones | Moderación de opiniones verificadas de productos | `/reviews` | Fase 2 | `010-marketing-and-promotions` |

### E. Marketing y Promociones (50–55)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 050 | Centro de marketing | Resumen de rendimiento promocional y accesos rápidos | `/marketing` | Fase 2 | `010-marketing-and-promotions` |
| 051 | Cupones de descuento | Códigos promocionales (% o monto fijo, vigencia, usos) | `/marketing/coupons` | Fase 2 | `010-marketing-and-promotions` |
| 052 | Promociones | Reglas automáticas (2x1, envío gratis desde monto X, descuentos por colección) | `/marketing/promotions` | Fase 2 | `010-marketing-and-promotions` |
| 053 | Recuperación de carritos abandonados | Listado y recordatorios automáticos de checkouts inconclusos | `/marketing/abandoned-carts` | Fase 2 | `010-marketing-and-promotions` |
| 054 | Campañas y comunicaciones | Envíos por email/notificación a clientes suscritos | `/marketing/campaigns` | Fase 2 | `010-marketing-and-promotions` |
| 055 | Programa de fidelización | Reglas de puntos y recompensas para recompra | `/marketing/loyalty` | Fase 2 | `010-marketing-and-promotions` |

### F. Diseño de la Tienda (56–62)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 056 | Editor visual de la tienda | Configurador de secciones de portada y bloques sin código | `/storefront/editor` | Fase 1 (MVP básico) | `006-storefront-and-theme-editor` |
| 057 | Temas y plantillas | Selección y activación de plantilla visual del comercio | `/storefront/themes` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 058 | Personalización de colores y tipografía | Tokens de marca, logo, favicon, paleta y fuentes | `/storefront/branding` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 059 | Gestión de páginas | Edición de páginas informativas y legales de la tienda | `/storefront/pages` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 060 | Menús y navegación | Configuración de enlaces en cabecera y pie de página | `/storefront/navigation` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 061 | Banners y contenido multimedia | Gestión de sliders promocionales y biblioteca de medios | `/storefront/media` | Fase 2 | `012-internationalization-and-domains` *(banner hero básico incluido en #056 en MVP)* |
| 062 | Vista previa y publicación | Previsualización desktop/móvil y publicación de cambios | `/storefront/preview` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |

### G. Configuración Comercial (63–70)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 063 | Configuración general | Datos comerciales, contacto, dirección fiscal y zona horaria | `/settings/general` | Fase 1 (MVP) | `004-merchant-core-and-settings` |
| 064 | Métodos de pago | Conexión de pasarelas (LATAM/global) y pagos manuales | `/settings/payments` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 065 | Métodos de envío | Tarifas planas, envío gratis y retiro en local | `/settings/shipping` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 066 | Zonas de envío | Cobertura geográfica por país, estado/provincia o código postal | `/settings/shipping-zones` | Fase 2 | `012-internationalization-and-domains` *(zona nacional base incluida en #065 en MVP)* |
| 067 | Impuestos | Configuración de tasa impositiva (IVA/IGV/ITBMS) e inclusión en precio | `/settings/taxes` | Fase 1 (MVP) | `004-merchant-core-and-settings` |
| 068 | Monedas | Moneda principal en MVP; multimoneda y conversión en Fase 2 | `/settings/currencies` | Fase 2 *(moneda base en #063 MVP)* | `012-internationalization-and-domains` |
| 069 | Idiomas y traducciones | Idiomas publicados en tienda y traducciones de catálogo | `/settings/languages` | Fase 2 | `012-internationalization-and-domains` |
| 070 | Dominios personalizados | Subdominio gratuito en MVP + conexión DNS/SSL propio en Fase 2 | `/settings/domains` | Fase 2 | `012-internationalization-and-domains` |

### H. Analítica y Reportes (71–75)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 071 | Resumen de ventas | Evolución de ingresos brutos, netos, ticket promedio y descuentos | `/analytics/sales` | Fase 2 | `011-analytics-and-reports` |
| 072 | Reportes de productos | Rotación, margen y productos sin movimiento | `/analytics/products` | Fase 2 | `011-analytics-and-reports` |
| 073 | Reportes de pedidos | Tiempos de cumplimiento, cancelaciones y métodos de pago | `/analytics/orders` | Fase 2 | `011-analytics-and-reports` |
| 074 | Reportes de clientes | Recurrencia, LTV y adquisición de nuevos compradores | `/analytics/customers` | Fase 2 | `011-analytics-and-reports` |
| 075 | Análisis de conversiones | Embudo visitas → carrito → inicio checkout → compra pagada | `/analytics/conversions` | Fase 2 | `011-analytics-and-reports` |

### I. SEO y Posicionamiento (76–78)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 076 | Configuración SEO | Título global, descripción meta, Open Graph e indexación + `sitemap.xml` automático | `/seo` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 077 | Metadatos y URLs | Plantillas de slugs limpios y metadatos por producto/categoría | `/seo/metadata` | Fase 2 | `012-internationalization-and-domains` |
| 078 | Redirecciones y sitemap | Reglas 301/302 ante cambios de URLs y estado del sitemap | `/seo/redirects` | Fase 2 | `012-internationalization-and-domains` |

### J. Aplicaciones e Integraciones (79–81)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 079 | Marketplace de aplicaciones | Catálogo de plugins oficiales y de terceros | `/apps` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 080 | Mis aplicaciones e integraciones | Gestión de integraciones conectadas (píxeles, analítica, ERP) | `/apps/installed` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 081 | API y webhooks | Credenciales API privadas y suscripción a eventos de tienda | `/settings/webhooks` | Fase 2 | `013-apps-webhooks-and-rbac` |

### K. Equipo y Permisos (82–84)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 082 | Miembros del equipo | Listado de usuarios con acceso a la tienda | `/settings/team` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 083 | Roles y permisos | Matriz granular de permisos por módulo | `/settings/roles` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 084 | Invitaciones y accesos | Gestión de invitaciones pendientes y revocación | `/settings/invitations` | Fase 2 | `013-apps-webhooks-and-rbac` |

### L. Suscripción y Facturación del Cliente SaaS (85–88)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 085 | Mi plan | Plan actual, consumo de límites (productos/ventas) y fecha de renovación | `/billing` | Fase 1 (MVP) | `008-saas-subscriptions-and-billing` |
| 086 | Cambiar de plan | Upgrade/downgrade entre planes mensuales y anuales | `/billing/plans` | Fase 1 (MVP) | `008-saas-subscriptions-and-billing` |
| 087 | Historial de facturación | Facturas emitidas por la plataforma SaaS al comerciante | `/billing/invoices` | Fase 1 (MVP) | `008-saas-subscriptions-and-billing` |
| 088 | Métodos de pago de la suscripción | Tarjetas o medios registrados para el cobro recurrente | `/billing/payment-methods` | Fase 1 (MVP) | `008-saas-subscriptions-and-billing` |

### M. Soporte (89–90)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 089 | Centro de ayuda | Base de conocimientos y guías rápidas dentro del panel | `/support` | Fase 2 | `011-analytics-and-reports` |
| 090 | Mis solicitudes de soporte | Creación y seguimiento de tickets con el equipo del SaaS | `/support/tickets` | Fase 1 (MVP) | `004-merchant-core-and-settings` |

### N. Seguridad y Cuenta del Usuario (91–93)

| N.º | Página | Alcance Funcional | Ruta Lógica | Fase | Épica SDD |
|----:|--------|-------------------|-------------|------|-----------|
| 091 | Perfil de usuario | Nombre, correo, avatar e idioma del panel del comerciante | `/account/profile` | Fase 1 (MVP) | `004-merchant-core-and-settings` |
| 092 | Seguridad y sesiones | Cambio de contraseña, cierre de sesiones activas *(+ 2FA en Fase 2)* | `/account/security` | Fase 1 (MVP) | `004-merchant-core-and-settings` |
| 093 | Preferencias y notificaciones | Canales de aviso por email y dentro de la aplicación | `/account/preferences` | Fase 2 | `004-merchant-core-and-settings` |

---

## 4. Tienda Pública de cada Cliente — Storefront (22 páginas)

*Renderizadas dinámicamente bajo `{storeSlug}.plataforma.com` (y dominios personalizados en Fase 2) usando el motor de plantillas.*

| N.º | Página | Propósito en la Experiencia de Compra | Ruta en Tienda | Fase | Épica SDD |
|----:|--------|---------------------------------------|----------------|------|-----------|
| 094 | Inicio de la tienda | Portada dinámica con hero, categorías y productos destacados | `/` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 095 | Catálogo general | Listado paginado con filtros de precio, orden y disponibilidad | `/products` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 096 | Categorías | Vista de colección/categoría *(reutiliza plantilla de catálogo #095)* | `/collections/[slug]` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 097 | Resultados de búsqueda | Buscador instantáneo de catálogo *(reutiliza grilla de #095)* | `/search` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 098 | Detalle del producto | Galería, selector de variantes, precio, stock y botón agregar al carrito | `/products/[slug]` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 099 | Favoritos | Lista de deseos guardada por el comprador | `/wishlist` | Fase 2 | `010-marketing-and-promotions` |
| 100 | Carrito de compras | Resumen de ítems, cantidades, subtotal y paso a checkout | `/cart` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 101 | Checkout | Datos de comprador, dirección, método de envío y pago seguro | `/checkout` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 102 | Confirmación de compra | Resumen de orden creada, número de seguimiento e instrucciones | `/checkout/thank-you/[orderNumber]` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 103 | Registro del comprador | Creación opcional de cuenta de cliente en esa tienda | `/account/register` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 104 | Login del comprador | Inicio de sesión de comprador recurrente en esa tienda | `/account/login` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 105 | Recuperación de contraseña | Restablecimiento de clave de cuenta de comprador | `/account/forgot-password` | Fase 2 | `007-checkout-orders-and-customers` |
| 106 | Perfil del comprador | Datos personales del comprador | `/account` | Fase 2 | `010-marketing-and-promotions` |
| 107 | Mis pedidos | Historial de compras realizadas por el comprador en la tienda | `/account/orders` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 108 | Detalles y seguimiento del pedido | Estado actual de preparación/envío y detalle del pedido | `/account/orders/[orderNumber]` | Fase 1 (MVP) | `007-checkout-orders-and-customers` |
| 109 | Direcciones guardadas | Libreta de direcciones de entrega del comprador | `/account/addresses` | Fase 2 | `010-marketing-and-promotions` |
| 110 | Contacto de la tienda | Formulario y datos de atención propios del comercio | `/contact` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 111 | Sobre nosotros | Historia e identidad del comercio *(usa plantilla CMS `StorePage`)* | `/pages/about` | Fase 2 | `006-storefront-and-theme-editor` |
| 112 | Preguntas frecuentes | FAQ propio del comercio *(usa plantilla CMS `StorePage`)* | `/pages/faq` | Fase 2 | `006-storefront-and-theme-editor` |
| 113 | Políticas de envío y devoluciones | Condiciones logísticas y de cambios del comercio *(`StorePage`)* | `/policies/shipping-returns` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 114 | Política de privacidad | Aviso de privacidad del comercio hacia sus compradores *(`StorePage`)* | `/policies/privacy` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |
| 115 | Términos y condiciones | Condiciones de venta del comercio *(`StorePage`)* | `/policies/terms` | Fase 1 (MVP) | `006-storefront-and-theme-editor` |

---

## 5. Panel de Superadministrador SaaS (23 páginas)

*Centro de gobierno global del dueño del SaaS para operar el negocio sin ingresar manualmente a bases de datos ni tiendas individuales.*

| N.º | Página | Función de Gobierno SaaS | Ruta Lógica | Fase | Épica SDD |
|----:|--------|--------------------------|-------------|------|-----------|
| 116 | Dashboard global | MRR, ARR, tiendas activas, nuevas altas, churn y GMV procesado | `/admin/dashboard` | Fase 1 (MVP) | `009-superadmin-control-center` |
| 117 | Usuarios registrados | Directorio global de cuentas registradas y estado de acceso | `/admin/users` | Fase 1 (MVP) | `009-superadmin-control-center` |
| 118 | Comercios / tiendas | Listado de todas las tiendas, plan activo, estado (activa/suspendida) | `/admin/stores` | Fase 1 (MVP) | `009-superadmin-control-center` |
| 119 | Detalle de tienda | Métricas resumidas, suscripción, dominio y acciones administrativas sobre un comercio | `/admin/stores/[storeId]` | Fase 1 (MVP) | `009-superadmin-control-center` |
| 120 | Suscripciones | Suscripciones activas, en período de gracia, impagas y canceladas | `/admin/subscriptions` | Fase 1 (MVP) | `009-superadmin-control-center` |
| 121 | Planes comerciales | Crear/editar planes (`Free`, `Starter`, `Pro`, `Enterprise`), precios y límites | `/admin/plans` | Fase 1 (MVP) | `009-superadmin-control-center` |
| 122 | Facturación global | Ingresos recurrentes consolidados y facturas SaaS emitidas | `/admin/billing` | Fase 1 (MVP) | `009-superadmin-control-center` |
| 123 | Transacciones | Historial detallado de intentos de cobro, fallos y webhooks de pago | `/admin/transactions` | Fase 2 | `011-analytics-and-reports` |
| 124 | Cupones SaaS | Descuentos comerciales para adquisición de suscripciones | `/admin/coupons` | Fase 2 | `010-marketing-and-promotions` |
| 125 | Pruebas gratuitas | Configuración y extensión de períodos *trial* | `/admin/trials` | Fase 2 *(días trial base en #121 MVP)* | `009-superadmin-control-center` |
| 126 | Aplicaciones | Aprobación y gestión del catálogo global de integraciones | `/admin/apps` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 127 | Plantillas globales | Publicación y activación de temas oficiales por plan | `/admin/themes` | Fase 2 *(seed inicial en MVP)* | `012-internationalization-and-domains` |
| 128 | Personal y administradores | Cuentas del equipo interno operador del SaaS | `/admin/staff` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 129 | Roles y permisos | Control de acceso interno (`Superadmin`, `Support`, `Billing`) | `/admin/roles` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 130 | Tickets de soporte | Bandeja centralizada de atención a comerciantes | `/admin/support` | Fase 1 (MVP) | `009-superadmin-control-center` |
| 131 | Anuncios globales | Banners o avisos informativos dentro del panel de comerciantes | `/admin/announcements` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 132 | CMS de la plataforma | Gestión de blog, casos de éxito y textos del sitio comercial | `/admin/cms` | Fase 2 | `011-analytics-and-reports` |
| 133 | Configuración global | Parámetros maestros de plataforma, mantenimiento y límites | `/admin/settings` | Fase 1 (MVP) | `009-superadmin-control-center` |
| 134 | Pasarelas y proveedores | Configuración de proveedores globales de cobro, correo y almacenamiento | `/admin/providers` | Fase 2 | `012-internationalization-and-domains` |
| 135 | Registros y auditoría | Trazabilidad inmutable de acciones críticas de plataforma | `/admin/audit-logs` | Fase 2 *(registro activo en BD desde `001` MVP)* | `013-apps-webhooks-and-rbac` |
| 136 | Seguridad y accesos | Sesiones administrativas, alertas de abuso e IPs bloqueadas | `/admin/security` | Fase 2 | `013-apps-webhooks-and-rbac` |
| 137 | Informes financieros | Reportes de MRR neto, expansión, contracción, LTV/Churn SaaS | `/admin/finance-reports` | Fase 2 | `011-analytics-and-reports` |
| 138 | Estado de la plataforma | Monitoreo de salud de servicios, colas y pasarelas | `/admin/system-status` | Fase 2 | `013-apps-webhooks-and-rbac` |

---

## 6. Módulos Diferenciadores para Competencia Internacional (Fase 3)

*Funcionalidades de expansión empresarial planificadas una vez consolidada la plataforma core (Épicas `014` a `018`):*

| Suite Internacional | Capacidades Clave | Épica SDD Asignada |
|---------------------|-------------------|--------------------|
| **A. Comercio B2B y Mayoristas** | Listas de precios mayoristas, portal de cotizaciones (RFQ), descuentos por volumen, cuentas corporativas y flujos de aprobación de pedidos | `014-b2b-wholesale` |
| **B. Punto de Venta (POS)** | Interfaz de caja presencial rápida, apertura/cierre de turnos, sucursales físicas y sincronización de stock en tiempo real | `015-pos-and-branches` |
| **C. Logística Avanzada** | Integración directa con transportistas, generación de guías/etiquetas, portales de devolución autoservicio y multi-almacén | `016-advanced-logistics` |
| **D. Automatización** | Motor visual de flujos por eventos (emails transaccionales avanzados, reactivación, alertas operativas y webhooks condicionales) | `013` (base) → `018` (avanzado) |
| **E. Inteligencia Artificial** | Generación asistida de fichas SEO y descripciones, edición/fondos de fotos de producto, asistente de onboarding y predicción de demanda | `017-commerce-ai` |
| **F. Venta Multicanal y Multi-storefront** | Catálogo sincronizado con Instagram/Facebook, Google Shopping y marketplaces externos + múltiples escaparates regionales por comercio | `018-multichannel-and-public-api` |
