# Plan de Implementación: 015 — Punto de Venta (POS), Caja, Sucursales y Stock Unificado
> **Spec de referencia:** [`specs/015-pos-and-branches/spec.md`](spec.md)
> **Fecha:** 2026-12-15 | **Architect Agent:** Fase 3 (Épica 015)

---

## 1. Esquema SQL (`drizzle/0014_pos_and_branches.sql` + `src/shared/db/schema.ts`)

4 tablas multi-tenant indexadas por `store_id`:
1. `store_branches`: sucursales físicas (`store_id`, `name`, `code`, `address`, `city`, `country_code`, `is_default`, `is_active`).
2. `branch_variant_stock`: asignación de stock por sucursal y variante (`store_id`, `branch_id`, `variant_id`, `stock_on_hand`).
3. `pos_cash_registers`: turnos de caja (`store_id`, `branch_id`, `opened_by_user_id`, `closed_by_user_id`, `status`, `opening_float_minor`, `expected_cash_minor`, `counted_cash_minor`, `discrepancy_minor`, `notes`).
4. `pos_sales`: ventas presenciales (`store_id`, `branch_id`, `register_id`, `receipt_number`, `cashier_user_id`, `payment_method`, `currency_code`, `items_json`, `subtotal_minor`, `total_minor`, `tendered_minor`, `change_minor`).

---

## 2. Servicio de Dominio, API y UI OBSIDIAN

- **Servicio:** `src/modules/pos/pos-branches.service.ts` (`PosBranchesService`).
- **API:** `src/app/api/stores/[storeSlug]/pos/route.ts` (`GET`, `POST`).
- **UI OBSIDIAN:** `src/modules/pos/ui/merchant-pos-suite.tsx` + 3 rutas Next.js:
  - `/stores/[storeSlug]/pos`
  - `/stores/[storeSlug]/pos/registers`
  - `/stores/[storeSlug]/pos/branches`
