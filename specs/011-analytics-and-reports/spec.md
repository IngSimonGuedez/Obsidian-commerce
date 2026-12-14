# Especificación: 011 — Analítica Avanzada, Importador CSV, Centro de Ayuda, CMS Comercial e Informes Financieros SaaS
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-14
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** Fase 2 — Plataforma Profesional (Épica 011)

---

## 1. Contexto y Motivación

Con la Épica 010 consolidada, la **Épica 011** dota a los comercios de inteligencia comercial profunda sobre sus ventas, rotación de catálogo, cumplimiento de pedidos, retención de clientes y embudos de conversión, incorpora la operación masiva de catálogo vía CSV (`#038`) y el Centro de Ayuda embebido (`#089`), y habilita al Superadministrador el gobierno editorial del sitio comercial (`#132` CMS → `#007` Casos de éxito y `#009` Blog), la inspección de transacciones/webhooks SaaS (`#123`) y los informes financieros ejecutivos de ingreso recurrente (`#137`).

**Páginas del Catálogo Maestro cubiertas (12 páginas completas):**
- **Sitio Público Comercial del SaaS (`2` páginas dinámicas alimentadas por `#132`):**
  - `#007` Casos de éxito (`/customers`)
  - `#009` Recursos y Blog (`/blog` + lectura editorial `/blog/[slug]`)
- **Panel del Comerciante (`7` páginas bajo `/stores/[storeSlug]/...`):**
  - `#038` Importar y exportar productos (`/stores/[storeSlug]/products/import-export`)
  - `#071` Resumen de ventas (`/stores/[storeSlug]/analytics/sales`)
  - `#072` Reportes de productos (`/stores/[storeSlug]/analytics/products`)
  - `#073` Reportes de pedidos (`/stores/[storeSlug]/analytics/orders`)
  - `#074` Reportes de clientes (`/stores/[storeSlug]/analytics/customers`)
  - `#075` Análisis de conversiones (`/stores/[storeSlug]/analytics/conversions`)
  - `#089` Centro de ayuda (`/stores/[storeSlug]/support`)
- **Panel de Superadministrador SaaS (`3` páginas bajo `/admin/...`):**
  - `#123` Transacciones y webhooks de pago (`/admin/transactions`)
  - `#132` CMS de la plataforma (`/admin/cms`)
  - `#137` Informes financieros SaaS (`/admin/finance-reports`)

---

## 2. Objetivos

- [x] Activar el bloque `.07 Analítica` (`#071`–`#075`) en el menú lateral de 10 secciones del comerciante y habilitar `#038` en `.02 Catálogo` y `#089` en `.09 Configuración`.
- [x] Garantizar cálculos analíticos exactos en unidades menores enteras (`Money` ISO 4217), sin mezclar divisas heterogéneas y sin producir jamás `NaN` o `Infinity` en tiendas recién creadas.
- [x] Proveer importación/exportación CSV RFC-4180 aislada por `store_id` (`#038`) que respete estrictamente el límite de productos del plan SaaS (`PlanEntitlements`), registre stock inicial en el libro Kardex (`INITIAL_STOCK`) y audite el lote en `audit_logs`.
- [x] Gobernar desde `/admin/cms` (`#132`) los artículos del Blog (`#009`) y los Casos de éxito (`#007`) con flujo `DRAFT` → `PUBLISHED`, manteniendo los borradores invisibles al público.
- [x] Exponer en Superadmin el libro de transacciones/webhooks SaaS (`#123`) y los informes financieros MRR/ARR/ARPU/Churn/GMV por divisa (`#137`) con exportación CSV.

---

## 3. Requisitos Funcionales (Notación EARS)

### RF-01: Suite analítica multi-tenant de 5 dimensiones (`#071`–`#075`)
> **Cuando** un miembro autorizado consulta `/stores/[storeSlug]/analytics/*` con una ventana temporal (`7d`, `30d`, `90d`, `month`), **el sistema debe** agregar exclusivamente los pedidos, líneas, devoluciones, métricas diarias, carritos abandonados y clientes pertenecientes a `store_id`, formateando importes en la divisa del comercio con `tabular-nums` y permitiendo exportar el corte a CSV.

### RF-02: Importación y exportación masiva CSV con Kardex y cupo de plan (`#038`)
> **Cuando** un administrador de tienda (`OWNER` o `ADMIN`) importa un archivo CSV de productos, **el sistema debe** validar cada fila, verificar que la suma de productos existentes más nuevos no exceda `maxProducts` del plan SaaS activo, crear los productos/variantes dentro de una transacción ACID, asentar `INITIAL_STOCK` en `inventory_movements` para variantes físicas con existencias positivas y registrar el evento en `audit_logs`.

### RF-03: Centro de ayuda interactivo conectado a soporte (`#089`)
> **El sistema debe** presentar en `/stores/[storeSlug]/support` una base de conocimientos buscable y filtrable por dominio operativo (Catálogo/CSV, Pagos LATAM, Impuestos, Escaparate y Suscripción SaaS) con enlace directo a `#090` Mis solicitudes de soporte.

### RF-04: CMS comercial gobernado por Superadmin (`#132` → `#007`, `#009`)
> **Cuando** el Superadministrador crea, edita o cambia el estado (`DRAFT` / `PUBLISHED`) de un Caso de éxito o Artículo de blog en `/admin/cms`, **el sistema debe** validar el rol `PLATFORM_SUPERADMIN`, registrar la mutación en `audit_logs` y publicar en `/customers` (`#007`) y `/blog` (`#009`) únicamente las piezas en estado `PUBLISHED`.

### RF-05: Libro de transacciones/webhooks e informes financieros SaaS (`#123`, `#137`)
> **Cuando** el Superadministrador accede a `/admin/transactions` o `/admin/finance-reports`, **el sistema debe** consolidar facturas SaaS (`PAID`, `FAILED`, `OPEN`, `VOID`), eventos de webhooks procesados, MRR neto por nivel de plan, ARPU, MRR en riesgo (`PAST_DUE` o cancelación al cierre) y GMV agrupado por divisa ISO 4217.

---

## 4. Requisitos No Funcionales y Casos Borde

| ID | Escenario / Requisito | Comportamiento esperado |
|----|-----------------------|-------------------------|
| RNF-01 | Aislamiento Multi-Tenant | 100% de reportes `#071`–`#075` y exportaciones/importaciones `#038` filtran estrictamente por `store_id` |
| CB-01 | Lote CSV `#038` que supera el cupo `maxProducts` del plan activo (ej. Free 25 productos) | Rechazo transaccional `403 PLAN_PRODUCT_LIMIT_REACHED` sin insertar filas parciales huérfanas |
| CB-02 | SKU duplicado dentro del CSV o ya existente en la misma tienda | En modo `REJECT_DUPLICATES` aborta con `409 DUPLICATE_SKU` detallando el SKU; en modo `SKIP_EXISTING` omite filas cuyo SKU ya exista en `store_id` (permitido si el SKU pertenece a otra tienda) |
| CB-03 | Tienda nueva con `0` pedidos, `0` visitas y `0` clientes | Todos los KPIs, embudos `#075`, tasas de recompra `#074` y ticket promedio `#071` devuelven `0` / `0%` exacto sin `NaN` ni división por cero |
| CB-04 | Entrada del CMS `#132` en estado `DRAFT` consultada desde `/customers` o `/blog/[slug]` | Excluida de listados públicos y devuelve `404` en ruta individual hasta pasar a `PUBLISHED` |
