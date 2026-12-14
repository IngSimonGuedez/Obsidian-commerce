# Especificación: 010 — Marketing, Promociones, Fidelización, Devoluciones y Portal del Comprador
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-14
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** Apertura Fase 2 — Plataforma Profesional

---

## 1. Contexto y Motivación

Con la Fase 1 (MVP Comercial) completada al 100%, la **Épica 010** inaugura la **Fase 2 — Plataforma Profesional** dotando a cada comercio de herramientas de conversión, retención, post-venta y fidelización con aislamiento multi-tenant estricto, además de habilitar los cupones comerciales SaaS en el Panel de Superadministrador.

**Páginas del Catálogo Maestro cubiertas (13 páginas completas):**
- **Panel del Comerciante (`9` páginas):**
  - `#044` Devoluciones y reembolsos (`/stores/[storeSlug]/returns`)
  - `#048` Segmentos de clientes (`/stores/[storeSlug]/customers/segments`)
  - `#049` Reseñas y valoraciones (`/stores/[storeSlug]/reviews`)
  - `#050` Centro de marketing (`/stores/[storeSlug]/marketing`)
  - `#051` Cupones de descuento (`/stores/[storeSlug]/marketing/coupons`)
  - `#052` Promociones automáticas (`/stores/[storeSlug]/marketing/promotions`)
  - `#053` Recuperación de carritos abandonados (`/stores/[storeSlug]/marketing/abandoned-carts`)
  - `#054` Campañas y comunicaciones (`/stores/[storeSlug]/marketing/campaigns`)
  - `#055` Programa de fidelización (`/stores/[storeSlug]/marketing/loyalty`)
- **Tienda Pública del Comprador (`3` páginas):**
  - `#099` Favoritos / Lista de deseos (`/s/[storeSlug]/wishlist`)
  - `#106` Perfil del comprador (`/s/[storeSlug]/account`)
  - `#109` Direcciones guardadas (`/s/[storeSlug]/account/addresses`)
- **Panel de Superadministrador SaaS (`1` página):**
  - `#124` Cupones SaaS (`/admin/coupons`)

---

## 2. Objetivos

- [x] Activar el bloque `.05 Marketing` en el sidebar lateral del comerciante y expandir `.03 Ventas` (`#044`) y `.04 Clientes` (`#048`, `#049`).
- [x] Calcular descuentos porcentuales (en *basis points*) y de monto fijo en unidades menores enteras (`Money` ISO 4217) sin permitir nunca saldos negativos.
- [x] Procesar devoluciones (`#044`) con reingreso opcional e inmutable al libro Kardex (`RETURN`) y actualización contable del pedido a `REFUNDED`.
- [x] Ofrecer a los compradores una lista de favoritos aislada por tienda (`#099`), perfil con puntos de lealtad (`#106`) y libreta CRUD de direcciones de entrega (`#109`).
- [x] Habilitar al Superadministrador la emisión auditada de cupones SaaS (`#124`) para adquisición de planes pagos.

---

## 3. Requisitos Funcionales (Notación EARS)

### RF-01: Evaluación exacta de cupones y promociones (`#051`, `#052`)
> **Cuando** un comercio crea un cupón o promoción y evalúa un carrito, **el sistema debe** validar vigencia UTC, compra mínima, límite máximo de usos y calcular el descuento exacto en unidades menores enteras, acotando siempre el descuento máximo al subtotal del pedido.

### RF-02: Flujo transaccional de devoluciones con Kardex (`#044`)
> **Cuando** el comerciante aprueba una solicitud de devolución con reposición de inventario activa, **el sistema debe** incrementar el stock de las variantes físicas devueltas, insertar los asientos `RETURN` en `inventory_movements`, marcar el pedido como `REFUNDED` y registrar el evento en `audit_logs`.

### RF-03: Segmentación dinámica, campañas y fidelización (`#048`, `#053`–`#055`)
> **El sistema debe** clasificar automáticamente el directorio de clientes de cada tienda en segmentos (`VIP`, `Recurrentes`, `Primera compra`, `En riesgo`), permitir envíos de campañas dirigidas y gestionar reglas de puntos de fidelización por tienda.

### RF-04: Portal del comprador y favoritos aislados por tienda (`#099`, `#106`, `#109`)
> **El sistema debe** mantener la lista de deseos `#099`, el perfil `#106` y las direcciones guardadas `#109` estrictamente aislados por `store_id` / `storeSlug`, impidiendo cualquier cruce de datos entre compradores de tiendas distintas.

### RF-05: Gobierno de cupones SaaS por Superadmin (`#124`)
> **Cuando** el Superadministrador crea o pausa un cupón comercial SaaS en `/admin/coupons`, **el sistema debe** validar el rol `PLATFORM_SUPERADMIN`, exigir código único y registrar la operación en `audit_logs`.

---

## 4. Requisitos No Funcionales y Casos Borde

| ID | Escenario / Requisito | Comportamiento esperado |
|----|-----------------------|-------------------------|
| RNF-01 | Aislamiento Multi-Tenant | 100% de consultas de cupones, reseñas, devoluciones, campañas y direcciones filtran por `store_id` |
| CB-01 | Cupón de monto fijo mayor al subtotal del carrito | El descuento efectivo se limita al subtotal (`total >= 0`), jamás generando montos negativos |
| CB-02 | Intento de aprobar dos veces la misma devolución `#044` | Bloqueado con `409 RETURN_ALREADY_RESOLVED` para impedir doble reposición de stock en Kardex |
| CB-03 | Código de cupón duplicado en la misma tienda | Rechazado con `409 COUPON_CODE_ALREADY_EXISTS` (permitido si pertenece a otra tienda aislada) |
