# Especificación: 016 — Logística Avanzada: Transportistas, Etiquetas Automáticas, Logística Inversa y Multi-almacén
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-15
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** Fase 3 — Competencia Internacional (Épica 016)

---

## 1. Contexto y Motivación

La **Épica 016** profesionaliza el despacho de cada comercio: conexión con transportistas LATAM y globales mediante tarifas contractuales propias, generación automática de etiquetas con número de guía y peso facturable (real vs. volumétrico), máquina de estados de rastreo sincronizada con el pedido, **logística inversa** con portal público de devoluciones y gestión **multi-almacén** con transferencias de stock entre ubicaciones físicas (reutilizando las sucursales de la Épica 015 como almacenes).

**Pantallas cubiertas (5 vistas completas):**
- **Panel del Comerciante (`/stores/[storeSlug]/logistics/...`):**
  - `/stores/[storeSlug]/logistics` — Centro de envíos: etiquetas automáticas, guías y rastreo
  - `/stores/[storeSlug]/logistics/carriers` — Conectores de transportistas y tarifas contractuales
  - `/stores/[storeSlug]/logistics/warehouses` — Multi-almacén y transferencias de stock
  - `/stores/[storeSlug]/logistics/returns` — Logística inversa (guías de devolución y recepción)
- **Tienda Pública del Comprador:**
  - `/s/[storeSlug]/returns-portal` — Portal público de devoluciones del comprador

**Transportistas soportados:** `SERVIENTREGA` y `COORDINADORA` (CO), `CHILEXPRESS` (CL), `ESTAFETA` (MX), `OLVA` (PE), `CORREIOS` (BR), `DHL_EXPRESS` y `FEDEX` (Global).

---

## 2. Requisitos Funcionales (Notación EARS)

### RF-01: Conectores de transportistas con tarifa contractual entera
> **Cuando** un administrador conecta un transportista, **el sistema debe** guardar su referencia de cuenta, modo (`SANDBOX`/`LIVE`), tarifa base (`base_rate_minor`) y tarifa por cada 500 g (`per_500g_minor`) en la moneda base de la tienda, una sola conexión por transportista y `store_id`.

### RF-02: Etiquetas automáticas con peso facturable volumétrico
> **Cuando** se genera la etiqueta de un pedido pagado, **el sistema debe** calcular `peso_volumétrico_g = ⌈L×A×H / 5⌉` (divisor 5000 cm³/kg), `peso_facturable = max(real, volumétrico)` y `tarifa = base + ⌈facturable / 500⌉ × per_500g` en enteros, emitir un número de guía único con el prefijo del transportista y vincularlo al pedido (`tracking_company`, `tracking_number`).

### RF-03: Máquina de estados de rastreo sincronizada con el pedido
> **Cuando** se registra un evento de rastreo, **el sistema debe** permitir únicamente `LABEL_CREATED → IN_TRANSIT → OUT_FOR_DELIVERY → DELIVERED` (con `EXCEPTION` desde cualquier estado no terminal y reintento `EXCEPTION → IN_TRANSIT`), y sincronizar el pedido a `SHIPPED` al entrar en tránsito y a `DELIVERED` al entregarse.

### RF-04: Logística inversa y portal público de devoluciones
> **Cuando** un comprador solicita una devolución en `/s/[storeSlug]/returns-portal` con número de pedido y correo, **el sistema debe** validar la coincidencia sin revelar existencia de pedidos ajenos, exigir pedido entregado dentro de una ventana de 30 días y emitir una guía de retorno (`direction = RETURN`) con el primer transportista activo.

### RF-05: Multi-almacén y transferencias de stock
> **Cuando** un administrador transfiere unidades de un almacén a otro, **el sistema debe** mover el stock atómicamente entre `branch_variant_stock` sin alterar el stock unificado del catálogo y registrar la transferencia en `logistics_stock_transfers` y `audit_logs`.

---

## 3. Requisitos No Funcionales y Casos Borde

| ID | Escenario | Comportamiento esperado |
|----|-----------|-------------------------|
| RNF-01 | Aislamiento Multi-Tenant | Conexiones, envíos, devoluciones y transferencias filtran por `store_id` |
| CB-01 | Etiqueta con transportista no conectado o inactivo | `409 CARRIER_NOT_CONNECTED` |
| CB-02 | Etiqueta para pedido no pagado | `409 ORDER_NOT_PAID` |
| CB-03 | Segunda etiqueta de salida activa para el mismo pedido | `409 SHIPMENT_ALREADY_EXISTS` |
| CB-04 | Transición de rastreo inválida (ej. `DELIVERED → IN_TRANSIT`) | `409 INVALID_SHIPMENT_TRANSITION` |
| CB-05 | Devolución con correo que no coincide o pedido inexistente | `404 RETURN_ORDER_NOT_FOUND` (respuesta neutra) |
| CB-06 | Devolución de pedido no entregado / fuera de 30 días / ya solicitada | `409 RETURN_NOT_ELIGIBLE` · `422 RETURN_WINDOW_EXPIRED` · `409 RETURN_ALREADY_REQUESTED` |
| CB-07 | Transferencia mayor al stock del almacén origen o mismo origen/destino | `422 INSUFFICIENT_WAREHOUSE_STOCK` · `400 INVALID_TRANSFER_ROUTE` |
