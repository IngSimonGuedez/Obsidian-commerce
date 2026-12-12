# Tareas: 004 — Panel del Comerciante: Core, Configuración, Seguridad y Soporte
> **Plan de referencia:** [`specs/004-merchant-core-and-settings/plan.md`](plan.md)
> **Inicio:** 2026-12-11 | **Estado:** EN EJECUCIÓN (3 / 5)

---

## Progreso General

```text
Total:       5 tareas
Completadas: 3
En curso:    0
Pendientes:  2
```

---

## Bloque 1: Esquema Relacional Multi-tenant y Migración SQL `0002`

- [x] **T-01** — Extender esquema Drizzle (`store_settings`, `store_daily_metrics`, `merchant_notifications`, `support_tickets`, `support_ticket_messages`, `stores.paid_orders_count`, `users.phone`, `users.preferred_locale`), añadir errores de dominio de `004` y generar/aplicar migración SQL `0002_merchant_core_and_settings.sql`
  - **Archivos:** `src/shared/db/schema.ts`, `src/shared/domain/errors.ts`, `drizzle/0002_merchant_core_and_settings.sql`, `drizzle/meta/_journal.json`
  - **Tests requeridos:** Aplicación limpia de migraciones `0000` + `0001` + `0002` sobre PostgreSQL real (`PGlite` y servidor local)
  - **Dependencias:** ninguna

---

## Bloque 2: Servicios de Dominio del Comerciante, Seguridad y Aislamiento

- [x] **T-02** — Implementar `store-settings.service.ts` (`#063` + `#067` + candado `CB-01` + RBAC `CB-03`), `merchant-dashboard.service.ts` (`#028` KPIs comparativos sin `NaN%` + checklist de activación), `notifications.service.ts` (`#029`), `support-tickets.service.ts` (`#090` con hilo aislado por `store_id`), `account.service.ts` (`#091` + `#092` revocación remota `CB-02`) e inicializar ajustes/notificación base en `onboarding.service.ts`
  - **Archivos:** `src/modules/tenants/store-settings.service.ts`, `src/modules/analytics/merchant-dashboard.service.ts`, `src/modules/platform-ops/notifications.service.ts`, `src/modules/platform-ops/support-tickets.service.ts`, `src/modules/identity/account.service.ts`, `src/modules/tenants/onboarding.service.ts`
  - **Tests requeridos:** `tests/integration/merchant-core-and-settings.test.ts` verificando camino feliz, `CB-01`, `CB-02`, `CB-03` y pruebas negativas cruzadas *Tenant A vs Tenant B*
  - **Dependencias:** T-01

---

## Bloque 3: Endpoints REST Tipados con `Zod` y Guardias Multi-tenant

- [x] **T-03** — Construir Route Handlers en `src/app/api/stores/[storeSlug]/*` (`dashboard`, `notifications`, `settings/general`, `settings/taxes`, `support/tickets`, `support/tickets/[ticketId]/messages`) y `src/app/api/account/*` (`profile`, `password`, `sessions`) con validación `Zod`, sesión `HttpOnly` y códigos HTTP exactos (`400`, `401`, `403`, `404`, `409`)
  - **Archivos:** `src/app/api/stores/[storeSlug]/**`, `src/app/api/account/**`
  - **Tests requeridos:** Validación de contratos y aislamiento de rutas por miembro autorizado
  - **Dependencias:** T-02

---

## Bloque 4: Shell de 10 Secciones y las 7 Pantallas Originales OBSIDIAN

- [ ] **T-04** — Construir `MerchantWorkspaceShell` (menú jerárquico de 10 secciones, selector rápido de tienda, estado de plan y `Ctrl + K` contextual) y las 7 vistas compositivas distintas (`#028` Dashboard, `#029` Notificaciones, `#063` Configuración general, `#067` Impuestos con simulador `Money`, `#090` Tickets maestro-detalle, `#091` Perfil y `#092` Seguridad/Sesiones con `SplitConfirmDialog`) conectadas a `src/app/stores/[storeSlug]/**`
  - **Archivos:** `src/modules/merchant-admin/**`, `src/app/stores/[storeSlug]/**`
  - **Tests requeridos:** `tests/unit/merchant-admin-ui.test.tsx` validando las 10 secciones del menú, checklist guiado sin `NaN%`, cálculo vivo de impuestos y bloqueo visual de moneda
  - **Dependencias:** T-03

---

## Bloque 5: Auditoría `impeccable` + `obsidian-art-direction`, Typecheck y Cierre SDD-004

- [ ] **T-05** — Auditar las 7 pantallas y el shell frente a `craft-floor.md` y `anti-generic-rules.md` (contraste WCAG AA, cero *kickers*, foco teclado, `tabular-nums`, `prefers-reduced-motion`), ejecutar `tsc --noEmit` (`0` errores) + suite completa Vitest + migración en PostgreSQL local y cerrar `004-merchant-core-and-settings`
  - **Dependencias:** T-04
