# Tareas: 010 — Marketing, Promociones, Fidelización, Devoluciones y Portal del Comprador
> **Plan de referencia:** [`specs/010-marketing-and-promotions/plan.md`](plan.md)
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

- [x] **T-01** — Migración `drizzle/0009_marketing_promotions_and_retention.sql`, tablas Drizzle en `src/shared/db/schema.ts`, evaluador puro `promotion-evaluator.ts`, contratos Zod y `MarketingService` (`#044`, `#048`–`#055`, `#106`, `#109`, `#124`)
- [x] **T-02** — Endpoints API (`/api/stores/[storeSlug]/marketing/actions`, `/api/s/[storeSlug]/account/portal`, `/api/admin/coupons`) + activación de navegación en Merchant Admin y Superadmin
- [x] **T-03** — Las 13 pantallas UI completas: `#044`, `#048`, `#049`, `#050`–`#055` (Merchant), `#099` Favoritos, `#106` Perfil del comprador, `#109` Direcciones guardadas (Storefront) y `#124` Cupones SaaS (Superadmin)
- [x] **T-04** — Tests unitarios/UI y de integración SQL PGlite (`tests/unit/marketing-and-promotions-ui.test.tsx` + `tests/integration/marketing-and-promotions.test.ts`), `tsc --noEmit` (`0` errores), `vitest run` (`28/28` suites) y `next build` limpio + commit en español
