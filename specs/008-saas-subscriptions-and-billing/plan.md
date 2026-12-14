# Plan Técnico: 008 — Planes Comerciales, Suscripciones y Facturación SaaS
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-13
> **Spec de referencia:** [`specs/008-saas-subscriptions-and-billing/spec.md`](spec.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Modelo de Datos (`drizzle/0006_saas_subscriptions_and_billing.sql`)

1. **`saas_subscriptions`** (`1:1` por `store_id` unique):
   - `id` (UUID PK), `store_id` (FK `stores.id` ON DELETE CASCADE), `plan_tier` (`FREE | STARTER | PROFESSIONAL | ENTERPRISE`), `billing_interval` (`MONTHLY | YEARLY`), `status` (`TRIALING | ACTIVE | PAST_DUE | CANCELED`), `billing_provider` (`STRIPE_BILLING | MERCADO_PAGO_SUBSCRIPTIONS`), `price_usd_minor` (`integer`), `trial_used` (`boolean`), `trial_ends_at` (`timestamptz`), `current_period_start` (`timestamptz`), `current_period_end` (`timestamptz`), `grace_period_ends_at` (`timestamptz`), `cancel_at_period_end` (`boolean`), `last_idempotency_key` (`varchar(96)`), `updated_at` (`timestamptz`).
2. **`saas_payment_methods`** (`1:N` por `store_id`):
   - `id` (UUID PK), `store_id` (FK `stores.id`), `provider` (`STRIPE_BILLING | MERCADO_PAGO_SUBSCRIPTIONS`), `brand` (`varchar(32)`), `last4` (`varchar(4)`), `exp_month` (`integer`), `exp_year` (`integer`), `holder_name` (`varchar(160)`), `provider_token` (`varchar(160)`), `is_default` (`boolean`), `created_at` (`timestamptz`).
3. **`saas_billing_invoices`** (`1:N` por `store_id`):
   - `id` (UUID PK), `store_id` (FK `stores.id`), `invoice_number` (`varchar(40)` unique), `plan_tier` (`varchar(24)`), `billing_interval` (`varchar(16)`), `amount_minor` (`integer`), `currency_code` (`varchar(3)` `'USD'`), `status` (`PAID | PAST_DUE | VOID`), `billing_provider` (`varchar(32)`), `payment_method_label` (`varchar(80)`), `description` (`varchar(220)`), `period_start` (`timestamptz`), `period_end` (`timestamptz`), `paid_at` (`timestamptz`), `created_at` (`timestamptz`).
4. **`saas_billing_webhook_events`**:
   - `id` (UUID PK), `provider` (`varchar(32)`), `provider_event_id` (`varchar(128)`), `store_id` (FK `stores.id`), `processed_at` (`timestamptz`), unique `(provider, provider_event_id)`.

---

## 2. Arquitectura Modular (`src/modules/billing/`)

- `src/modules/billing/plan-entitlements.ts` — Catálogo oficial de planes en USD (`SAAS_PLANS_CATALOG`), `PLAN_ENTITLEMENTS_MAP`, cálculo de ahorro anual (`20%`) y evaluación no destructiva de exceso de cupo (`evaluatePlanDowngradeImpact`).
- `src/modules/billing/api-contracts.ts` — Esquemas Zod para cambio de plan, activación de trial, cancelación/reactivación a fin de ciclo, alta de método de pago tokenizado, pago de factura vencida y webhooks SaaS.
- `src/modules/billing/billing-saas.service.ts` — Servicio transaccional `BillingSaasService`:
  - `getSubscriptionWorkspace` (`#085`–`#088` telemetría de consumo real contra productos activos, miembros y tiendas)
  - `changeStorePlan` (idempotente `CB-01`, trial 14 días sin tarjeta `A5`, sincronización `stores.plan_tier`, emisión de factura USD y `audit_logs`)
  - `setCancelAtPeriodEnd` (`CB-02` cancelar o reactivar renovación)
  - `addPaymentMethod` / `setDefaultPaymentMethod` / `removePaymentMethod` (`#088` bóveda tokenizada)
  - `processRecurringWebhook` / `retryPastDueInvoice` (`RF-02` `PAST_DUE` 7 días de gracia -> `ACTIVE`)
- `src/modules/billing/ui/` — Vistas Split Enterprise con coreografía GPU:
  - `billing-overview-view.tsx` (`#085` Mi plan)
  - `change-plan-view.tsx` (`#086` Cambiar de plan)
  - `billing-invoices-view.tsx` (`#087` Historial de facturación + recibo imprimible)
  - `billing-payment-methods-view.tsx` (`#088` Métodos de pago de la suscripción)

---

## 3. Rutas HTTP y Activación en Sidebar

- Activar `.10 Mi suscripción` en `src/modules/merchant-admin/navigation.ts` con sus 4 enlaces directos (`#085`, `#086`, `#087`, `#088`) y `resolveActiveSectionId` para `/billing`.
- Endpoints API:
  - `GET /api/stores/[storeSlug]/billing`
  - `POST /api/stores/[storeSlug]/billing/change-plan`
  - `POST /api/stores/[storeSlug]/billing/cancel`
  - `POST /api/stores/[storeSlug]/billing/payment-methods` & `PATCH/DELETE /api/stores/[storeSlug]/billing/payment-methods/[methodId]`
  - `POST /api/stores/[storeSlug]/billing/invoices/[invoiceId]/pay`
  - `POST /api/webhooks/billing`
