# Especificación: 005 — Catálogo, Productos, Categorías e Inventario
> **Estado:** APROBADO
> **Versión:** 1.1.0 | **Fecha:** 2026-12-12
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** 2026-12-12

---

## 1. Contexto y Motivación

Permite a cada comerciante construir y operar su oferta comercial real dentro del Panel del Propietario (`/stores/[storeSlug]/*`): productos físicos y digitales, galería híbrida de imágenes (subida local preparada mediante puerto S3/R2 + URLs verificadas), activos digitales protegidos o por enlace seguro, precios enteros en unidades menores (`Money` ISO 4217) con precio de referencia (`compareAtPriceMinor`), categorías jerárquicas ordenables, matriz combinatoria de atributos/variantes con SKU único por tienda y libro mayor transaccional de inventario (*Kardex*).

**Páginas del Catálogo Maestro cubiertas en MVP (5 pantallas operativas):**
- `#031` Listado de productos (`/stores/[storeSlug]/products`)
- `#032` + `#033` Estudio unificado Crear / Editar producto (`/stores/[storeSlug]/products/new` y `/stores/[storeSlug]/products/[productId]`)
- `#034` Categorías jerárquicas (`/stores/[storeSlug]/categories`)
- `#036` Matriz de variantes y atributos (`/stores/[storeSlug]/variants`)
- `#037` Control de inventario y Kardex (`/stores/[storeSlug]/inventory`)
*(Incluye atributo `brandName` preparatorio para `#035` Marcas en Fase 2).*

---

## 2. Decisiones Cerradas por el Tech Lead

1. **Almacenamiento híbrido de medios y productos digitales (`AssetStoragePort`):** Soporte de subida de archivos locales desacoplada tras un puerto compatible con S3/Cloudflare R2 (máximo **8 imágenes** WebP/AVIF/JPEG/PNG de **5 MB** c/u por producto) + URLs externas HTTPS verificadas. Los productos `DIGITAL` admiten tanto carga de archivo privado (fuera de `/public`) como URL segura de entrega.
2. **Topes de variantes y cupos comerciales por plan (`PlanEntitlements`):** Hasta **3 ejes de opción** (ej. Talla, Color, Material) y **60 variantes** por producto. Cupo de productos activos/borrador por tienda según `stores.plan_tier`:
   - `FREE`: **25 productos**
   - `STARTER`: **250 productos**
   - `PROFESSIONAL`: **2,500 productos**
   - `ENTERPRISE`: **Ilimitado**
3. **Aritmética monetaria y protección histórica:** Todos los precios se persisten como enteros (`price_minor`, `compare_at_price_minor`) en la moneda base de la tienda. Productos con pedidos históricos (`has_historical_orders = true`) jamás se eliminan físicamente (`CB-01`: se archivan conservando integridad referencial).

---

## 3. Objetivos

- [x] Habilitar la sección `.02 Catálogo` en el menú lateral de 10 secciones y en la paleta `Ctrl + K` del comerciante, totalmente compatible con las 3 atmósferas globales (`Oscuro OBSIDIAN`, `Claro Arquitectónico`, `Protector de Vista`).
- [x] Implementar CRUD completo multi-tenant de categorías jerárquicas (`#034`) con prevención de ciclos padre-hijo y slugs únicos por `store_id`.
- [x] Implementar creación, edición, publicación y archivado de productos físicos/digitales (`#031`–`#033`) con validación de cupo `PlanEntitlements`, galería de hasta 8 imágenes y previsualización editorial en vivo.
- [x] Gestionar generación combinatoria y edición individual de variantes (`#036`) garantizando unicidad de `(store_id, sku)` y regla `compareAtPriceMinor > priceMinor`.
- [x] Proveer control transaccional de existencias y bitácora inmutable de movimientos `inventory_movements` (`#037`), disparando alerta automática en `merchant_notifications` al cruzar el umbral de bajo stock.

---

## 4. Fuera de Alcance (Diferido a Fase 2 y 3)

- Importación y exportación masiva CSV/Excel (`#038` — Fase 2 `011`), páginas públicas dedicadas por marca (`#035` — Fase 2) e inventario multi-almacén/sucursal (`015` / `016` — Fase 3).

---

## 5. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Propietario / Admin (`OWNER` / `ADMIN`) | Titular o administrador con membresía en `store_memberships` | CRUD completo de productos, categorías, medios, variantes y ajustes de inventario de su `store_id` |
| Colaborador (`STAFF`) | Operador comercial de la tienda | Consulta de catálogo/Kardex y ajustes operativos de stock (`#037`); sin borrado definitivo de productos ni categorías |

---

## 6. Requisitos Funcionales (Notación EARS)

### RF-01: Gestión unificada de productos y control de cupo por plan (`#031`–`#033`)
> **Cuando** un `OWNER` o `ADMIN` crea o actualiza un producto en su tienda, **el sistema debe** verificar el cupo disponible según `stores.plan_tier` (para altas nuevas), validar precios enteros en la moneda ISO 4217 del comercio, persistir imágenes (máx. 8) y metadatos digitales si es `DIGITAL`, y registrar la mutación en `audit_logs`.

**Criterios de aceptación:**
- [x] Si la tienda alcanza el tope de su plan (`25` en `FREE`), rechaza el alta con `PlanProductLimitReachedError` (`403`) e informa cómo ampliar el plan.
- [x] Dos tiendas distintas pueden tener un producto con el mismo `slug`, pero dentro del mismo `store_id` el `slug` se desambigua o valida como único.

### RF-02: Categorías jerárquicas libres de ciclos (`#034`)
> **Cuando** el comerciante crea, reordena o reasigna la categoría padre de una categoría, **el sistema debe** garantizar unicidad de `(store_id, slug)` e impedir que una categoría sea asignada como hija de sí misma o de cualquiera de sus descendientes.

**Criterios de aceptación:**
- [x] Eliminar una categoría desvincula sus productos (`category_id = NULL`) sin borrar los productos.

### RF-03: Matriz combinatoria de opciones y variantes con SKU único (`#036`)
> **Cuando** un producto define entre 1 y 3 ejes de opción (o variante única por defecto), **el sistema debe** mantener hasta 60 variantes con `sku`, `price_minor`, `compare_at_price_minor` y `stock_on_hand` individuales por variante.

**Criterios de aceptación:**
- [x] Si un `sku` ya está asignado a otra variante del mismo `store_id`, rechaza la operación con `DuplicateSkuError` (`409`).
- [x] Si `compare_at_price_minor` está definido y es menor o igual a `price_minor`, rechaza la operación (`CB-02`, `400`).

### RF-04: Ajuste transaccional de inventario y Kardex auditable (`#037`)
> **Cuando** un miembro autorizado ejecuta un ajuste de inventario (`delta` o conteo fijo) indicando motivo (`RESTOCK`, `MANUAL_CORRECTION`, `DAMAGE_LOSS`, `RETURN`), **el sistema debe** bloquear existencias negativas cuando `allow_backorder = false`, actualizar `stock_on_hand` en una transacción SQL, insertar el movimiento inmutable en `inventory_movements` y emitir notificación `INVENTORY` si `new_stock <= low_stock_threshold`.

**Criterios de aceptación:**
- [x] Todo cambio de stock deja traza exacta (`previous_stock`, `delta_quantity`, `new_stock`, `reason`, `actor_user_id`, `created_at`).
- [x] Ninguna consulta ni mutación permite leer o alterar productos, categorías, variantes o movimientos de otro `store_id`.

---

## 7. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|------------------|
| RNF-01 | Seguridad y validación multimedia | Solo `image/webp`, `image/png`, `image/jpeg`, `image/avif` <= `5 MB` (bloqueo de `.svg`/`.html`/ejecutables); activos digitales privados <= `25 MB` |
| RNF-02 | Filtrado rápido de catálogo | Búsqueda por título/SKU/marca y filtros por estado/tipo/categoría en `< 250ms` con índices compuestos por `store_id` |
| RNF-03 | Accesibilidad y 3 atmósferas | Contraste WCAG AA (`>= 4.5:1`) y soporte completo en `Oscuro OBSIDIAN`, `Claro Arquitectónico` y `Protector de Vista` |

---

## 8. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Intento de eliminar un producto con pedidos históricos (`has_historical_orders = true`) | Bloquea el borrado físico y ejecuta o exige archivado (`status = 'ARCHIVED'`), preservando intacto el historial |
| CB-02 | `compareAtPriceMinor <= priceMinor` | Rechazado con `InvalidCompareAtPriceError` (`400`) explicando que el precio de referencia debe superar al precio actual |
| CB-03 | Intento de publicar (`ACTIVE`) un producto `DIGITAL` sin archivo ni URL de entrega | Rechazado con `DigitalDeliverableRequiredError` (`400`) mientras no se adjunte entregable o se mantenga en `DRAFT` |
| CB-04 | Ciclo jerárquico en categorías (`A -> B -> A`) | Rechazado con `CategoryHierarchyCycleError` (`400`) |

---

## 9. Dependencias con otras Features

- **Depende de:** `000-universal-design-system`, `001-platform-foundation`, `003-auth-and-onboarding` y `004-merchant-core-and-settings`.
- **Habilita directamente:** `006-storefront-and-theme-editor`, `007-checkout-orders-and-customers` y `008-saas-subscriptions-and-billing`.
