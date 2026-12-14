# Plan Técnico: 011 — Analítica Avanzada, Importador CSV, Centro de Ayuda, CMS Comercial e Informes Financieros SaaS
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-14
> **Spec de referencia:** [`specs/011-analytics-and-reports/spec.md`](spec.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Persistencia (`drizzle/0010_analytics_cms_and_reports.sql`)

1. Tabla global `saas_cms_entries` (`#132`, `#007`, `#009`):
   - `id` (`uuid` PK)
   - `entry_type` (`varchar(24)`: `'BLOG_POST' | 'CASE_STUDY'`)
   - `slug` (`varchar(160)` `UNIQUE NOT NULL`)
   - `title` (`varchar(200)` `NOT NULL`)
   - `excerpt` (`varchar(360)` `NOT NULL`)
   - `body_markdown` (`text` `NOT NULL`)
   - `category` (`varchar(80)` `NOT NULL`)
   - `author_name` (`varchar(120)` `NOT NULL`)
   - `reading_minutes` (`integer` `NOT NULL DEFAULT 5`)
   - `company_name` (`varchar(140)`) — específico para `CASE_STUDY` (`#007`)
   - `country_code` (`varchar(2)`) — específico para `CASE_STUDY` (`#007`)
   - `headline_metric` (`varchar(120)`) — ej. `+184% conversión móvil` (`#007`)
   - `quote_author_role` (`varchar(140)`)
   - `cover_image_url` (`text`)
   - `is_featured` (`boolean` `NOT NULL DEFAULT false`)
   - `status` (`varchar(20)`: `'DRAFT' | 'PUBLISHED'`)
   - `published_at` (`timestamptz`)
   - `updated_at`, `created_at` (`timestamptz` UTC)
2. Registro de lotes de importación CSV por tienda `catalog_import_jobs` (`#038`):
   - `id` (`uuid` PK), `store_id` (`uuid` FK `stores.id` `ON DELETE CASCADE`), `actor_user_id` (`uuid` FK `users.id`), `filename` (`varchar(180)`), `duplicate_strategy` (`varchar(24)`), `total_rows` (`integer`), `imported_count` (`integer`), `skipped_count` (`integer`), `created_at` (`timestamptz`).

---

## 2. Módulos y Servicios

- `src/modules/catalog/catalog-csv.service.ts` (`CatalogCsvService` + parser/serializer puro RFC-4180):
  - `parseCatalogCsvRows` / `serializeCatalogToCsv`: funciones puras tipadas con soporte de campos entrecomillados, validación de precios enteros menores, SKUs y estados.
  - `exportProductsCsv` (`#038`): exporta únicamente productos y variantes de `store_id`.
  - `importProductsCsv` (`#038`): valida `assertStoreAdminRole`, comprueba cupo disponible con `resolvePlanEntitlements`, soporta `REJECT_DUPLICATES` / `SKIP_EXISTING` (`CB-02`), inserta productos, variantes e imagen opcional, asienta `INITIAL_STOCK` en `inventory_movements`, guarda historial en `catalog_import_jobs` y registra `CATALOG_CSV_IMPORTED` en `audit_logs`.
- `src/modules/analytics/merchant-analytics.service.ts` (`MerchantAnalyticsService`):
  - Motor analítico multi-tenant unificado para `#071` Ventas, `#072` Productos (incluyendo *Dead Stock* sin rotación), `#073` Pedidos y pasarelas, `#074` Clientes (recurrencia, LTV y cohortes) y `#075` Conversiones (embudo de 4 etapas y cuello de botella), más serializador CSV de reportes financieros.
- `src/modules/platform-ops/help-center-catalog.ts`:
  - Catálogo curado de guías operativas LATAM/Global (`#089`) con buscador puro por palabras clave y categoría.
- `src/modules/commercial/cms.service.ts` (`PlatformCmsService`):
  - Seed idempotente inicial de Casos de éxito LATAM (`#007`) y Artículos técnicos del Blog (`#009`).
  - Consultas públicas filtradas estrictamente por `status = 'PUBLISHED'` (`CB-04`).
  - Mutaciones Superadmin (`saveCmsEntry`, `setCmsEntryStatus`) protegidas por `PLATFORM_SUPERADMIN` y auditadas en `audit_logs`.
- `src/modules/superadmin/saas-finance.service.ts` (`SaasFinanceReportsService`):
  - `#123` Libro global de transacciones (`saas_billing_invoices`) y eventos de webhooks (`saas_billing_webhook_events`) con filtros y conciliación auditada.
  - `#137` Informes financieros ejecutivos SaaS: MRR activo, ARR, ARPU, desglose por plan, MRR en riesgo (`PAST_DUE` / `cancelAtPeriodEnd`), GMV agrupado por divisa ISO 4217 y exportación CSV.

---

## 3. Navegación y 12 Vistas bajo Dirección de Arte OBSIDIAN

- `src/modules/merchant-admin/navigation.ts`:
  - Activa `.07 Analítica` (`availableInEpic004: true`) con los 5 enlaces individuales `#071`–`#075`.
  - Añade `#038` `Importar y exportar CSV` (`/products/import-export`) en `.02 Catálogo`.
  - Añade `#089` `Centro de ayuda` (`/support`) en `.09 Configuración`.
- `src/modules/superadmin/ui/superadmin-workspace-shell.tsx`:
  - Añade `#123` `Transacciones`, `#137` `Informes financieros` y `#132` `CMS comercial`.
- `src/modules/commercial/ui/commercial-site-shell.tsx`:
  - Añade `Casos de éxito` (`/customers`, `#007`) y `Blog` (`/blog`, `#009`) en la navegación comercial.
- 12 vistas con jerarquía visual diferenciada (curvas analíticas limpias Teal/Coral, embudo arquitectónico horizontal/escalonado en `#075`, banco de validación tabular CSV en `#038`, pliego editorial de lectura en `#089` y `#009`, estudio de casos verificados en `#007` y libros financieros en `#123`/`#137`).

---

## 4. Pruebas Automatizadas

- `tests/unit/analytics-and-reports-ui.test.tsx`: Parser/serializador CSV RFC-4180, seguridad división por cero (`CB-03`), vistas de Analítica (`#071`–`#075`), Importador CSV (`#038`), Centro de Ayuda (`#089`), Casos/Blog (`#007`, `#009`) y Superadmin (`#123`, `#132`, `#137`).
- `tests/integration/analytics-and-reports.test.ts` (PGlite SQL): Aislamiento multi-tenant en reportes `#071`–`#075` y exportación CSV `#038`, bloqueo transaccional de cupo de plan en importación CSV (`CB-01`) + manejo de SKUs duplicados (`CB-02`) + asientos Kardex, visibilidad estricta `DRAFT` vs `PUBLISHED` en CMS `#132` → `#007`/`#009` (`CB-04`), y consolidación financiera `#123`/`#137`.
