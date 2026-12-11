# Especificación: 007 — Carrito, Checkout, Pagos LATAM/Global, Pedidos y Clientes
> **Estado:** BORRADOR
> **Versión:** 1.0.0 | **Fecha:** 2026-12-06
> **Aprobado por:** — | **Spec Agent sesión:** Pendiente de refinamiento

---

## 1. Contexto y Motivación

Es el motor transaccional donde se materializan las ventas de cada comercio: desde el carrito y el checkout optimizado para conversión móvil en Latinoamérica y el mundo, pasando por la conexión de métodos de pago/envío de la tienda, hasta la gestión integral de pedidos, comprobantes, seguimiento del comprador y directorio de clientes.

**Páginas del Catálogo Maestro cubiertas en MVP:**
- **Panel del Comerciante:** `#039` Todos los pedidos · `#040` Detalles del pedido · `#041` Pedidos pendientes · `#042` Pedidos enviados · `#043` Pedidos cancelados · `#045` Facturas y comprobantes · `#046` Directorio de clientes · `#047` Perfil del cliente · `#064` Métodos de pago · `#065` Métodos de envío.
- **Tienda del Comprador:** `#100` Carrito · `#101` Checkout · `#102` Confirmación de compra · `#103` Registro del comprador · `#104` Login del comprador · `#107` Mis pedidos · `#108` Detalles y seguimiento del pedido.

---

## 2. Objetivos

- [ ] Permitir compra tanto como **invitado (*guest checkout*)** como con **cuenta de comprador por tienda (`#103`, `#104`)**.
- [ ] Calcular con exactitud subtotal, costos de envío (`#065`) e impuestos (`#067`) y procesar pagos mediante adaptadores desacoplados (`PaymentProviderAdapter`: ej. Mercado Pago / Stripe / Pago manual verificable).
- [ ] Descontar stock transaccionalmente evitando sobreventa concurrente y emitir comprobante descargable (`#045`) y página de seguimiento (`#108`).
- [ ] Consolidar automáticamente el directorio e historial de cada cliente en la tienda (`#046`, `#047`).

---

## 3. Fuera de Alcance (Diferido a Fase 2 y 3)

- Flujo autoservicio complejo de devoluciones parciales (`#044` — en MVP el comerciante puede cancelar/reembolsar desde `#040`), cupones/carritos abandonados (`010`), zonas postales avanzadas (`#066` — `012`) y etiquetas automáticas con transportistas (`016`).

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Comprador Invitado o Registrado | Cliente final en el storefront de una tienda | Armar carrito, pagar checkout y consultar estado de sus pedidos en ese `store_id` |
| Propietario de Tienda (`StoreOwner`) | Operador del comercio | Configurar pagos/envíos, actualizar estados de pedido, emitir comprobantes y consultar sus clientes |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01:Reserva y validación atómica en Checkout (`#100`–`#102`)
> **Cuando** el comprador confirma su orden en `/checkout`, **el sistema debe** revalidar en servidor precios vigentes, stock disponible, tarifa de envío e impuestos dentro de una transacción ACID antes de crear el pedido e iniciar el cobro en la pasarela activa de la tienda.

**Criterios de aceptación:**
- [ ] Nunca se confía en precios o totales enviados desde el navegador del cliente.
- [ ] La recepción de webhooks de pasarela es **idempotente** (un mismo evento repetido no duplica cobros ni descuenta stock dos veces).

### RF-02: Ciclo de estados del pedido y trazabilidad (`#039`–`#043`, `#108`)
> **Cuando** el comerciante actualiza el estado de un pedido (`PENDING` → `PAID` → `PROCESSING` → `SHIPPED` → `DELIVERED` o `CANCELLED`), **el sistema debe** registrar el cambio en el historial del pedido, notificar al comprador y reflejar el nuevo estado en `#108`.

**Criterios de aceptación:**
- [ ] Cancelar un pedido no despachado permite restituir automáticamente las unidades al inventario si el comerciante lo confirma.

### RF-03: Aislamiento de cuentas de compradores por tienda (`#046`, `#103`, `#104`)
> **El sistema debe** aislar el registro, sesión e historial de compradores por `store_id`, de modo que registrarse como comprador en `Tienda A` no cree ni exponga datos en `Tienda B`.

**Criterios de aceptación:**
- [ ] El perfil del cliente (`#047`) muestra LTV, cantidad de compras y pedidos pertenecientes únicamente a esa tienda.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Integridad transaccional | Cero sobreventas bajo pruebas de concurrencia de 20 checkouts simultáneos sobre la última unidad en stock |
| RNF-02 | Seguridad de pagos | Cumplimiento PCI-DSS SAQ-A (ningún dato crudo de tarjeta toca servidores propios; uso de tokens/checkout alojado de pasarela) |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | El producto cambia de precio o se agota mientras el comprador está en el checkout | Se bloquea el cobro, se informa el ajuste exacto en pantalla y se actualiza el resumen |
| CB-02 | El pago queda en estado pendiente asíncrono (ej. efectivo OXXO / Efecty / PagoEfectivo / transferencia en LATAM) | El pedido se registra como `AWAITING_PAYMENT` con instrucciones claras y expira si no se acredita en el plazo configurado |

---

## 8. Dependencias con otras Features

- **Depende de:** `005-catalog-and-inventory` y `006-storefront-and-theme-editor`.

---

## 9. Preguntas Abiertas (Para sesión con Spec Agent)

- [ ] ¿Cuáles serán las **2 pasarelas de pago iniciales** para comercios en el MVP de Latinoamérica (ej. **Mercado Pago** + **Stripe**, más método manual de transferencia/contraentrega)?
- [ ] ¿El SaaS cobrará comisión por transacción en los planes `Free`/`Starter` además de la suscripción, o 0% de comisión propia de plataforma en el MVP?
