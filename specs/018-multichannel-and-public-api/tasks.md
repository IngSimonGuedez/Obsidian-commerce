# Tareas: 018 — Venta Multicanal, Multi-Storefront y Public API v1
> **Plan de referencia:** [`specs/018-multichannel-and-public-api/plan.md`](plan.md)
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

- [x] **T-01** — Migración `drizzle/0017_multichannel_and_public_api.sql`, 2 tablas en `src/shared/db/schema.ts` y `MultichannelPublicApiService` + `buildOpenApi31Spec`
- [x] **T-02** — Endpoints `/api/stores/[storeSlug]/multichannel`, `/api/v1/catalog`, `/api/v1/orders`, `/api/v1/openapi` + navegación Merchant Admin
- [x] **T-03** — Las 3 vistas UI OBSIDIAN (`/stores/[storeSlug]/channels`, `/channels/storefronts`, `/channels/developers`)
- [x] **T-04** — Tests PGlite y UI (`tests/integration/multichannel-and-public-api.test.ts` + `tests/unit/multichannel-and-public-api-ui.test.tsx`), `tsc --noEmit`, `vitest run`, cierre de `specs/README.md` y commit final en español
