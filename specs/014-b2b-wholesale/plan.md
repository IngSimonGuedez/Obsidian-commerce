# Plan de Implementación: 014 — Comercio B2B Mayorista, Listas de Precios, Volumen, Cotizaciones (RFQ) y Cuentas Empresariales
> **Spec de referencia:** [`specs/014-b2b-wholesale/spec.md`](spec.md)
> **Fecha:** 2026-12-15 | **Architect Agent:** Fase 3 (Épica 014)

---

## 1. Arquitectura de Datos (`drizzle/0013_b2b_wholesale_rfq_and_accounts.sql` + `src/shared/db/schema.ts`)

Se añaden **4 tablas** multi-tenant indexadas por `store_id`:
1. `b2b_price_lists`: `id`, `store_id`, `name`, `code`, `discount_basis_points`, `min_order_amount_minor`, `payment_terms` (`PREPAID` | `NET_15` | `NET_30` | `NET_60`), `is_active`, `created_at`.
2. `b2b_volume_tiers`: `id`, `store_id`, `price_list_id`, `variant_id` (opcional, `null` = regla para todo el catálogo de esa lista), `min_quantity`, `unit_price_minor` (opcional), `discount_basis_points`, `created_at`.
3. `b2b_company_accounts`: `id`, `store_id`, `company_name`, `tax_id`, `contact_name`, `contact_email`, `contact_phone`, `price_list_id`, `credit_limit_minor`, `credit_used_minor`, `approval_status` (`PENDING` | `APPROVED` | `REJECTED` | `SUSPENDED`), `requires_order_approval`, `order_approval_threshold_minor`, `created_at`, `updated_at`.
4. `b2b_rfq_quotes`: `id`, `store_id`, `quote_number`, `company_account_id` (opcional para prospectos B2B), `company_name`, `requester_name`, `requester_email`, `currency_code`, `status` (`SUBMITTED` | `QUOTED` | `PENDING_APPROVAL` | `APPROVED` | `REJECTED`), `payment_terms`, `items_json`, `retail_subtotal_minor`, `wholesale_total_minor`, `notes`, `valid_until`, `approved_by_user_id`, `created_at`, `updated_at`.

---

## 2. Servicio de Dominio (`src/modules/b2b/b2b-wholesale.service.ts`)

- `computeWholesaleUnitMinor({ retailUnitMinor, quantity, listDiscountBps, tiers })`: función pura con `BigInt` para cálculo exacto por escalón `min_quantity` y `basis_points`.
- `B2bWholesaleService`:
  - `getMerchantWorkspace(actorUserId, storeSlug)`
  - `getPublicWholesaleCatalog(storeSlug)`
  - `createPriceList` / `createVolumeTier`
  - `registerCompanyApplication` (público) / `createOrApproveCompanyAccount` (merchant) / `updateCompanyStatus`
  - `submitRfqQuote` (público o merchant)
  - `quoteRfq` (`SUBMITTED` → `QUOTED` o `PENDING_APPROVAL`)
  - `approveRfq` (valida `CB-01` plan, `CB-04` mínimo de lista, `CB-03` cupo de crédito en transacción y registra `audit_logs`)
  - `rejectRfq`

---

## 3. Endpoints API, Navegación y Pantallas UI OBSIDIAN

- **APIs:**
  - `/api/stores/[storeSlug]/b2b` (`GET`, `POST`)
  - `/api/s/[storeSlug]/b2b` (`GET`, `POST`)
- **Navegación:** Sección B2B Mayorista integrada en `MERCHANT_TEN_SECTIONS` (`Ventas` / `.03` con acceso directo a Cuentas B2B, Listas Mayoristas, Cotizaciones RFQ y Aprobaciones) + enlace `Mayoristas B2B` en el footer/navegación de Storefront si la tienda está activa.
- **UI OBSIDIAN:**
  - `src/modules/b2b/ui/merchant-b2b-suite.tsx` (`/b2b`, `/b2b/price-lists`, `/b2b/quotes`, `/b2b/approvals`)
  - `src/modules/b2b/ui/storefront-wholesale-portal-view.tsx` (`/s/[storeSlug]/wholesale`)
