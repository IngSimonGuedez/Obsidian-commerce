# Tareas: 016 — Logística Avanzada
> **Plan de referencia:** [`specs/016-advanced-logistics/plan.md`](plan.md)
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

- [x] **T-01** — Migración `drizzle/0015_advanced_logistics.sql`, 3 tablas en `src/shared/db/schema.ts` y `AdvancedLogisticsService` con tarifa volumétrica entera, máquina de estados de rastreo, logística inversa y transferencias multi-almacén
- [x] **T-02** — Endpoints `/api/stores/[storeSlug]/logistics` y `/api/s/[storeSlug]/returns` + navegación Merchant Admin y Storefront
- [x] **T-03** — Las 5 vistas UI OBSIDIAN (`/logistics`, `/logistics/carriers`, `/logistics/warehouses`, `/logistics/returns`, `/s/[storeSlug]/returns-portal`)
- [x] **T-04** — Tests PGlite y UI (`tests/integration/advanced-logistics.test.ts` + `tests/unit/advanced-logistics-ui.test.tsx`), `tsc --noEmit`, `vitest run`, `next build` + `specs/README.md` y commit en español
