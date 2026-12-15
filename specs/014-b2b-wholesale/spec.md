# Especificación: 014 — Comercio B2B Mayorista, Listas de Precios, Volumen, Cotizaciones (RFQ) y Cuentas Empresariales
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-15
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** Fase 3 — Competencia Internacional (Épica 014)

---

## 1. Contexto y Motivación

La **Épica 014** inaugura la **Fase 3 — Competencia Internacional** habilitando capacidades *enterprise* de comercio mayorista **B2B** aisladas por tienda: listas de precios diferenciadas con términos de pago (`PREPAID`, `NET_15`, `NET_30`, `NET_60`), escalas de descuentos y precios unitarios por volumen sobre SKUs reales del catálogo, cuentas empresariales con verificación fiscal y cupo de crédito, solicitudes de cotización (**RFQ**) desde el escaparate mayorista `/s/[storeSlug]/wholesale` y flujos de aprobación corporativa antes de comprometer cupo o despacho.

**Pantallas y Rutas Funcionales cubiertas (5 vistas completas):**
- **Panel del Comerciante (`4` rutas bajo `/stores/[storeSlug]/b2b/...`):**
  - `/stores/[storeSlug]/b2b` — Cuentas empresariales, verificación fiscal y cupos de crédito
  - `/stores/[storeSlug]/b2b/price-lists` — Listas de precios mayoristas y escalas de compra por volumen
  - `/stores/[storeSlug]/b2b/quotes` — Gestión y negociación de cotizaciones (RFQ)
  - `/stores/[storeSlug]/b2b/approvals` — Bandeja de flujos de aprobación corporativa y reglas de umbral
- **Tienda Pública del Comprador (`1` ruta bajo `/s/[storeSlug]/...`):**
  - `/s/[storeSlug]/wholesale` — Portal Mayorista B2B (alta de cuenta empresarial + solicitud RFQ por volumen)

---

## 2. Objetivos

- [ ] Restringir la operación activa de listas y aprobaciones B2B a tiendas en planes `PROFESSIONAL` y `ENTERPRISE` (`CB-01`), manteniendo visibilidad clara de actualización para planes inferiores.
- [ ] Calcular precios mayoristas y escalas de volumen 100% en enteros (`minorUnits` / `basis_points` sobre `BigInt`) respetando la moneda base ISO 4217 del comercio sin coma flotante.
- [ ] Gestionar el ciclo de vida de **Cuentas Empresariales** (`PENDING` → `APPROVED` / `REJECTED` / `SUSPENDED`) con límite de crédito (`credit_limit_minor`), saldo comprometido (`credit_used_minor`) y umbral de aprobación (`order_approval_threshold_minor`).
- [ ] Soportar **Cotizaciones (RFQ)** enviadas desde `/s/[storeSlug]/wholesale` o creadas en panel, permitiendo cotizar precios personalizados y exigir flujo de aprobación (`PENDING_APPROVAL` → `APPROVED`) cuando supere el umbral o consuma línea de crédito `NET_*`.

---

## 3. Requisitos Funcionales (Notación EARS)

### RF-01: Listas de precios mayoristas y escalas por volumen sin coma flotante
> **Cuando** un administrador de tienda en plan `PROFESSIONAL` o `ENTERPRISE` configura una lista mayorista o un escalón de volumen (`min_quantity`), **el sistema debe** calcular el precio unitario mayorista aplicando el escalón de mayor cantidad alcanzada o el descuento en `basis_points` mediante aritmética entera exacta.

### RF-02: Registro, verificación y cupo de crédito de cuentas empresariales
> **Cuando** una empresa solicita alta en `/s/[storeSlug]/wholesale` o el comerciante la registra en `/stores/[storeSlug]/b2b`, **el sistema debe** validar que el `tax_id` o `contact_email` no estén duplicados dentro del mismo `store_id`, iniciar en estado `PENDING` (si viene del portal público) y permitir aprobarla asignándole lista de precios, cupo de crédito y umbral de aprobación.

### RF-03: Solicitudes de cotización (RFQ) y negociación mayorista
> **Cuando** un comprador corporativo envía una RFQ con cantidades por variante, **el sistema debe** calcular automáticamente el subtotal retail vs. el subtotal mayorista aplicable, emitir un código `RFQ-YYYY-XXXX` único por tienda y permitir al comerciante ajustar la oferta (`QUOTED`).

### RF-04: Flujo de aprobación corporativa y control de cupo de crédito
> **Si** una cotización/pedido mayorista pertenece a una cuenta con `requires_order_approval = true` y alcanza `order_approval_threshold_minor`, **el sistema debe** exigir transición por `PENDING_APPROVAL` antes de `APPROVED`; y **cuando** se aprueba bajo términos `NET_15`/`NET_30`/`NET_60`, verificar que no exceda el crédito disponible (`credit_limit_minor - credit_used_minor`) y comprometer dicho saldo atómicamente.

---

## 4. Requisitos No Funcionales y Casos Borde

| ID | Escenario / Requisito | Comportamiento esperado |
|----|-----------------------|-------------------------|
| RNF-01 | Aislamiento Multi-Tenant | 100% de listas, escalas, cuentas empresariales y RFQs filtran estrictamente por `store_id` |
| CB-01 | Tienda en plan `FREE` o `STARTER` intenta crear listas mayoristas o aprobar cuentas B2B | Rechazado con `403 B2B_PLAN_REQUIRED` indicando actualización a `Professional` o `Enterprise` |
| CB-02 | Alta de cuenta empresarial con `contact_email` o `tax_id` ya registrado en la misma tienda | Rechazado con `409 B2B_COMPANY_ALREADY_EXISTS` |
| CB-03 | Aprobación de RFQ a crédito (`NET_*`) cuyo total supera el cupo disponible de la empresa | Rechazado con `422 B2B_CREDIT_LIMIT_EXCEEDED` sin alterar `credit_used_minor` |
| CB-04 | RFQ con importe inferior al `min_order_amount_minor` exigido por la lista mayorista asignada | Rechazado con `422 B2B_MIN_ORDER_NOT_MET` al intentar aprobar |
