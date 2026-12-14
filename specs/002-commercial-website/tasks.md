# Tareas: 002 — Sitio Público Comercial del SaaS y Páginas Legales
> **Plan de referencia:** [`specs/002-commercial-website/plan.md`](plan.md)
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

- [x] **T-01** — Migración `drizzle/0007_commercial_website_leads.sql`, tabla `commercial_leads` en `src/shared/db/schema.ts`, contratos Zod, `CommercialService` con *rate-limit* SQL (`CB-01`), endpoint `POST /api/commercial/contact`, helper SSR de sesión `CB-02` y catálogo legal versionado
- [x] **T-02** — `CommercialSiteShell` y vistas comerciales Split Enterprise (`#001` Inicio `/`, `#002` Funcionalidades `/features`, `#003` Cómo funciona `/how-it-works`) con fotografías reales de estudio y cero plantillas genéricas
- [x] **T-03** — Vistas y rutas de conversión y marco legal: `#005`+`#006` Precios y comparativa (`/pricing` + propagación a `/auth/register`), `#010` Contacto (`/contact`), `#011` FAQ (`/faq`) y `#013`, `#014`, `#015`, `#017` (`/legal/terms`, `/legal/privacy`, `/legal/cookies`, `/legal/acceptable-use`)
- [x] **T-04** — Tests unitarios de UI y de integración SQL PGlite (`tests/unit/commercial-website-ui.test.tsx` + `tests/integration/commercial-website.test.ts`), `tsc --noEmit` (`0` errores), `vitest run` y `next build` limpio + commit en español
