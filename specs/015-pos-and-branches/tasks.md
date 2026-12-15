# Tareas: 015 — Punto de Venta (POS), Caja, Sucursales y Stock Unificado
> **Plan de referencia:** [`specs/015-pos-and-branches/plan.md`](plan.md)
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

- [x] **T-01** — Migración `drizzle/0014_pos_and_branches.sql`, 4 tablas POS/Sucursales en `src/shared/db/schema.ts` y `PosBranchesService` (`src/modules/pos/pos-branches.service.ts`)
- [x] **T-02** — Endpoint API `/api/stores/[storeSlug]/pos` + integración en navegación de Merchant Admin (`src/modules/merchant-admin/navigation.ts`)
- [x] **T-03** — Las 3 vistas UI OBSIDIAN (`/stores/[storeSlug]/pos`, `/pos/registers`, `/pos/branches`)
- [x] **T-04** — Tests de integración PGlite y UI (`tests/integration/pos-and-branches.test.ts` + `tests/unit/pos-and-branches-ui.test.tsx`), `tsc --noEmit`, `vitest run` y `next build` + actualización de `specs/README.md` y commit en español
