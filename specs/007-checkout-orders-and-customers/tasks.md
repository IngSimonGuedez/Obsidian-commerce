# Tareas: 007 — Carrito, Checkout, Pagos LATAM/Global, Pedidos y Clientes
> **Plan de referencia:** [`specs/007-checkout-orders-and-customers/plan.md`](plan.md)
> **Inicio:** 2026-12-13 | **Estado:** COMPLETADA (5/5)

---

## Progreso General

```text
Total:       5 tareas
Completadas: 5
En curso:    0
Pendientes:  0
```

---

## Tareas Atómicas

- [x] **T-01** — Migración SQL `drizzle/0005_checkout_orders_and_customers.sql`, tablas Drizzle en `src/shared/db/schema.ts`, motor puro `checkout-calculator.ts`, `payment-adapters.ts` (`Stripe`, `Mercado Pago`, `Transferencia Manual`), contratos Zod y servicios `CustomersService` + `OrdersCheckoutService` (checkout ACID, Kardex `ORDER_RESERVATION`/`RETURN`, LTV, webhooks idempotentes y sembrador de pedidos demo con las 20 piezas reales)
  - **Archivos:** `drizzle/0005_checkout_orders_and_customers.sql`, `src/shared/db/schema.ts`, `src/modules/orders-checkout/{checkout-calculator,payment-adapters,api-contracts,orders-checkout.service}.ts`, `src/modules/customers/{buyer-auth,customers.service}.ts`

- [x] **T-02** — Endpoints API del comerciante (`/api/stores/[storeSlug]/{orders,customers,settings/payments,settings/shipping}`) y del comprador (`/api/s/[storeSlug]/{checkout,checkout/quote,webhooks/payments,orders/[orderNumber],account/register,account/login,account/logout,account/me}`), más activación de `.03 Ventas`, `.04 Clientes` y enlaces `#064`/`#065` en `src/modules/merchant-admin/navigation.ts` y métricas reales en Dashboard `#028`
  - **Archivos:** `src/app/api/stores/[storeSlug]/**`, `src/app/api/s/[storeSlug]/**`, `src/modules/merchant-admin/navigation.ts`, `src/modules/merchant-admin/dashboard.service.ts`

- [x] **T-03** — Vistas del Panel del Comerciante bajo diseño Split Enterprise (`obsidian-art-direction`) con composiciones diferenciadas: `#039`/`#041`–`#043` Pipeline y Libro de Pedidos, `#040` Expediente de Pedido + `#045` Factura/Comprobante Imprimible, `#046` Directorio de Clientes con cinta LTV, `#047` Perfil Editorial del Cliente, `#064` Matriz de Pasarelas de Pago y `#065` Estudio de Tarifas de Envío
  - **Archivos:** `src/modules/orders-checkout/ui/{merchant-orders-view,merchant-order-detail-view,payment-settings-view,shipping-settings-view}.tsx`, `src/modules/customers/ui/{merchant-customers-view,merchant-customer-detail-view}.tsx`, `src/app/stores/[storeSlug]/{orders,customers,settings/payments,settings/shipping}/**`

- [x] **T-04** — Experiencia Transaccional del Comprador en Storefront (`/s/[storeSlug]/*`): estado multi-tenant `cart-store.ts`, contador vivo de carrito y acceso a cuenta en `StorefrontShell`, botón real `"Añadir al carrito"` en `#098`, `#100` Carrito de compras, `#101` Checkout Guest/Registrado con cálculo tributario y pasarelas Sandbox, `#102` Confirmación de compra, `#103`–`#104` Registro/Login del comprador, `#107` Mis pedidos y `#108` Seguimiento de pedido en vivo
  - **Archivos:** `src/modules/orders-checkout/cart-store.ts`, `src/modules/storefront/ui/{storefront-shell,storefront-product-detail}.tsx`, `src/modules/orders-checkout/ui/{storefront-cart-view,storefront-checkout-view,storefront-order-tracking}.tsx`, `src/modules/customers/ui/storefront-buyer-portal.tsx`, `src/app/s/[storeSlug]/{cart,checkout,account,orders}/**`

- [x] **T-05** — Suite completa de tests unitarios, UI y de integración PostgreSQL (`PGlite`) para Épica 007 (`checkout-calculator.test.ts`, `orders-and-checkout-ui.test.tsx`, `checkout-orders-and-customers.test.ts`), auditoría visual anti-IA con `impeccable`, `tsc --noEmit` (`0` errores), `vitest run` (`20/20` archivos · `73/73` tests) y `next build` limpio + commit en español
  - **Archivos:** `tests/unit/checkout-calculator.test.ts`, `tests/unit/orders-and-checkout-ui.test.tsx`, `tests/integration/checkout-orders-and-customers.test.ts`
