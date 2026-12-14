# Especificación: 007 — Carrito, Checkout, Pagos LATAM/Global, Pedidos y Clientes
> **Estado:** APROBADO
> **Versión:** 2.0.0 | **Fecha:** 2026-12-13
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** 2026-12-13 (Respuestas A1–A5)

---

## 1. Contexto y Motivación

Esta épica materializa el **motor transaccional completo** de cada comercio en la plataforma: conecta las piezas reales del catálogo (`005`) y el escaparate público multi-tenant (`006`) con un carrito aislado por tienda, un checkout de alta conversión preparado para Latinoamérica y mercados globales, adaptadores desacoplados de pago, reglas de envío físico/digital, control de pedidos con comprobante imprimible y directorio automático de clientes con LTV.

**Páginas del Catálogo Maestro cubiertas en esta épica (17 páginas):**
- **Panel del Comerciante (`/stores/[storeSlug]/*`):**
  - `#039` Todos los pedidos (`/stores/[storeSlug]/orders`)
  - `#040` Detalles del pedido (`/stores/[storeSlug]/orders/[orderId]`)
  - `#041` Pedidos pendientes (`/stores/[storeSlug]/orders?status=pending`)
  - `#042` Pedidos enviados (`/stores/[storeSlug]/orders?status=shipped`)
  - `#043` Pedidos cancelados (`/stores/[storeSlug]/orders?status=cancelled`)
  - `#045` Facturas y comprobantes (`/stores/[storeSlug]/orders/[orderId]?view=receipt` + vista dedicada de impresión fiscal)
  - `#046` Directorio de clientes (`/stores/[storeSlug]/customers`)
  - `#047` Perfil del cliente (`/stores/[storeSlug]/customers/[customerId]`)
  - `#064` Métodos de pago (`/stores/[storeSlug]/settings/payments`)
  - `#065` Métodos de envío (`/stores/[storeSlug]/settings/shipping`)
- **Tienda Pública del Comprador (`/s/[storeSlug]/*`):**
  - `#100` Carrito de compras (`/s/[storeSlug]/cart`)
  - `#101` Checkout (`/s/[storeSlug]/checkout`)
  - `#102` Confirmación de compra (`/s/[storeSlug]/checkout/success/[orderNumber]`)
  - `#103` Registro del comprador (`/s/[storeSlug]/account/register`)
  - `#104` Login del comprador (`/s/[storeSlug]/account/login`)
  - `#107` Mis pedidos (`/s/[storeSlug]/account/orders`)
  - `#108` Detalles y seguimiento del pedido (`/s/[storeSlug]/orders/[orderNumber]`)

---

## 2. Decisiones Aprobadas por el Tech Lead

1. **Adaptadores de Pago LATAM/Global (`A2`):**
   - Arquitectura `PaymentProviderAdapter` con **3 proveedores habilitables por tienda** en `#064`:
     - `STRIPE` (tarjetas internacionales crédito/débito).
     - `MERCADO_PAGO` (tarjetas LATAM, QR y flujo asíncrono en efectivo/transferencia tipo OXXO/Efecty/PagoEfectivo para cubrir `CB-02`).
     - `MANUAL_TRANSFER` (transferencia bancaria / pago móvil / contraentrega con instrucciones del comercio y verificación manual desde `#040`).
   - Modo **Sandbox local 100% funcional** sin exigir llaves externas de pago para operar y probar todo el ciclo end-to-end.
2. **Política de Comisión e Inventario (`A3`):**
   - **0% de comisión propia del SaaS** por transacción en todos los planes (`platform_fee_minor = 0`).
   - Descuento atómico de stock en `catalog_product_variants` + asiento inmutable `ORDER_RESERVATION` en `inventory_movements` dentro de la misma transacción SQL del checkout, y opción explícita de restituir stock (`RETURN`) al cancelar un pedido no entregado.
3. **Experiencia Guest + Cuenta Aislada y Reglas de Envío (`A4`):**
   - **Guest Checkout sin fricción** por defecto + portal opcional de comprador (`#103`, `#104`, `#107`) estrictamente aislado por `store_id`.
   - Métodos de envío configurables en `#065`: tarifa plana, umbral opcional de envío gratis por monto, retiro en local sin costo y **exención automática de envío físico** cuando el carrito contiene únicamente productos digitales (`DIGITAL`).

---

## 3. Fuera de Alcance (Diferido a Fase 2 y 3)

- Portal autoservicio de devoluciones parciales con logística inversa (`#044` — en MVP el comerciante gestiona cancelación/reembolso y restitución de stock desde `#040`).
- Cupones promocionales, recuperación automatizada de carritos abandonados (`010`), zonas tarifarias postales complejas (`#066` — `012`) y generación automática de guías con transportistas (`016`).

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Comprador Invitado (`GuestBuyer`) | Visitante en `/s/[storeSlug]` sin cuenta creada | Armar carrito, completar checkout y consultar `#102`/`#108` mediante token seguro o verificación de correo |
| Comprador Registrado (`StoreBuyer`) | Cliente con cuenta propia dentro de un `store_id` | Todo lo anterior + login `#104`, historial `#107` y autocompletado en `#101` dentro de esa tienda |
| Comerciante (`OWNER` / `ADMIN` / `STAFF`) | Miembro autenticado del comercio | Consultar pedidos y clientes (`STAFF` lectura; `OWNER`/`ADMIN` mutaciones de estado, pagos `#064` y envíos `#065`) |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Validación autoritativa y reserva atómica en Checkout (`#100`–`#102`)
> **Cuando** el comprador envía su orden en `/s/[storeSlug]/checkout`, **el sistema debe** recalcular en servidor los precios vigentes (`Money`), disponibilidad por variante, tarifa de envío (`#065`) e impuestos jurisdiccionales (`#067`, incluidos o excluidos) dentro de una transacción ACID en PostgreSQL, descontando el stock (`ORDER_RESERVATION`), creando/actualizando la ficha en `store_customers`, emitiendo notificación `ORDERS` al comerciante y ejecutando el adaptador de pago elegido.

**Criterios de aceptación:**
- [ ] El servidor ignora cualquier precio, impuesto o subtotal calculado en el cliente; si el precio o stock cambió respecto a lo visualizado por el comprador (`expectedTotalMinor`), responde con conflicto descriptivo (`CB-01`).
- [ ] El procesamiento de confirmaciones/webhooks de pago es **idempotente** mediante clave única `idempotency_key` / `provider_event_id`.

### RF-02: Ciclo de vida del pedido, comprobante fiscal y restitución de Kardex (`#039`–`#045`, `#108`)
> **Cuando** el comerciante actualiza el estado operativo o financiero de un pedido (`AWAITING_PAYMENT` → `PAID` → `PROCESSING` → `SHIPPED` → `DELIVERED`, o `CANCELLED` / `REFUNDED`), **el sistema debe** registrar un evento cronológico en `store_order_events`, escribir en `audit_logs`, reflejar el avance en `#108` y actualizar las métricas operativas de la tienda.

**Criterios de aceptación:**
- [ ] Al cancelar un pedido con unidades reservadas, el comerciante puede elegir restituir automáticamente el stock al Kardex (`reason = 'RETURN'`) evitando doble restitución si ya fue revertido.
- [ ] Todo pedido dispone de una vista de comprobante/factura imprimible (`#045`) con datos fiscales de `store_settings`, desglose neto/impuesto/envío/total y numeración correlativa legible (`ORD-YYYY-XXXX`).

### RF-03: Aislamiento multi-tenant de compradores y consolidación de LTV (`#046`, `#047`, `#103`, `#104`, `#107`)
> **El sistema debe** aislar cuentas, sesiones (`HttpOnly`) y perfiles de compradores estrictamente por `store_id`, vinculando automáticamente compras previas o nuevas hechas con el mismo correo dentro de esa misma tienda.

**Criterios de aceptación:**
- [ ] Registrarse o iniciar sesión como comprador en `Tienda A` no otorga sesión en `Tienda B` ni interfiere con la cookie de sesión del panel de comerciante (`obsidian_session`).
- [ ] El directorio `#046` y el perfil `#047` muestran gasto acumulado (LTV), número de pedidos, ticket promedio, última compra y listado de órdenes exclusivas de ese `store_id`.

### RF-04: Configuración desacoplada de métodos de pago y envío (`#064`, `#065`)
> **Cuando** un propietario o administrador configura métodos de pago (`Stripe`, `Mercado Pago`, `Transferencia Manual`) o tarifas de envío en su panel, **el checkout público (`#101`) debe** ofrecer únicamente los métodos activos de ese `store_id`, aplicando envío gratis al superar el umbral configurado u omitiendo envío físico si todos los ítems son `DIGITAL`.

**Criterios de aceptación:**
- [ ] Toda tienda dispone de configuración predeterminada funcional desde su primer checkout (Pago Sandbox/Manual y tarifa estándar + retiro local) para evitar bloqueos en tiendas recién creadas.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Integridad de inventario | 0 sobreventas (`stock_on_hand >= 0` cuando `track_inventory = true` y `allow_backorder = false`) ante checkouts concurrentes |
| RNF-02 | Precisión monetaria | 100% de cálculos en enteros `amount_minor` + código ISO 4217 vía `Money` (0 uso de `float` para importes) |
| RNF-03 | Seguridad de sesiones y pagos | Cookies `HttpOnly` separadas (`obsidian_buyer_session`), contraseñas con `scrypt` y cero almacenamiento de PAN/CVV de tarjetas |
| RNF-04 | Originalidad visual | Cada pantalla diseñada bajo `obsidian-art-direction` (Split Enterprise) con siluetas compositivas distintas y auditada con `impeccable` |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Producto cambia de precio, pasa a `ARCHIVED` o agota stock mientras el comprador está en `#101` | Se aborta el cobro sin crear pedido huérfano, devolviendo el detalle exacto para actualizar el carrito en vivo |
| CB-02 | Pago asíncrono pendiente (`Mercado Pago Efectivo/Voucher` o `Transferencia Manual`) | El pedido nace en `AWAITING_PAYMENT`, reserva stock, muestra instrucciones/referencia en `#102`/`#108` y permite al comerciante acreditar el pago en `#040` |
| CB-03 | Carrito 100% digital (`ProductKind = DIGITAL`) | `#101` oculta dirección postal y métodos de envío físico (`shipping_minor = 0`) y habilita acceso al entregable digital apenas el pedido pasa a `PAID` |
| CB-04 | Comprador invitado crea cuenta después de haber comprado con ese mismo email en la tienda | `#103` vincula su registro al `store_customer` existente en ese `store_id`, conservando todo su historial en `#107` |

---

## 8. Dependencias con otras Features

- **Depende de:** `001-platform-foundation`, `004-merchant-core-and-settings` (`store_settings` e impuestos `#067`), `005-catalog-and-inventory` (variantes y Kardex `#037`), `006-storefront-and-theme-editor` (`StorefrontShell` y `#098`).
- **Alimenta a:** `#028` Dashboard del comerciante (ventas reales, pedidos pendientes y clientes nuevos) y futuras épicas `008` / `009`.
