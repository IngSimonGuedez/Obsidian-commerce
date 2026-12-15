# Plan de Implementación: 016 — Logística Avanzada
> **Spec de referencia:** [`specs/016-advanced-logistics/spec.md`](spec.md)
> **Fecha:** 2026-12-15 | **Architect Agent:** Fase 3 (Épica 016)

---

## 1. Esquema SQL (`drizzle/0015_advanced_logistics.sql` + `src/shared/db/schema.ts`)

1. `logistics_carrier_connections`: `store_id`, `carrier_code`, `account_reference`, `mode`, `base_rate_minor`, `per_500g_minor`, `is_active` · único `(store_id, carrier_code)`.
2. `logistics_shipments`: `store_id`, `order_id`, `direction` (`OUTBOUND`/`RETURN`), `carrier_code`, `origin_branch_id`, `tracking_number` (único), `status`, dimensiones y pesos en enteros (`weight_grams`, `length_cm`, `width_cm`, `height_cm`, `billable_weight_grams`), `rate_minor`, `currency_code`, `recipient_name`, `destination_json`, `return_reason`, `events_json`.
3. `logistics_stock_transfers`: `store_id`, `from_branch_id`, `to_branch_id`, `variant_id`, `quantity`, `created_by_user_id`.

Los almacenes reutilizan `store_branches` + `branch_variant_stock` (Épica 015).

---

## 2. Dominio (`src/modules/logistics/advanced-logistics.service.ts`)

- Funciones puras: `computeBillableWeightGrams()`, `computeShippingRateMinor()`, `isValidShipmentTransition()`.
- `AdvancedLogisticsService`: `getWorkspace`, `connectCarrier`, `createShipmentLabel`, `advanceTracking`, `transferWarehouseStock`, `getPublicReturnsPortal`, `requestPublicReturn`.

---

## 3. API, Navegación y UI OBSIDIAN

- **API:** `/api/stores/[storeSlug]/logistics` (`GET`, `POST`) y `/api/s/[storeSlug]/returns` (`GET`, `POST`).
- **Navegación:** 4 accesos en la sección `.03 Ventas` del Merchant Admin + enlace `Devoluciones` en el footer del Storefront.
- **UI:** `src/modules/logistics/ui/merchant-logistics-suite.tsx` y `src/modules/logistics/ui/storefront-returns-portal-view.tsx`.
