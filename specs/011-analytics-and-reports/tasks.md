# Tareas: 011 — Analítica Avanzada, Importador CSV, Centro de Ayuda, CMS Comercial e Informes Financieros SaaS
> **Plan de referencia:** [`specs/011-analytics-and-reports/plan.md`](plan.md)
> **Inicio:** 2026-12-14 | **Estado:** COMPLETADA (4/4)

---

## Progreso General

```text
Total:       4 tareas
Completadas: 4
En curso:    0
Pendientes:  0
```

---

## Tareas Atómicas

- [x] **T-01** — Migración `drizzle/0010_analytics_cms_and_reports.sql`, tablas Drizzle en `src/shared/db/schema.ts`, `CatalogCsvService` (`#038`), `MerchantAnalyticsService` (`#071`–`#075`), catálogo `#089`, `PlatformCmsService` (`#132`, `#007`, `#009`) y `SaasFinanceReportsService` (`#123`, `#137`)
- [x] **T-02** — Endpoints API (`/api/stores/[storeSlug]/catalog/csv`, `/api/stores/[storeSlug]/analytics/export`, `/api/admin/cms`, `/api/admin/finance-reports/export`) + activación de navegación en Merchant Admin, Superadmin y Sitio Comercial
- [x] **T-03** — Las 12 pantallas UI completas bajo dirección OBSIDIAN: `#007`, `#009` (+ `/blog/[slug]`), `#038`, `#071`–`#075`, `#089`, `#123`, `#132` y `#137`
- [x] **T-04** — Tests unitarios/UI y de integración SQL PGlite (`tests/unit/analytics-and-reports-ui.test.tsx` + `tests/integration/analytics-and-reports.test.ts`), `tsc --noEmit` (`0` errores), `vitest run` (`30/30` suites) y `next build` limpio + commit en español
