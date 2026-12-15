# Tareas: 017 — Comercio con IA
> **Plan de referencia:** [`specs/017-commerce-ai/plan.md`](plan.md)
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

- [x] **T-01** — Migración `drizzle/0016_commerce_ai.sql`, 2 tablas en `src/shared/db/schema.ts` y `CommerceAiService` con cuotas por plan, generador editorial/visual, asistente de madurez, predicción de demanda y recomendaciones
- [x] **T-02** — Endpoints `/api/stores/[storeSlug]/ai` y `/api/s/[storeSlug]/recommendations` + navegación Merchant Admin
- [x] **T-03** — Las 3 vistas UI OBSIDIAN (`/stores/[storeSlug]/ai`, `/ai/copywriter`, `/ai/forecast`)
- [x] **T-04** — Tests PGlite y UI (`tests/integration/commerce-ai.test.ts` + `tests/unit/commerce-ai-ui.test.tsx`), `tsc --noEmit`, `vitest run` + actualización de `specs/README.md` y commit en español
