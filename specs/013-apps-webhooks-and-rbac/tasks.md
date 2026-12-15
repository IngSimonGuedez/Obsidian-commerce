# Tareas: 013 — Apps, Webhooks, RBAC Granular, 2FA y Monitoreo de Plataforma
> **Plan de referencia:** [`specs/013-apps-webhooks-and-rbac/plan.md`](plan.md)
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

- [x] **T-01** — Migración `drizzle/0012_apps_webhooks_rbac_and_security.sql`, 10 tablas en `src/shared/db/schema.ts`, `TwoFactorService`, `TeamRbacService`, `AppsAndWebhooksService` y `PlatformSecurityOpsService`
- [x] **T-02** — Endpoints API (`/api/auth/two-factor`, `/api/auth/team-invite`, `/api/stores/[storeSlug]/team-rbac`, `/api/stores/[storeSlug]/apps-webhooks`, `/api/admin/platform-ops`) + actualización de navegación en Sitio Comercial, Merchant Admin y Superadmin
- [x] **T-03** — Las 18 pantallas UI completas bajo dirección OBSIDIAN (`#008`, `#023`–`#025`, `#030`, `#079`–`#084`, `#126`, `#128`–`#129`, `#131`, `#135`–`#136`, `#138`)
- [x] **T-04** — Tests unitarios/UI y de integración SQL PGlite (`tests/unit/apps-webhooks-rbac-ui.test.tsx` + `tests/integration/apps-webhooks-rbac.test.ts`), `tsc --noEmit`, `vitest run` y `next build` limpio + actualización de `specs/README.md` y commit en español
