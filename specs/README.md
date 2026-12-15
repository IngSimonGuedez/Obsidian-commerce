# Índice de Especificaciones (`specs/`) — Ecommerce SaaS

Este directorio aloja las **épicas funcionales del proyecto** bajo la metodología **Spec-Driven Development (SDD)**.
Cada subcarpeta contiene exactamente tres artefactos gobernados por distintos roles:

- `spec.md` — **Qué** se construye (producido por `Spec Agent`, aprobado por Tech Lead).
- `plan.md` — **Cómo** se construye técnicamente (producido por `Architect Agent`, requiere `spec.md` aprobado).
- `tasks.md` — **Tareas atómicas** de implementación y su progreso `[ ]` / `[~]` / `[x]` (ejecutadas una a una por `Coder Agent` y auditadas por `Reviewer Agent`).

---

## Fase 1 — MVP Comercial (Completada 10/10)

| Épica | Estado `spec.md` | Estado `plan.md` | Progreso `tasks.md` | Alcance Resumido |
|-------|------------------|------------------|---------------------|------------------|
| [`000-universal-design-system`](000-universal-design-system/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `13 / 13` | **Frontend Universal Split Enterprise:** Sidebar claro/oscuro adaptativo + header/hero unificados + notificaciones `top-center` + motor de animaciones GPU + catálogo con 20 fotografías reales |
| [`001-platform-foundation`](001-platform-foundation/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `7 / 7` | Monolito modular Next.js, PostgreSQL 16 + Drizzle ORM, aislamiento multi-tenant, `Money` ISO 4217 LATAM/Global, `UTC` y `audit_logs` |
| [`002-commercial-website`](002-commercial-website/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | Sitio comercial del SaaS (`#001`–`#003`, `#005`+`#006` precios USD `-20%`, `#010` leads anti-spam `429`, `#011` FAQ y `#013`–`#017` legales) |
| [`003-auth-and-onboarding`](003-auth-and-onboarding/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `5 / 5` | Registro, login `HttpOnly`, verificación sin fricción, recuperación de clave, selector `/stores` (máx. 2 Free) y estudio `/onboarding` |
| [`004-merchant-core-and-settings`](004-merchant-core-and-settings/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `5 / 5` | Shell del comerciante (menú de 10 bloques), dashboard KPI, notificaciones, ajustes generales/impuestos, seguridad y tickets |
| [`005-catalog-and-inventory`](005-catalog-and-inventory/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `5 / 5` | Productos físicos/digitales, galería híbrida (8 imgs), variantes (3 ejes/60), categorías, SKU, cupos por plan y Kardex |
| [`006-storefront-and-theme-editor`](006-storefront-and-theme-editor/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `5 / 5` | Motor de tienda pública multi-tenant (`/s/[storeSlug]` + subdominios), editor visual dividido (3 plantillas, WCAG, borrador→publicar) y SEO |
| [`007-checkout-orders-and-customers`](007-checkout-orders-and-customers/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `5 / 5` | Carrito, checkout guest/cuenta, Stripe/Mercado Pago/Manual (`0%` fee SaaS), envíos, pedidos, facturas y clientes |
| [`008-saas-subscriptions-and-billing`](008-saas-subscriptions-and-billing/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | Planes USD (`Free`, `Starter`, `Professional`, `Enterprise`), ahorro anual `20%`, trial 14d sin tarjeta, `PAST_DUE` 7d de gracia, bóveda PCI tokenizada y recibos imprimibles |
| [`009-superadmin-control-center`](009-superadmin-control-center/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | Dashboard global MRR/ARR (`#116`), usuarios anti-lockout (`#117`), comercios y suspensión auditada (`#118`–`#119`), suscripciones/planes/facturación (`#120`–`#122`), soporte (`#130`) y ajustes (`#133`) |

---

## Fase 2 — Plataforma Profesional (Completada 4/4)

| Épica | Estado `spec.md` | Estado `plan.md` | Progreso `tasks.md` | Alcance Resumido |
|-------|------------------|------------------|---------------------|------------------|
| [`010-marketing-and-promotions`](010-marketing-and-promotions/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | Cupones de tienda (`#051`), promociones (`#052`), carritos abandonados (`#053`), campañas (`#054`), fidelización (`#055`), segmentos (`#048`), reseñas (`#049`), devoluciones Kardex (`#044`), favoritos/cuenta comprador (`#099`, `#106`, `#109`) y cupones SaaS (`#124`) |
| [`011-analytics-and-reports`](011-analytics-and-reports/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | Reportes avanzados de ventas/productos/pedidos/clientes/conversión (`#071`–`#075`), importador/exportador CSV ACID (`#038`), centro de ayuda (`#089`), CMS comercial (`#132` → `#007`, `#009`) y reportes financieros SaaS (`#123`, `#137`) |
| [`012-internationalization-and-domains`](012-internationalization-and-domains/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | Dominios propios SSL (`#070`), multimoneda BigInt (`#068`), idiomas (`#069`), zonas de envío (`#066`), marcas (`#035`), banners (`#061`), SEO/redirects 301 (`#077`–`#078`), plantillas/proveedores globales (`#127`, `#134`), galería `#004`, comparativa `#006`, demo `#012`, DPA `#016` y clave comprador `#105` |
| [`013-apps-webhooks-and-rbac`](013-apps-webhooks-and-rbac/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | 2FA TOTP RFC 6238 (`#023`), invitaciones y RBAC granular (`#024`–`#025`, `#082`–`#084`), marketplace de apps (`#008`, `#079`–`#080`, `#126`), API Keys y webhooks HMAC-SHA256 (`#081`), actividad (`#030`), staff/roles/anuncios/auditoría/seguridad/estado (`#128`–`#129`, `#131`, `#135`–`#136`, `#138`) |

---

## Fase 3 — Competencia Internacional (Completada 5/5)

> Consulta el detalle completo en [`docs/roadmap-sdd.md`](../docs/roadmap-sdd.md) y [`docs/page-catalog.md`](../docs/page-catalog.md).

| Épica | Estado `spec.md` | Estado `plan.md` | Progreso `tasks.md` | Alcance Resumido |
|-------|------------------|------------------|---------------------|------------------|
| [`014-b2b-wholesale`](014-b2b-wholesale/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | Listas de precios mayoristas (`NET_15/30/60`), escalas enteras por volumen, cuentas empresariales con cupo de crédito, cotizaciones RFQ, flujos de aprobación y portal `/s/[storeSlug]/wholesale` |
| [`015-pos-and-branches`](015-pos-and-branches/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | Terminal POS presencial (`/pos`), apertura y arqueo exacto de caja (`/pos/registers`), sucursales físicas y sincronización ACID de stock (`/pos/branches`) |
| [`016-advanced-logistics`](016-advanced-logistics/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | Conectores de transportistas LATAM/globales, etiquetas con peso volumétrico, rastreo sincronizado, portal público `/returns-portal` y transferencias multi-almacén |
| [`017-commerce-ai`](017-commerce-ai/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | Generador IA de descripciones y briefs visuales con cuota por plan, asistente de madurez (`0–100`), predicción entera de demanda SKU y recomendaciones |
| [`018-multichannel-and-public-api`](018-multichannel-and-public-api/spec.md) | 🟢 `APROBADO` | 🟢 `APROBADO` | ✅ `4 / 4` | Sincronización con Instagram/Facebook/Google/Mercado Libre/Amazon/TikTok, multi-storefront por comercio y Public API v1 (`OpenAPI 3.1`) con API Keys SHA-256 |
