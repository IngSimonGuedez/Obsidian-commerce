# Plan Técnico: 007 — Carrito, Checkout, Pagos LATAM/Global, Pedidos y Clientes
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-13
> **Spec de referencia:** [`specs/007-checkout-orders-and-customers/spec.md`](spec.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Resumen de la Solución

Se implementa el dominio transaccional multi-tenant en `src/modules/orders-checkout/` y `src/modules/customers/`, respaldado por una nueva migración relacional PostgreSQL (`drizzle/0005_checkout_orders_and_customers.sql`) que añade configuración de pagos y envíos por tienda, cuentas/sesiones aisladas de compradores, pedidos con Instantánea Contable inmutable (`amount_minor` + ISO 4217), líneas de pedido, historial de eventos e idempotencia de pagos.

En la interfaz, el **Panel del Comerciante** activa los bloques `.03 Ventas` (`#039`–`#043`, `#045`), `.04 Clientes` (`#046`–`#047`) y las pantallas comerciales `#064` (Pagos) y `#065` (Envíos) dentro de `.09 Configuración`, diseñadas con composiciones asimétricas distintas bajo `obsidian-art-direction`. En el **Storefront Público** (`/s/[storeSlug]/*`), el comprador dispone de carrito persistente por tienda (`#100`), checkout reactivo con cálculo tributario exacto (`#101`), confirmación con recibo/instrucciones (`#102`), autenticación aislada (`#103`–`#104`), historial (`#107`) y seguimiento en vivo (`#108`).

---

## 2. Arquitectura General

```text
[Storefront UI: #098 / #100 / #101]           [Merchant Admin UI: #039-#047 / #064-#065]
               │                                                  │
               ▼                                                  ▼
   /api/s/[storeSlug]/checkout/*                  /api/stores/[storeSlug]/{orders,customers,
   /api/s/[storeSlug]/account/*                                           payments,shipping}
               │                                                  │
               └──────────────────────┬───────────────────────────┘
                                      ▼
                     [OrdersCheckoutService & CustomersService]
                       ├── PaymentProviderRegistry (Stripe / MercadoPago / Manual Sandbox)
                       ├── ShippingCalculator (Flat, FreeThreshold, Pickup, Digital=0)
                       ├── simulateJurisdictionalTax() (#067 Money minor units)
                       └── Transacción ACID PostgreSQL (Drizzle ORM)
                                      │
                                      ▼
    [PostgreSQL 16: store_payment_configs, store_shipping_methods, store_customers,
     store_customer_sessions, store_orders, store_order_items, store_order_events,
     catalog_product_variants, inventory_movements, merchant_notifications, audit_logs]
```

---

## 3. Decisiones Técnicas

| Decisión | Opción elegida | Alternativas consideradas | Justificación |
|----------|---------------|--------------------------|---------------|
| Carrito multi-tenant en navegador | Estado cliente sincronizado en `localStorage` bajo clave `obsidian_cart:${storeSlug}` + revalidación 100% autoritativa en servidor al cotizar/pagar | Tabla SQL de carritos efímeros en cada clic | Latencia 0ms al navegar catálogo, cero basura de sesiones anónimas en BD y seguridad total porque el servidor recalcula precios, stock e impuestos desde SQL en `/quote` y `/checkout` |
| Sesiones de comprador por tienda (`RF-03`) | Tabla `store_customer_sessions` (hash SHA-256) + cookie `HttpOnly` independiente `obsidian_buyer_${storeSlug}` con `Path=/` | Compartir `auth_sessions` global de comerciantes | Garantiza aislamiento criptográfico entre tiendas (`Tienda A` ≠ `Tienda B`) y permite al comerciante probar compras en su propia tienda en el mismo navegador sin pisar su sesión administrativa |
| Adaptadores de pago (`A2`) | Interfaz `PaymentProviderAdapter` con implementaciones `StripeAdapter`, `MercadoPagoAdapter` y `ManualTransferAdapter` (con ejecución Sandbox determinista local + endpoint webhook idempotente) | Acoplar SDK externo directo en el controlador | Cumple el Principio Constitucional 2.4, permite simular pago instantáneo (`PAID`), voucher asíncrono LATAM (`AWAITING_PAYMENT` `CB-02`) o rechazo sin requerir claves pagas |
| Concurrencia de stock (`RNF-01`) | Validación y actualización atómica dentro de `db.transaction()` verificando `stock_on_hand >= quantity` y registrando `inventory_movements` (`ORDER_RESERVATION` / `RETURN`) | Descuento asíncrono post-checkout | Impide sobreventas en la última unidad y mantiene trazabilidad contable exacta con el Kardex `#037` |

---

## 4. Modelos de Datos (`drizzle/0005_checkout_orders_and_customers.sql`)

1. **`store_payment_configs`** (`store_id` + `provider` unique):
   - `id` (UUID PK), `store_id` (FK `stores.id`), `provider` (`STRIPE | MERCADO_PAGO | MANUAL_TRANSFER`), `is_enabled` (`boolean`), `mode` (`SANDBOX | LIVE`), `display_name` (`varchar(120)`), `public_key` (`varchar(255)`), `instructions` (`text` para datos bancarios/efectivo), `updated_at` (`timestamptz`).
2. **`store_shipping_methods`** (`1:N` por `store_id`):
   - `id` (UUID PK), `store_id` (FK `stores.id`), `code` (`varchar(48)`), `name` (`varchar(120)`), `description` (`varchar(240)`), `method_type` (`STANDARD | EXPRESS | PICKUP`), `flat_rate_minor` (`integer`), `free_over_minor` (`integer`, nullable), `estimated_min_days` (`integer`), `estimated_max_days` (`integer`), `is_active` (`boolean`), `sort_order` (`integer`).
3. **`store_customers`** (`(store_id, email)` unique):
   - `id` (UUID PK), `store_id` (FK `stores.id`), `email` (`varchar(255)`), `full_name` (`varchar(160)`), `phone` (`varchar(48)`), `password_hash` (`text`, nullable: `null` para invitado puro, poblado al registrarse en `#103`), `default_shipping_address` (`jsonb`), `orders_count` (`integer`), `total_spent_minor` (`integer`), `last_order_at` (`timestamptz`), `created_at`, `updated_at`.
4. **`store_customer_sessions`**:
   - `id` (UUID PK), `store_id` (FK `stores.id`), `customer_id` (FK `store_customers.id`), `token_hash` (`varchar(64)` unique), `expires_at` (`timestamptz`), `revoked_at` (`timestamptz`), `created_at`.
5. **`store_orders`** (`(store_id, order_number)` unique + `(store_id, idempotency_key)` unique):
   - `id` (UUID PK), `store_id` (FK `stores.id`), `customer_id` (FK `store_customers.id`), `order_number` (`varchar(32)` ej. `ORD-2026-0001`), `lookup_token` (`varchar(48)` para acceso seguro guest a `#102`/`#108`), `idempotency_key` (`varchar(96)`), `status` (`AWAITING_PAYMENT | PAID | PROCESSING | SHIPPED | DELIVERED | CANCELLED`), `payment_status` (`PENDING | PAID | REFUNDED | FAILED`), `fulfillment_status` (`UNFULFILLED | PROCESSING | SHIPPED | DELIVERED | NOT_REQUIRED`), `currency_code` (`varchar(3)`), `subtotal_minor`, `tax_minor`, `tax_rate_bps`, `tax_label`, `tax_inclusive`, `shipping_minor`, `platform_fee_minor` (`0`), `total_minor`, `requires_shipping` (`boolean`), `shipping_method_name`, `shipping_address` (`jsonb`), `buyer_email`, `buyer_name`, `buyer_phone`, `buyer_notes`, `payment_provider`, `payment_reference`, `payment_instructions`, `tracking_company`, `tracking_number`, `stock_deducted` (`boolean`), `stock_restored` (`boolean`), `paid_at`, `shipped_at`, `delivered_at`, `cancelled_at`, `created_at`, `updated_at`.
6. **`store_order_items`**:
   - `id` (UUID PK), `order_id` (FK `store_orders.id`), `store_id` (FK `stores.id`), `product_id` (FK `catalog_products.id` ON DELETE SET NULL), `variant_id` (FK `catalog_product_variants.id` ON DELETE SET NULL), `product_title`, `variant_title`, `sku`, `product_kind` (`PHYSICAL | DIGITAL`), `image_url`, `digital_delivery_url`, `unit_price_minor`, `quantity`, `line_total_minor`.
7. **`store_order_events`**:
   - `id` (UUID PK), `order_id` (FK `store_orders.id`), `store_id` (FK `stores.id`), `actor_type` (`BUYER | MERCHANT | WEBHOOK | SYSTEM`), `title` (`varchar(160)`), `detail` (`text`), `created_at` (`timestamptz`).

---

## 5. Estructura de Módulos y Rutas

```text
src/
├── modules/
│   ├── orders-checkout/
│   │   ├── payment-adapters.ts          # PaymentProviderAdapter (Stripe, MercadoPago, ManualTransfer)
│   │   ├── checkout-calculator.ts       # Cálculo isomórfico de subtotal, envío, umbral gratis e impuestos
│   │   ├── api-contracts.ts             # Esquemas Zod para checkout, pagos, envíos y transiciones de pedido
│   │   ├── orders-checkout.service.ts   # Checkout ACID, webhooks idempotentes, pedidos, recibos y seed demo
│   │   ├── cart-store.ts                # Estado reactivo multi-tenant de carrito por storeSlug
│   │   └── ui/
│   │       ├── merchant-orders-view.tsx         # #039, #041, #042, #043, #045 listado + pipeline
│   │       ├── merchant-order-detail-view.tsx   # #040 detalle asimétrico + #045 factura imprimible
│   │       ├── payment-settings-view.tsx        # #064 matriz de pasarelas Stripe / MP / Manual
│   │       ├── shipping-settings-view.tsx       # #065 estudio de envíos y umbral gratis
│   │       ├── storefront-cart-view.tsx         # #100 carrito público
│   │       ├── storefront-checkout-view.tsx     # #101 checkout guest/registrado
│   │       └── storefront-order-tracking.tsx    # #102 confirmación y #108 seguimiento en vivo
│   └── customers/
│       ├── buyer-auth.ts                # Cookies HttpOnly por tienda (obsidian_buyer_<slug>)
│       ├── customers.service.ts         # Registro/login comprador (#103-#104), directorio y LTV (#046-#047)
│       └── ui/
│           ├── merchant-customers-view.tsx      # #046 directorio con cinta LTV
│           ├── merchant-customer-detail-view.tsx# #047 expediente editorial del cliente
│           └── storefront-buyer-portal.tsx      # #103, #104 y #107 portal del comprador
```

---

## 6. Estrategia de Testing

| Tipo | Archivo | Cobertura Clave |
|------|---------|-----------------|
| Unitario | `tests/unit/checkout-calculator.test.ts` | Umbral de envío gratis, exención en carritos 100% digitales (`CB-03`), impuestos incluidos/excluidos en CLP (0 dec.) y USD/COP/MXN, adaptadores de pago |
| Unitario UI | `tests/unit/orders-and-checkout-ui.test.tsx` | Flujo UI de `#039`/`#040` (restitución de stock en cancelación + recibo `#045`) y `#100`/`#101` (cambio de envío/pasarela y aviso `CB-01`) |
| Integración SQL | `tests/integration/checkout-orders-and-customers.test.ts` | Prevención de sobreventa concurrente (`RNF-01`), drift de precio/stock (`CB-01`), pago asíncrono LATAM (`CB-02`), aislamiento de cuentas de comprador entre `Tienda A` y `Tienda B` (`RF-03`), vínculo guest→registrado (`CB-04`) e idempotencia |
