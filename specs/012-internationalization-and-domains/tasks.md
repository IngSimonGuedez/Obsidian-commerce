# Tareas: 012 — Internacionalización, Multimoneda, Dominios SSL, Zonas de Envío, Plantillas Globales y SEO Avanzado
> **Plan de referencia:** [`specs/012-internationalization-and-domains/plan.md`](plan.md)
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

- [x] **T-01** — Migración `drizzle/0011_internationalization_domains_and_seo.sql`, 10 tablas Drizzle en `src/shared/db/schema.ts`, `StoreInternationalizationService` (`#035`, `#061`, `#066`, `#068`–`#070`, `#077`–`#078`), `GlobalThemesAndProvidersService` (`#127`, `#134`), DPA `#016`, soporte dominio propio en `surface-classifier.ts` y recuperación `#105`
- [x] **T-02** — Endpoints API (`/api/stores/[storeSlug]/internationalization/actions`, `/api/s/[storeSlug]/account/forgot-password`, `/api/admin/themes`, `/api/admin/providers`) + expansión de navegación en Merchant Admin, Superadmin y Sitio Comercial
- [x] **T-03** — Las 15 pantallas UI completas bajo dirección OBSIDIAN: `#004`, `#006`, `#012`, `#016`, `#035`, `#061`, `#066`, `#068`–`#070`, `#077`–`#078`, `#105`, `#127` y `#134`
- [x] **T-04** — Tests unitarios/UI y de integración SQL PGlite (`tests/unit/internationalization-and-domains-ui.test.tsx` + `tests/integration/internationalization-and-domains.test.ts`), `tsc --noEmit` (`0` errores), `vitest run` (`32/32` suites) y `next build` limpio + commit en español
