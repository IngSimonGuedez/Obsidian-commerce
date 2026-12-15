# Mapa Completo de Rutas y Páginas del Sistema (145 Páginas)
> **Base local:** `http://localhost:3000` · **Estado:** `145/145` rutas `page.tsx` implementadas (`000`–`018`)

---

## Resumen por Entorno

| # | Entorno | Prefijo | Páginas |
|--:|---------|---------|--------:|
| 1 | [Sitio Público Comercial y Design System](#1-sitio-público-comercial-y-design-system-19-páginas) | `/` | **19** |
| 2 | [Autenticación, Colaboración y Onboarding](#2-autenticación-colaboración-y-onboarding-10-páginas) | `/auth/*`, `/stores`, `/onboarding` | **10** |
| 3 | [Panel del Comerciante (Merchant Admin)](#3-panel-del-comerciante--storesstoreslug-74-páginas) | `/stores/[storeSlug]/*` | **74** |
| 4 | [Tienda Pública del Comprador (Storefront)](#4-tienda-pública-del-comprador--sstoreslug-19-páginas) | `/s/[storeSlug]/*` | **19** |
| 5 | [Superadministrador SaaS](#5-superadministrador-saas--admin-23-páginas) | `/admin/*` | **23** |
| | **TOTAL** | | **145** |

> **Nota:** Para rutas dinámicas como `[storeSlug]`, `[productId]`, `[orderId]` o `[storeId]`, reemplaza el parámetro por un identificador real de tu base de datos.

---

## 1. Sitio Público Comercial y Design System (19 páginas)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 1 | Inicio | `/` | http://localhost:3000/ |
| 2 | Funcionalidades | `/features` | http://localhost:3000/features |
| 3 | Cómo funciona | `/how-it-works` | http://localhost:3000/how-it-works |
| 4 | Galería de plantillas | `/templates` | http://localhost:3000/templates |
| 5 | Precios | `/pricing` | http://localhost:3000/pricing |
| 6 | Comparativa de planes | `/pricing/compare` | http://localhost:3000/pricing/compare |
| 7 | Casos de éxito | `/customers` | http://localhost:3000/customers |
| 8 | Integraciones | `/integrations` | http://localhost:3000/integrations |
| 9 | Blog | `/blog` | http://localhost:3000/blog |
| 10 | Artículo de blog | `/blog/[slug]` | http://localhost:3000/blog/[slug] |
| 11 | Solicitar demo | `/demo` | http://localhost:3000/demo |
| 12 | Preguntas frecuentes (FAQ) | `/faq` | http://localhost:3000/faq |
| 13 | Contacto comercial | `/contact` | http://localhost:3000/contact |
| 14 | Sistema de diseño OBSIDIAN | `/design-system` | http://localhost:3000/design-system |
| 15 | Términos y condiciones | `/legal/terms` | http://localhost:3000/legal/terms |
| 16 | Política de privacidad | `/legal/privacy` | http://localhost:3000/legal/privacy |
| 17 | Política de cookies | `/legal/cookies` | http://localhost:3000/legal/cookies |
| 18 | Uso aceptable | `/legal/acceptable-use` | http://localhost:3000/legal/acceptable-use |
| 19 | DPA (Tratamiento de Datos) | `/legal/dpa` | http://localhost:3000/legal/dpa |

---

## 2. Autenticación, Colaboración y Onboarding (10 páginas)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 20 | Iniciar sesión | `/auth/login` | http://localhost:3000/auth/login |
| 21 | Registro de usuario | `/auth/register` | http://localhost:3000/auth/register |
| 22 | Verificar correo | `/auth/verify-email` | http://localhost:3000/auth/verify-email |
| 23 | Olvidé mi contraseña | `/auth/forgot-password` | http://localhost:3000/auth/forgot-password |
| 24 | Restablecer contraseña | `/auth/reset-password` | http://localhost:3000/auth/reset-password |
| 25 | Verificación en dos pasos (2FA) | `/auth/two-factor` | http://localhost:3000/auth/two-factor |
| 26 | Invitar miembro al equipo | `/auth/team-invite` | http://localhost:3000/auth/team-invite |
| 27 | Aceptar invitación de tienda | `/auth/accept-invite` | http://localhost:3000/auth/accept-invite |
| 28 | Selector de tiendas | `/stores` | http://localhost:3000/stores |
| 29 | Estudio de onboarding | `/onboarding` | http://localhost:3000/onboarding |

---

## 3. Panel del Comerciante — `/stores/[storeSlug]/...` (74 páginas)

### 3.1 General y Bitácora (4)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 30 | Raíz de tienda | `/stores/[storeSlug]` | http://localhost:3000/stores/[storeSlug] |
| 31 | Dashboard principal | `/stores/[storeSlug]/dashboard` | http://localhost:3000/stores/[storeSlug]/dashboard |
| 32 | Notificaciones | `/stores/[storeSlug]/notifications` | http://localhost:3000/stores/[storeSlug]/notifications |
| 33 | Actividad reciente | `/stores/[storeSlug]/activity` | http://localhost:3000/stores/[storeSlug]/activity |

### 3.2 Catálogo e Inventario (8)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 34 | Productos | `/stores/[storeSlug]/products` | http://localhost:3000/stores/[storeSlug]/products |
| 35 | Nuevo producto | `/stores/[storeSlug]/products/new` | http://localhost:3000/stores/[storeSlug]/products/new |
| 36 | Detalle / editar producto | `/stores/[storeSlug]/products/[productId]` | http://localhost:3000/stores/[storeSlug]/products/[productId] |
| 37 | Importar / exportar CSV | `/stores/[storeSlug]/products/import-export` | http://localhost:3000/stores/[storeSlug]/products/import-export |
| 38 | Categorías | `/stores/[storeSlug]/categories` | http://localhost:3000/stores/[storeSlug]/categories |
| 39 | Marcas | `/stores/[storeSlug]/brands` | http://localhost:3000/stores/[storeSlug]/brands |
| 40 | Variantes y SKUs | `/stores/[storeSlug]/variants` | http://localhost:3000/stores/[storeSlug]/variants |
| 41 | Inventario y Kardex | `/stores/[storeSlug]/inventory` | http://localhost:3000/stores/[storeSlug]/inventory |

### 3.3 Pedidos, Devoluciones y Reseñas (4)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 42 | Pedidos | `/stores/[storeSlug]/orders` | http://localhost:3000/stores/[storeSlug]/orders |
| 43 | Detalle de pedido | `/stores/[storeSlug]/orders/[orderId]` | http://localhost:3000/stores/[storeSlug]/orders/[orderId] |
| 44 | Devoluciones y reembolsos | `/stores/[storeSlug]/returns` | http://localhost:3000/stores/[storeSlug]/returns |
| 45 | Reseñas y valoraciones | `/stores/[storeSlug]/reviews` | http://localhost:3000/stores/[storeSlug]/reviews |

### 3.4 Comercio B2B Mayorista (4)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 46 | Cuentas empresariales B2B | `/stores/[storeSlug]/b2b` | http://localhost:3000/stores/[storeSlug]/b2b |
| 47 | Listas mayoristas y volumen | `/stores/[storeSlug]/b2b/price-lists` | http://localhost:3000/stores/[storeSlug]/b2b/price-lists |
| 48 | Cotizaciones (RFQ) | `/stores/[storeSlug]/b2b/quotes` | http://localhost:3000/stores/[storeSlug]/b2b/quotes |
| 49 | Flujos de aprobación B2B | `/stores/[storeSlug]/b2b/approvals` | http://localhost:3000/stores/[storeSlug]/b2b/approvals |

### 3.5 Punto de Venta (POS) y Sucursales (3)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 50 | Terminal POS presencial | `/stores/[storeSlug]/pos` | http://localhost:3000/stores/[storeSlug]/pos |
| 51 | Apertura y arqueo de caja | `/stores/[storeSlug]/pos/registers` | http://localhost:3000/stores/[storeSlug]/pos/registers |
| 52 | Sucursales y stock unificado | `/stores/[storeSlug]/pos/branches` | http://localhost:3000/stores/[storeSlug]/pos/branches |

### 3.6 Logística Avanzada (4)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 53 | Etiquetas automáticas y rastreo | `/stores/[storeSlug]/logistics` | http://localhost:3000/stores/[storeSlug]/logistics |
| 54 | Conectores de transportistas | `/stores/[storeSlug]/logistics/carriers` | http://localhost:3000/stores/[storeSlug]/logistics/carriers |
| 55 | Multi-almacén y transferencias | `/stores/[storeSlug]/logistics/warehouses` | http://localhost:3000/stores/[storeSlug]/logistics/warehouses |
| 56 | Logística inversa (guías de retorno) | `/stores/[storeSlug]/logistics/returns` | http://localhost:3000/stores/[storeSlug]/logistics/returns |

### 3.7 Clientes (3)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 57 | Directorio de clientes | `/stores/[storeSlug]/customers` | http://localhost:3000/stores/[storeSlug]/customers |
| 58 | Ficha de cliente | `/stores/[storeSlug]/customers/[customerId]` | http://localhost:3000/stores/[storeSlug]/customers/[customerId] |
| 59 | Segmentos de clientes | `/stores/[storeSlug]/customers/segments` | http://localhost:3000/stores/[storeSlug]/customers/segments |

### 3.8 Marketing y Fidelización (6)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 60 | Centro de marketing | `/stores/[storeSlug]/marketing` | http://localhost:3000/stores/[storeSlug]/marketing |
| 61 | Cupones de descuento | `/stores/[storeSlug]/marketing/coupons` | http://localhost:3000/stores/[storeSlug]/marketing/coupons |
| 62 | Promociones automáticas | `/stores/[storeSlug]/marketing/promotions` | http://localhost:3000/stores/[storeSlug]/marketing/promotions |
| 63 | Carritos abandonados | `/stores/[storeSlug]/marketing/abandoned-carts` | http://localhost:3000/stores/[storeSlug]/marketing/abandoned-carts |
| 64 | Campañas | `/stores/[storeSlug]/marketing/campaigns` | http://localhost:3000/stores/[storeSlug]/marketing/campaigns |
| 65 | Programa de fidelización | `/stores/[storeSlug]/marketing/loyalty` | http://localhost:3000/stores/[storeSlug]/marketing/loyalty |

### 3.9 Comercio con IA (3)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 66 | Asistente inteligente de configuración | `/stores/[storeSlug]/ai` | http://localhost:3000/stores/[storeSlug]/ai |
| 67 | Generador IA de contenido y briefs visuales | `/stores/[storeSlug]/ai/copywriter` | http://localhost:3000/stores/[storeSlug]/ai/copywriter |
| 68 | Predicción de demanda y recomendaciones | `/stores/[storeSlug]/ai/forecast` | http://localhost:3000/stores/[storeSlug]/ai/forecast |

### 3.10 Diseño de Tienda, SEO y Multicanal (7)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 69 | Editor visual de temas | `/stores/[storeSlug]/storefront/editor` | http://localhost:3000/stores/[storeSlug]/storefront/editor |
| 70 | Banners y biblioteca multimedia | `/stores/[storeSlug]/storefront/media` | http://localhost:3000/stores/[storeSlug]/storefront/media |
| 71 | Metadatos SEO | `/stores/[storeSlug]/seo/metadata` | http://localhost:3000/stores/[storeSlug]/seo/metadata |
| 72 | Redirecciones 301/302 y Sitemap | `/stores/[storeSlug]/seo/redirects` | http://localhost:3000/stores/[storeSlug]/seo/redirects |
| 73 | Canales externos y marketplaces | `/stores/[storeSlug]/channels` | http://localhost:3000/stores/[storeSlug]/channels |
| 74 | Multi-storefront por comercio | `/stores/[storeSlug]/channels/storefronts` | http://localhost:3000/stores/[storeSlug]/channels/storefronts |
| 75 | Ecosistema Public API v1 | `/stores/[storeSlug]/channels/developers` | http://localhost:3000/stores/[storeSlug]/channels/developers |

### 3.11 Analítica (6)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 76 | Resumen de analítica | `/stores/[storeSlug]/analytics` | http://localhost:3000/stores/[storeSlug]/analytics |
| 77 | Reporte de ventas | `/stores/[storeSlug]/analytics/sales` | http://localhost:3000/stores/[storeSlug]/analytics/sales |
| 78 | Reporte de productos | `/stores/[storeSlug]/analytics/products` | http://localhost:3000/stores/[storeSlug]/analytics/products |
| 79 | Reporte de pedidos | `/stores/[storeSlug]/analytics/orders` | http://localhost:3000/stores/[storeSlug]/analytics/orders |
| 80 | Reporte de clientes | `/stores/[storeSlug]/analytics/customers` | http://localhost:3000/stores/[storeSlug]/analytics/customers |
| 81 | Embudo y conversiones | `/stores/[storeSlug]/analytics/conversions` | http://localhost:3000/stores/[storeSlug]/analytics/conversions |

### 3.12 Apps, Webhooks, Equipo y Configuración (14)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 82 | Marketplace de apps | `/stores/[storeSlug]/apps` | http://localhost:3000/stores/[storeSlug]/apps |
| 83 | Aplicaciones instaladas | `/stores/[storeSlug]/apps/installed` | http://localhost:3000/stores/[storeSlug]/apps/installed |
| 84 | Configuración general | `/stores/[storeSlug]/settings/general` | http://localhost:3000/stores/[storeSlug]/settings/general |
| 85 | Métodos de pago | `/stores/[storeSlug]/settings/payments` | http://localhost:3000/stores/[storeSlug]/settings/payments |
| 86 | Métodos de envío | `/stores/[storeSlug]/settings/shipping` | http://localhost:3000/stores/[storeSlug]/settings/shipping |
| 87 | Zonas de envío | `/stores/[storeSlug]/settings/shipping-zones` | http://localhost:3000/stores/[storeSlug]/settings/shipping-zones |
| 88 | Impuestos | `/stores/[storeSlug]/settings/taxes` | http://localhost:3000/stores/[storeSlug]/settings/taxes |
| 89 | Multimoneda y tasas | `/stores/[storeSlug]/settings/currencies` | http://localhost:3000/stores/[storeSlug]/settings/currencies |
| 90 | Idiomas y traducciones | `/stores/[storeSlug]/settings/languages` | http://localhost:3000/stores/[storeSlug]/settings/languages |
| 91 | Dominios personalizados y SSL | `/stores/[storeSlug]/settings/domains` | http://localhost:3000/stores/[storeSlug]/settings/domains |
| 92 | API Keys y webhooks | `/stores/[storeSlug]/settings/webhooks` | http://localhost:3000/stores/[storeSlug]/settings/webhooks |
| 93 | Miembros del equipo | `/stores/[storeSlug]/settings/team` | http://localhost:3000/stores/[storeSlug]/settings/team |
| 94 | Roles y permisos RBAC | `/stores/[storeSlug]/settings/roles` | http://localhost:3000/stores/[storeSlug]/settings/roles |
| 95 | Invitaciones y accesos | `/stores/[storeSlug]/settings/invitations` | http://localhost:3000/stores/[storeSlug]/settings/invitations |

### 3.13 Suscripción, Cuenta y Soporte (8)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 96 | Mi plan y cupos | `/stores/[storeSlug]/billing` | http://localhost:3000/stores/[storeSlug]/billing |
| 97 | Cambiar de plan | `/stores/[storeSlug]/billing/plans` | http://localhost:3000/stores/[storeSlug]/billing/plans |
| 98 | Métodos de pago SaaS | `/stores/[storeSlug]/billing/payment-methods` | http://localhost:3000/stores/[storeSlug]/billing/payment-methods |
| 99 | Historial de facturación | `/stores/[storeSlug]/billing/invoices` | http://localhost:3000/stores/[storeSlug]/billing/invoices |
| 100 | Perfil de usuario | `/stores/[storeSlug]/account/profile` | http://localhost:3000/stores/[storeSlug]/account/profile |
| 101 | Seguridad y sesiones | `/stores/[storeSlug]/account/security` | http://localhost:3000/stores/[storeSlug]/account/security |
| 102 | Centro de ayuda | `/stores/[storeSlug]/support` | http://localhost:3000/stores/[storeSlug]/support |
| 103 | Solicitudes de soporte | `/stores/[storeSlug]/support/tickets` | http://localhost:3000/stores/[storeSlug]/support/tickets |

---

## 4. Tienda Pública del Comprador — `/s/[storeSlug]/...` (19 páginas)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 104 | Inicio de tienda | `/s/[storeSlug]` | http://localhost:3000/s/[storeSlug] |
| 105 | Catálogo completo | `/s/[storeSlug]/catalog` | http://localhost:3000/s/[storeSlug]/catalog |
| 106 | Categoría | `/s/[storeSlug]/categories/[categorySlug]` | http://localhost:3000/s/[storeSlug]/categories/[categorySlug] |
| 107 | Detalle de producto (PDP) | `/s/[storeSlug]/products/[productSlug]` | http://localhost:3000/s/[storeSlug]/products/[productSlug] |
| 108 | Carrito | `/s/[storeSlug]/cart` | http://localhost:3000/s/[storeSlug]/cart |
| 109 | Checkout | `/s/[storeSlug]/checkout` | http://localhost:3000/s/[storeSlug]/checkout |
| 110 | Confirmación de pedido | `/s/[storeSlug]/checkout/success/[orderNumber]` | http://localhost:3000/s/[storeSlug]/checkout/success/[orderNumber] |
| 111 | Lista de favoritos (Wishlist) | `/s/[storeSlug]/wishlist` | http://localhost:3000/s/[storeSlug]/wishlist |
| 112 | Seguimiento de pedido | `/s/[storeSlug]/orders/[orderNumber]` | http://localhost:3000/s/[storeSlug]/orders/[orderNumber] |
| 113 | Contacto de la tienda | `/s/[storeSlug]/contact` | http://localhost:3000/s/[storeSlug]/contact |
| 114 | Página informativa / legal | `/s/[storeSlug]/pages/[pageSlug]` | http://localhost:3000/s/[storeSlug]/pages/[pageSlug] |
| 115 | Portal Mayorista B2B | `/s/[storeSlug]/wholesale` | http://localhost:3000/s/[storeSlug]/wholesale |
| 116 | Portal público de devoluciones | `/s/[storeSlug]/returns-portal` | http://localhost:3000/s/[storeSlug]/returns-portal |
| 117 | Mi cuenta comprador | `/s/[storeSlug]/account` | http://localhost:3000/s/[storeSlug]/account |
| 118 | Login comprador | `/s/[storeSlug]/account/login` | http://localhost:3000/s/[storeSlug]/account/login |
| 119 | Registro comprador | `/s/[storeSlug]/account/register` | http://localhost:3000/s/[storeSlug]/account/register |
| 120 | Recuperar clave comprador | `/s/[storeSlug]/account/forgot-password` | http://localhost:3000/s/[storeSlug]/account/forgot-password |
| 121 | Mis pedidos comprador | `/s/[storeSlug]/account/orders` | http://localhost:3000/s/[storeSlug]/account/orders |
| 122 | Mis direcciones comprador | `/s/[storeSlug]/account/addresses` | http://localhost:3000/s/[storeSlug]/account/addresses |

---

## 5. Superadministrador SaaS — `/admin/...` (23 páginas)

| # | Página | Ruta | URL Local |
|--:|--------|------|-----------|
| 123 | Raíz Superadmin | `/admin` | http://localhost:3000/admin |
| 124 | Dashboard global MRR/ARR | `/admin/dashboard` | http://localhost:3000/admin/dashboard |
| 125 | Comercios y tiendas | `/admin/stores` | http://localhost:3000/admin/stores |
| 126 | Detalle de comercio | `/admin/stores/[storeId]` | http://localhost:3000/admin/stores/[storeId] |
| 127 | Usuarios registrados | `/admin/users` | http://localhost:3000/admin/users |
| 128 | Suscripciones | `/admin/subscriptions` | http://localhost:3000/admin/subscriptions |
| 129 | Planes comerciales | `/admin/plans` | http://localhost:3000/admin/plans |
| 130 | Cupones SaaS | `/admin/coupons` | http://localhost:3000/admin/coupons |
| 131 | Facturación global | `/admin/billing` | http://localhost:3000/admin/billing |
| 132 | Transacciones y webhooks | `/admin/transactions` | http://localhost:3000/admin/transactions |
| 133 | Informes financieros | `/admin/finance-reports` | http://localhost:3000/admin/finance-reports |
| 134 | CMS comercial | `/admin/cms` | http://localhost:3000/admin/cms |
| 135 | Plantillas globales | `/admin/themes` | http://localhost:3000/admin/themes |
| 136 | Pasarelas y proveedores globales | `/admin/providers` | http://localhost:3000/admin/providers |
| 137 | Apps globales del marketplace | `/admin/apps` | http://localhost:3000/admin/apps |
| 138 | Anuncios globales | `/admin/announcements` | http://localhost:3000/admin/announcements |
| 139 | Personal y administradores | `/admin/staff` | http://localhost:3000/admin/staff |
| 140 | Roles internos | `/admin/roles` | http://localhost:3000/admin/roles |
| 141 | Registros y auditoría | `/admin/audit-logs` | http://localhost:3000/admin/audit-logs |
| 142 | Seguridad y accesos | `/admin/security` | http://localhost:3000/admin/security |
| 143 | Estado de la plataforma | `/admin/system-status` | http://localhost:3000/admin/system-status |
| 144 | Tickets de soporte SaaS | `/admin/support` | http://localhost:3000/admin/support |
| 145 | Configuración global | `/admin/settings` | http://localhost:3000/admin/settings |
