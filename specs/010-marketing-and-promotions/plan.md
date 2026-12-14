# Plan Técnico: 010 — Marketing, Promociones, Fidelización, Devoluciones y Portal del Comprador
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-14
> **Spec de referencia:** [`specs/010-marketing-and-promotions/spec.md`](spec.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Persistencia (`drizzle/0009_marketing_promotions_and_retention.sql`)

1. Extensión de `store_customers` para `#055`, `#106` y `#109`:
   - `loyalty_points_balance` (`integer` default `0`)
   - `saved_addresses` (`jsonb` array tipado `BuyerSavedAddress[]` default `'[]'`)
2. Tablas multi-tenant por comercio (`store_id` FK a `stores.id` `ON DELETE CASCADE`):
   - `store_coupons` (`#051`)
   - `store_promotions` (`#052`)
   - `store_abandoned_carts` (`#053`)
   - `store_campaigns` (`#054`)
   - `store_loyalty_configs` (`#055`)
   - `store_product_reviews` (`#049`)
   - `store_return_requests` (`#044`)
3. Tabla global Superadmin (`#124`):
   - `saas_platform_coupons`

---

## 2. Módulos y Servicios (`src/modules/marketing/`)

- `promotion-evaluator.ts`: Evaluador puro determinista en enteros menores (`evaluateStoreCoupon`, `evaluateAutomaticPromotions`, `computeCustomerSegments`).
- `api-contracts.ts`: Esquemas Zod para cupones, promociones, carritos abandonados, campañas, fidelización, moderación de reseñas, devoluciones, perfil/direcciones del comprador y cupones SaaS.
- `marketing.service.ts` (`MarketingService`):
  - Hub de métricas `#050` + CRUD/acciones de `#051`–`#055`, `#048`, `#049` y `#044` (con reverso Kardex `RETURN` atómico e idempotente `CB-02`).
  - Métodos de portal del comprador (`#106` actualización de perfil y puntos, `#109` libreta de direcciones guardadas, envío público de reseña verificada).
  - Métodos Superadmin `#124` (`listSaasCoupons`, `createSaasCoupon`, `toggleSaasCoupon`) protegidos con `PLATFORM_SUPERADMIN` y `audit_logs`.
- `wishlist-store.ts`: Almacén reactivo aislado por comercio (`obsidian_wishlist_${storeSlug}`) para `#099` Favoritos, integrado con `StorefrontHeaderActions`.

---

## 3. Navegación y 13 Vistas Split Enterprise / Editorial Storefront

- Activación de `.05 Marketing` (`#050`–`#055`), expansión de `.03 Ventas` (`#044`) y `.04 Clientes` (`#048`, `#049`) en `src/modules/merchant-admin/navigation.ts`.
- Enlace `#124` `Cupones SaaS` (`/admin/coupons`) en `SuperadminWorkspaceShell`.
- 9 vistas Merchant Admin, 3 vistas Buyer Storefront (`#099`, `#106`, `#109`) y 1 vista Superadmin (`#124`).

---

## 4. Pruebas Automatizadas

- `tests/unit/marketing-and-promotions-ui.test.tsx`: Evaluador puro de cupones (`CB-01`), vistas de Marketing (`#050`–`#055`), Wishlist aislada (`#099`) y Cupones SaaS (`#124`).
- `tests/integration/marketing-and-promotions.test.ts` (PGlite SQL): Aislamiento multi-tenant de cupones (`CB-03`), flujo ACID de devolución `#044` con reposición de stock en Kardex + bloqueo de doble aprobación (`CB-02`), moderación de reseñas `#049`, libreta de direcciones del comprador `#109` y gobierno Superadmin de cupones SaaS `#124`.
