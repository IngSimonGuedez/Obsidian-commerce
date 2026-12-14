# Tareas: 008 — Planes Comerciales, Suscripciones y Facturación SaaS
> **Plan de referencia:** [`specs/008-saas-subscriptions-and-billing/plan.md`](plan.md)
> **Inicio:** 2026-12-13 | **Estado:** COMPLETADA (4/4)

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

- [x] **T-01** — Migración `drizzle/0006_saas_subscriptions_and_billing.sql`, tablas Drizzle en `src/shared/db/schema.ts`, catálogo oficial USD en `plan-entitlements.ts`, contratos Zod y `BillingSaasService` (trial 14 días sin tarjeta, upgrade/downgrade no destructivo, `PAST_DUE` 7 días de gracia, cancelación a fin de ciclo, bóveda tokenizada y webhooks idempotentes)
- [x] **T-02** — Endpoints API (`/api/stores/[storeSlug]/billing/**` y `/api/webhooks/billing`) + activación del módulo `.10 Mi suscripción` (`#085`–`#088`) en `src/modules/merchant-admin/navigation.ts`
- [x] **T-03** — Vistas Split Enterprise animadas: `#085` Mi plan (`/billing`), `#086` Cambiar de plan (`/billing/plans`), `#087` Historial de facturación con recibo imprimible (`/billing/invoices`) y `#088` Métodos de pago de la suscripción (`/billing/payment-methods`)
- [x] **T-04** — Tests unitarios, UI y de integración SQL PGlite (`tests/unit/saas-billing-ui.test.tsx` + `tests/integration/saas-subscriptions-and-billing.test.ts`), `tsc --noEmit` (`0` errores), `vitest run` (`22/22` archivos · `81/81` tests) y `next build` limpio + commits en español
