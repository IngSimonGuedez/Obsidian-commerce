# Tareas: 014 — Comercio B2B Mayorista, Listas de Precios, Volumen, Cotizaciones (RFQ) y Cuentas Empresariales
> **Plan de referencia:** [`specs/014-b2b-wholesale/plan.md`](plan.md)
> **Inicio:** 2026-12-15 | **Estado:** COMPLETADA (4/4)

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

- [x] **T-01** — Migración `drizzle/0013_b2b_wholesale_rfq_and_accounts.sql`, 4 tablas y tipos B2B en `src/shared/db/schema.ts` y `B2bWholesaleService` (`src/modules/b2b/b2b-wholesale.service.ts`) con motor entero de volumen, cupo de crédito y flujos de aprobación
- [x] **T-02** — Endpoints API (`/api/stores/[storeSlug]/b2b` y `/api/s/[storeSlug]/b2b`) + integración en navegación de Merchant Admin y Storefront
- [x] **T-03** — Las 5 pantallas UI completas bajo dirección OBSIDIAN (`/stores/[storeSlug]/b2b`, `/b2b/price-lists`, `/b2b/quotes`, `/b2b/approvals` y `/s/[storeSlug]/wholesale`)
- [x] **T-04** — Tests unitarios/UI y de integración SQL PGlite (`tests/unit/b2b-wholesale-ui.test.tsx` + `tests/integration/b2b-wholesale.test.ts`), `tsc --noEmit`, `vitest run` y `next build` limpio + actualización de `specs/README.md` y commit en español
