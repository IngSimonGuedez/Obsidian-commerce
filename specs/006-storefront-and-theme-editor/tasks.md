# Tareas: 006 — Storefront Público, Editor Visual de Temas y SEO
> **Plan de referencia:** [`specs/006-storefront-and-theme-editor/plan.md`](plan.md)
> **Inicio:** 2026-12-13 | **Estado:** COMPLETADA (5/5)

---

## Progreso General

```text
Total:       5 tareas
Completadas: 5
En curso:    0
Pendientes:  0
```

---

## Tareas Atómicas

- [x] **T-01** — Esquema PostgreSQL/Drizzle (`drizzle/0004_storefront_and_seo.sql`, `storefront_themes` y `storefront_pages`), motor puro de 3 plantillas + calculadora de contraste WCAG (`theme-config.ts`), contratos Zod y `StorefrontService` (draft vs published, páginas legales, catálogo público `ACTIVE`, sitemap y auditoría)
  - **Archivos:** `drizzle/0004_storefront_and_seo.sql`, `src/shared/db/schema.ts`, `src/modules/storefront/{theme-config,api-contracts,storefront.service}.ts`

- [x] **T-02** — Endpoints API del editor (`/api/stores/[storeSlug]/storefront/{theme,publish,pages}`), rewrite de subdominios en `src/middleware.ts` hacia `/s/[storeSlug]/*` y activación del módulo `.06 Diseño de tienda` en el Sidebar lateral
  - **Archivos:** `src/app/api/stores/[storeSlug]/storefront/**`, `src/middleware.ts`, `src/modules/merchant-admin/navigation.ts`

- [x] **T-03** — Estudio Visual Dividido del Comerciante (`#056`–`#062`, `#076`) bajo diseño Split Enterprise: pestañas de Plantillas, Colores/Tipografía con alerta WCAG en tiempo real, Secciones de Portada, Menús, Páginas Legales y SEO + Vista Previa interactiva Desktop/Móvil + Borrador → Publicar
  - **Archivos:** `src/modules/storefront/ui/theme-editor-studio.tsx`, `src/app/stores/[storeSlug]/storefront/editor/page.tsx`

- [x] **T-04** — Motor de Storefront Público multi-tenant (`/s/[storeSlug]/*`): layout con tokens del tema, Inicio (`#094`), Catálogo + búsqueda/filtros (`#095`/`#097`), Categorías (`#096`), Ficha de producto interactiva con variantes y JSON-LD (`#098` + `404` estilizado `CB-01`), Contacto (`#110`), Páginas legales (`#113`–`#115`), `sitemap.xml` y `robots.txt`
  - **Archivos:** `src/modules/storefront/ui/storefront-shell.tsx`, `src/modules/storefront/ui/storefront-product-card.tsx`, `src/modules/storefront/ui/storefront-product-detail.tsx`, `src/modules/storefront/ui/storefront-not-found-card.tsx`, `src/app/s/[storeSlug]/**`

- [x] **T-05** — Tests unitarios, de integración PGlite y UI de Épica 006 + migración automática en base local `.local-pgdata`, `tsc --noEmit` (0 errores), Vitest (`17/17` archivos · `62/62` tests) y `next build` limpio (`55` rutas)
  - **Archivos:** `tests/unit/storefront-theme.test.ts`, `tests/unit/storefront-ui.test.tsx`, `tests/integration/storefront-and-seo.test.ts`
