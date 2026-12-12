# Tareas: 005 — Catálogo, Productos, Categorías e Inventario
> **Plan de referencia:** [`specs/005-catalog-and-inventory/plan.md`](plan.md)
> **Inicio:** 2026-12-12 | **Estado:** COMPLETADO Y AUDITADO (5 / 5)

---

## Progreso General

```text
Total:       5 tareas
Completadas: 5
En curso:    0
Pendientes:  0
```

---

## Bloque 1: Esquema Relacional Multi-Tenant y Migración SQL `0003`

- [x] **T-01** — Extender `src/shared/db/schema.ts` (`catalog_categories`, `catalog_products`, `catalog_product_images`, `catalog_product_variants`, `inventory_movements`), errores de dominio y migración `drizzle/0003_catalog_and_inventory.sql`
  - **Tests requeridos:** Aplicación limpia de migraciones `0000`–`0003` sobre PostgreSQL 16 (`PGlite`)

---

## Bloque 2: Servicios de Dominio, Cupos por Plan, Matriz Cartesiana y Kardex

- [x] **T-02** — Implementar `plan-entitlements.ts` (`25/250/2500/∞`), `variant-matrix.ts` (hasta 3 opciones y 60 variantes), `asset-storage.ts` (*magic bytes* + disco local/puerto S3), `category.service.ts`, `catalog.service.ts` e `inventory.service.ts` (con alertas automáticas en `merchant_notifications`)
  - **Tests requeridos:** Suite de integración SQL validando aislamiento `store_id`, tope de plan `FREE`, colisión de SKU, validación `compareAtPriceMinor > priceMinor`, prevención de ciclos en categorías, archivado `CB-01`, bloqueo de sobreventa y Kardex

---

## Bloque 3: Contratos Zod y Endpoints REST Multi-Tenant

- [x] **T-03** — Construir `api-contracts.ts` y los Route Handlers bajo `src/app/api/stores/[storeSlug]/catalog/*` (categorías, productos, variantes, ajustes de stock, historial Kardex y carga `multipart/form-data` verificada)
  - **Tests requeridos:** Validación de contratos Zod y códigos HTTP (`400`, `401`, `403`, `404`, `409`)

---

## Bloque 4: Cinco Pantallas Originales OBSIDIAN (3 Atmósferas) y Activación del Menú `.02 Catálogo`

- [x] **T-04** — Desbloquear la sección `.02 Catálogo` en `navigation.ts` y diseñar las 5 vistas (`#031` Productos, `#032`/`#033` Estudio de Pieza Físico/Digital, `#034` Árbol de Categorías, `#036` Matriz de Variantes y `#037` Inventario + Drawer Kardex) compatibles con `Oscuro`, `Claro` y `Protector de Vista`
  - **Tests requeridos:** Pruebas unitarias de componentes UI verificando generación en vivo de variantes, vista previa editorial y cambio de atmósfera

---

## Bloque 5: Auditoría Impeccable, `next build` Webpack, Suite Vitest y Cierre

- [x] **T-05** — Verificar cero arrastre de módulos Node al cliente, contraste WCAG AA en las 3 atmósferas, `tsc --noEmit` (`0` errores), `next build` limpio y suite completa Vitest para cerrar `005-catalog-and-inventory`
