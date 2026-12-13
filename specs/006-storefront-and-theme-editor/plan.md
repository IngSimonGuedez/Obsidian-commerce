# Plan Técnico: 006 — Storefront Público, Editor Visual de Temas y SEO
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-13
> **Spec de referencia:** [`specs/006-storefront-and-theme-editor/spec.md`](spec.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Modelo de Datos (Drizzle ORM + PostgreSQL 16)

Nueva migración SQL: `drizzle/0004_storefront_and_seo.sql` + tablas en `src/shared/db/schema.ts`:

1. **`storefront_themes` (`1:1` por `store_id`):**
   - `id` (UUID PK), `store_id` (UUID FK unique → `stores.id` ON DELETE CASCADE)
   - `draft_config` (`jsonb` — tipado como `StorefrontThemeConfig`)
   - `published_config` (`jsonb` — tipado como `StorefrontThemeConfig`)
   - `has_unpublished_changes` (`boolean`, default `false`)
   - `published_at` (`timestamptz`, nullable)
   - `updated_at` (`timestamptz`, default now)
2. **`storefront_pages` (`1:N` por `store_id`):**
   - `id` (UUID PK), `store_id` (UUID FK → `stores.id` ON DELETE CASCADE)
   - `slug` (`varchar(100)` — ej. `shipping`, `privacy`, `terms`, `about`)
   - `title` (`varchar(180)`)
   - `body_markdown` (`text`)
   - `is_published` (`boolean`, default `true`)
   - `is_system_legal` (`boolean`, default `false`)
   - `updated_at` (`timestamptz`, default now)
   - Unique index `(store_id, slug)`

### Estructura `StorefrontThemeConfig` (Pura e isomórfica en `src/modules/storefront/theme-config.ts`)
- `templateId`: `"atelier-split" | "boutique-editorial" | "retail-catalog"`
- `palette`: `{ headerBg, surfaceBg, cardBg, textPrimary, textSecondary, accent, accentText }`
- `typography`: `{ headingFont: "inter" | "manrope" | "instrument-serif", bodyFont: "inter" | "manrope" }`
- `hero`: `{ eyebrow, headline, subheadline, ctaLabel, ctaHref, alignment: "left" | "center", showFeaturedBadge }`
- `sections`: `{ showAnnouncementBar, announcementText, showCategoriesStrip, showFeaturedProducts, featuredTitle, showTrustStrip }`
- `navigation`: `Array<{ label: string; href: string }>`
- `seo`: `{ metaTitle, metaDescription, ogImageUrl, allowIndexing }`
- Helper puro `calculateContrastRatio(hexA, hexB)` + `evaluateThemeContrast(palette)` para validación WCAG AA (`>= 4.5:1`) compartida entre cliente y servidor.

---

## 2. Arquitectura Modular (`src/modules/storefront/`)

- `src/modules/storefront/theme-config.ts` — Catálogo de 3 plantillas oficiales, defaults por tienda, validador WCAG 2.1 (`calculateContrastRatio`) y normalización.
- `src/modules/storefront/api-contracts.ts` — Esquemas Zod para guardar borrador, publicar tema, CRUD de páginas legales/informativas y validación de hex/URLs.
- `src/modules/storefront/storefront.service.ts` — Servicio multi-tenant con:
  - `getOrInitThemeForMerchant` / `saveThemeDraft` / `publishThemeDraft` / `discardThemeDraft` (con `audit_logs` y RBAC `OWNER`/`ADMIN`)
  - `listPagesForMerchant` / `upsertStorefrontPage` / `deleteStorefrontPage`
  - `getPublicStorefrontBootstrap` (soporta `published` y `?preview=draft` validando sesión del propietario)
  - `listPublicCatalogProducts` (exclusivamente `ACTIVE` del `store_id`, filtros por categoría, búsqueda `q`, precio y orden)
  - `getPublicProductDetail` (exclusivamente `ACTIVE` del `store_id`, imágenes, variantes y categorías relacionadas)
  - `getPublicPageBySlug` + `buildStorefrontSitemapEntries`

---

## 3. Rutas HTTP y Next.js App Router

### API del Comerciante (`/api/stores/[storeSlug]/storefront/*`)
- `GET/PUT /api/stores/[storeSlug]/storefront/theme` — leer o guardar borrador (`draft_config`)
- `POST /api/stores/[storeSlug]/storefront/publish` — publicar `draft_config` → `published_config` (o acción `discard`)
- `GET/POST /api/stores/[storeSlug]/storefront/pages` y `DELETE /api/stores/[storeSlug]/storefront/pages/[pageId]`

### Panel del Comerciante (`/stores/[storeSlug]/storefront/*` + Sidebar habilitado)
- `/stores/[storeSlug]/storefront/editor` (`#056`–`#062`, `#076`): Estudio dividido en vivo con pestañas (Plantillas, Marca y Colores + WCAG, Portada y Secciones, Menús, Páginas Legales y SEO) + Preview en vivo Desktop/Móvil + botones `Guardar borrador`, `Publicar cambios` y `Abrir tienda pública ↗`.
- Activar el módulo `Diseño de tienda` (`.06`) en `src/modules/merchant-admin/navigation.ts` y `resolveActiveSectionId`.

### Tienda Pública del Comprador (`/s/[storeSlug]/*` + Rewrite en `src/middleware.ts`)
- `/s/[storeSlug]` (`#094` Inicio de la tienda)
- `/s/[storeSlug]/catalog` (`#095`/`#097` Catálogo general + búsqueda + filtros)
- `/s/[storeSlug]/categories/[categorySlug]` (`#096` Vista de categoría)
- `/s/[storeSlug]/products/[productSlug]` (`#098` Ficha de producto con selector de variantes + JSON-LD `Product` + 404 estilizado `CB-01`)
- `/s/[storeSlug]/contact` (`#110` Contacto del comercio)
- `/s/[storeSlug]/pages/[pageSlug]` (`#113` Envío, `#114` Privacidad, `#115` Términos y páginas personalizadas)
- `/s/[storeSlug]/sitemap.xml` y `/s/[storeSlug]/robots.txt` (`RF-03` / `#076`)

---

## 4. Estrategia de Pruebas

- **Unitarias:** `tests/unit/storefront-theme.test.ts` (ratio de contraste WCAG `>= 4.5:1`, 3 plantillas, esquemas Zod) + `tests/unit/storefront-ui.test.tsx` (Editor dividido con advertencia WCAG en vivo + Ficha de producto `#098` cambiando variante/precio/stock).
- **Integración PostgreSQL (PGlite):** `tests/integration/storefront-and-seo.test.ts` (aislamiento `draft` vs `published`, filtrado estricto de `ACTIVE` por `store_id`, `404` en productos `DRAFT`/`ARCHIVED`, páginas legales por defecto, generación de sitemap y `audit_logs`).
