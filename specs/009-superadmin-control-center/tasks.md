# Tareas: 009 — Panel de Superadministrador SaaS (Gobierno Global)
> **Plan de referencia:** [`specs/009-superadmin-control-center/plan.md`](plan.md)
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

- [x] **T-01** — Migración `drizzle/0008_superadmin_platform_governance.sql`, tablas `saas_platform_plans` y `platform_global_settings` + campos de suspensión en `stores`, contratos Zod, `SuperadminService` (`RNF-01`, `RNF-02`, `RF-01`–`RF-03`, `CB-01`, `CB-02`) y bloqueo público de tiendas `SUSPENDED`
- [x] **T-02** — Endpoints `/api/admin/**`, contexto SSR `/admin` y `SuperadminWorkspaceShell` + vistas `#116` Dashboard global, `#117` Usuarios, `#118` Comercios y `#119` Detalle de tienda
- [x] **T-03** — Vistas y rutas `#120` Suscripciones, `#121` Planes comerciales, `#122` Facturación global, `#130` Tickets de soporte y `#133` Configuración global
- [x] **T-04** — Tests unitarios de UI y de integración SQL PGlite (`tests/unit/superadmin-ui.test.tsx` + `tests/integration/superadmin-control-center.test.ts`), `tsc --noEmit` (`0` errores), `vitest run` (`26/26` suites) y `next build` limpio + commit en español
