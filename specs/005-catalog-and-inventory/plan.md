# Plan Técnico: 005 — Catálogo, Productos, Categorías e Inventario
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-12
> **Spec de referencia:** [`specs/005-catalog-and-inventory/spec.md`](spec.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Resumen Arquitectónico

Se introduce el contexto acotado `src/modules/catalog/` junto con el motor puro de límites `src/modules/billing/plan-entitlements.ts` dentro del monolito modular Next.js 15 + Drizzle ORM + PostgreSQL 16:

1. **Modelo Relacional Multi-Tenant (`drizzle/0003_catalog_and_inventory.sql`):** Cinco tablas aisladas estrictamente por `store_id` (`catalog_categories`, `catalog_products`, `catalog_product_images`, `catalog_product_variants`, `inventory_movements`) con índices compuestos para búsqueda rápida y restricciones únicas `(store_id, slug)` y `(store_id, sku)`.
2. **Puerto de Almacenamiento Híbrido (`AssetStoragePort`):** Implementación local `LocalDiskAssetStorageAdapter` compatible 1:1 con futura migración a S3/Cloudflare R2:
   - Imágenes de catálogo verificadas por firma binaria (*magic bytes*) y MIME (`webp`, `png`, `jpeg`, `avif`, máx. `5 MB`, prohibiendo `svg` para evitar XSS almacenado), servidas bajo `/uploads/stores/{storeId}/media/...`.
   - Entregables de productos digitales almacenados fuera del árbol público en `.local-storage/digital/{storeId}/...` (máx. `25 MB`) más soporte de URL HTTPS segura.
3. **Servicios de Dominio Transaccionales:**
   - `PlanEntitlements`: verifica cupos por plan (`FREE=25`, `STARTER=250`, `PROFESSIONAL=2500`, `ENTERPRISE=null`) y límites por producto (`8` imágenes, `3` opciones, `60` variantes).
   - `CategoryService`: árbol jerárquico con detección de ciclos `O(h)` y reordenamiento.
   - `CatalogService`: alta, edición transaccional de producto + imágenes + variantes (con generación de movimientos `INITIAL_SEED` en Kardex), validación `Money` minor-units (`CB-02`), exigencia de entregable digital al publicar (`CB-03`) y protección de pedidos históricos mediante archivado (`CB-01`).
   - `InventoryService`: ajustes transaccionales (`DELTA` o `ABSOLUTE_SET`) con bloqueo anti-negativos (`allowBackorder === false`), escritura en `inventory_movements`, auditoría y emisión automática de alerta `INVENTORY` en `merchant_notifications` cuando `newStock <= lowStockThreshold`.
4. **Cinco Pantallas Originales bajo Dirección OBSIDIAN (3 Atmósferas):**
   - Cada vista tiene una composición arquitectónica propia (cero plantillas repetidas), opera con tokens `@theme inline` en `Oscuro OBSIDIAN`, `Claro Arquitectónico` y `Protector de Vista`, y desbloquea el bloque `.02 Catálogo` en `MerchantWorkspaceShell` y `Ctrl + K`.

---

## 2. Decisiones Técnicas

| # | Decisión | Opción Elegida | Justificación |
|---|----------|----------------|---------------|
| 1 | Producto simple vs con variantes | Todo producto posee al menos 1 fila en `catalog_product_variants` (`isDefault = true`) | Unifica precios, SKUs, checkout (`007`) y Kardex (`#037`) sin bifurcar consultas SQL |
| 2 | Validación de archivos subidos | Inspección de *magic bytes* + MIME + límite de bytes en `AssetStoragePort` | Impide subir HTML/SVG/scripts disfrazados de `.png` o `.webp` |
| 3 | Helpers compartidos Cliente/Servidor | Generador cartesiano de variantes y `PlanEntitlements` en módulos isomórficos puros sin `fs`/`crypto`/Drizzle | Evita arrastrar módulos de Node.js al bundle cliente de Webpack 5 |
| 4 | Borrado de productos con historial | Campo `has_historical_orders`; si es `true`, `DELETE` archiva (`status = 'ARCHIVED'`) en lugar de borrar fila | Cumple `CB-01` y deja listo el contrato para `007-checkout-orders-and-customers` |

---

## 3. Estructura de Archivos a Crear / Modificar

```text
drizzle/
├── 0003_catalog_and_inventory.sql
└── meta/_journal.json
.gitignore                                              # Ignora .local-storage/ y public/uploads/
src/
├── shared/
│   ├── db/schema.ts                                    # +5 tablas de catálogo e inventario
│   └── domain/errors.ts                                # Errores tipados de catálogo, SKU, stock y cupo
├── modules/
│   ├── billing/
│   │   └── plan-entitlements.ts                        # Cupos Free/Starter/Pro/Enterprise (isomórfico)
│   ├── catalog/
│   │   ├── variant-matrix.ts                           # Generador cartesiano puro (hasta 3 ejes / 60 variantes)
│   │   ├── api-contracts.ts                            # Esquemas Zod para categorías, productos, variantes, stock
│   │   ├── asset-storage.ts                            # AssetStoragePort + LocalDiskAssetStorageAdapter
│   │   ├── category.service.ts                         # CRUD jerárquico anti-ciclos (#034)
│   │   ├── catalog.service.ts                          # CRUD productos + medios + variantes (#031–#033, #036)
│   │   ├── inventory.service.ts                        # Ajustes transaccionales + Kardex + alertas (#037)
│   │   └── ui/
│   │       ├── products-catalog-view.tsx               # #031 Libro mayor curado + filtro con guion + drawer
│   │       ├── product-piece-studio.tsx                # #032/#033 Estudio 7/5 + galería híbrida + dossier vivo
│   │       ├── categories-hierarchy-view.tsx           # #034 Árbol arquitectónico 5/7 anti-ciclos
│   │       ├── variants-matrix-view.tsx                # #036 Explorador y editor inline de SKUs/precios
│   │       └── inventory-kardex-view.tsx               # #037 Mesa de existencias + drawer de Kardex inmutable
│   └── merchant-admin/
│       └── navigation.ts                               # Activa sección .02 Catálogo con sus 5 rutas reales
└── app/
    ├── api/stores/[storeSlug]/catalog/
    │   ├── categories/route.ts                         # GET, POST
    │   ├── categories/[categoryId]/route.ts            # PATCH, DELETE
    │   ├── products/route.ts                           # GET, POST
    │   ├── products/[productId]/route.ts               # GET, PUT, DELETE
    │   ├── variants/route.ts                           # GET, PATCH (edición rápida SKU/precio)
    │   ├── inventory/route.ts                          # GET, POST (ajuste transaccional)
    │   ├── inventory/[variantId]/movements/route.ts    # GET Kardex por variante
    │   └── uploads/route.ts                            # POST multipart/form-data (imagen o activo digital)
    └── stores/[storeSlug]/
        ├── products/page.tsx                           # #031
        ├── products/new/page.tsx                       # #032
        ├── products/[productId]/page.tsx               # #033
        ├── categories/page.tsx                         # #034
        ├── variants/page.tsx                           # #036
        └── inventory/page.tsx                          # #037
tests/
├── unit/
│   └── catalog-entitlements-and-ui.test.tsx            # Cupos, matriz cartesiana y vistas OBSIDIAN 3 modos
└── integration/
    └── catalog-and-inventory.test.ts                   # Suite PostgreSQL 16 (PGlite): aislamiento, SKUs, ciclos, Kardex y alertas
```
