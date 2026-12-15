# Especificación: 015 — Punto de Venta (POS) Presencial, Apertura/Arqueo de Caja, Sucursales y Stock Unificado
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-15
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** Fase 3 — Competencia Internacional (Épica 015)

---

## 1. Contexto y Motivación

La **Épica 015** incorpora operación omnicanal presencial al comercio mediante **Punto de Venta (POS)**, gestión de **sucursales físicas**, control de **apertura y arqueo de caja** en moneda entera (`minorUnits`) y **sincronización unificada de stock** con el catálogo online del comercio para evitar sobreventas entre tienda física y storefront.

**Pantallas y Rutas Funcionales cubiertas (3 vistas completas bajo `/stores/[storeSlug]/pos/...`):**
- `/stores/[storeSlug]/pos` — Terminal POS presencial (carrito rápido por SKU, cobro `CASH` / `CARD_TERMINAL` / `TRANSFER_QR`, cálculo exacto de vuelto y emisión de recibo `POS-YYYY-XXXX`)
- `/stores/[storeSlug]/pos/registers` — Apertura de turno, seguimiento de efectivo esperado y arqueo/cierre de caja con descuadre exacto
- `/stores/[storeSlug]/pos/branches` — Sucursales físicas y asignación/sincronización de inventario por SKU

---

## 2. Requisitos Funcionales (Notación EARS)

### RF-01: Sucursales físicas y stock unificado por SKU
> **Cuando** un administrador crea una sucursal en `/stores/[storeSlug]/pos/branches` o asigna existencias a una variante, **el sistema debe** validar unicidad del código de sucursal dentro del `store_id` y mantener sincronizado el inventario disponible con `catalog_product_variants.stock_on_hand`.

### RF-02: Apertura y arqueo de caja exacto sin coma flotante
> **Cuando** un operador abre un turno de caja en una sucursal, **el sistema debe** registrar `opening_float_minor`, impedir abrir dos cajas simultáneas en la misma sucursal (`CB-02`), acumular cada venta en efectivo sobre `expected_cash_minor` y calcular al cierre `discrepancy_minor = counted_cash_minor - expected_cash_minor`.

### RF-03: Venta presencial ACID en Terminal POS
> **Cuando** el cajero confirma un cobro en `/stores/[storeSlug]/pos`, **el sistema debe** exigir una caja abierta en la sucursal (`CB-03`), verificar stock suficiente en transacción ACID (`CB-04`), validar que el efectivo recibido cubra el total (`CB-05`), descontar el stock unificado, emitir recibo `POS-YYYY-XXXX` y registrar la acción en `audit_logs`.

---

## 3. Requisitos No Funcionales y Casos Borde

| ID | Escenario / Requisito | Comportamiento esperado |
|----|-----------------------|-------------------------|
| RNF-01 | Aislamiento Multi-Tenant | 100% de sucursales, turnos de caja, stock y ventas POS filtran por `store_id` |
| CB-01 | Código de sucursal duplicado dentro del mismo comercio | Rechazado con `409 BRANCH_CODE_EXISTS` |
| CB-02 | Intento de abrir una segunda caja en una sucursal que ya tiene turno `OPEN` | Rechazado con `409 REGISTER_ALREADY_OPEN` |
| CB-03 | Intento de registrar una venta POS sin turno de caja abierto en la sucursal | Rechazado con `409 REGISTER_NOT_OPEN` |
| CB-04 | Venta POS cuya cantidad supera el stock disponible de la variante | Rechazada con `422 INSUFFICIENT_BRANCH_STOCK` sin descontar stock |
| CB-05 | Pago en efectivo (`CASH`) con monto entregado menor al total | Rechazado con `400 INSUFFICIENT_TENDERED_CASH` |
