# Especificación: 005 — Catálogo, Productos, Categorías e Inventario
> **Estado:** BORRADOR
> **Versión:** 1.0.0 | **Fecha:** 2026-12-06
> **Aprobado por:** — | **Spec Agent sesión:** Pendiente de refinamiento

---

## 1. Contexto y Motivación

Permite a cada comerciante construir y administrar su oferta comercial: productos físicos y digitales, galería de imágenes, precios regulares y de oferta (`compareAtPrice`), SKU, categorías jerárquicas, variantes combinadas (ej. talla + color) y control de existencias en tiempo real.

**Páginas del Catálogo Maestro cubiertas en MVP:**
- `#031` Listado de productos · `#032` Crear producto · `#033` Editar producto *(interfaz unificada con `#032`)* · `#034` Categorías · `#036` Variantes y atributos · `#037` Inventario *(+ campo de marca base preparatorio para `#035`)*.

---

## 2. Objetivos

- [ ] Soportar creación, edición, archivado y publicación (`DRAFT`, `ACTIVE`, `ARCHIVED`) de productos físicos y digitales.
- [ ] Gestionar opciones y variantes con SKU, precio e inventario independiente por variante.
- [ ] Organizar productos mediante categorías ordenables con slugs amigables para SEO.
- [ ] Controlar el stock disponible, permitiendo decidir por producto si se rastrea inventario o se permite vender sin stock.

---

## 3. Fuera de Alcance (Diferido a Fase 2 y 3)

- Importación y exportación masiva CSV/Excel (`#038` — Fase 2), módulo dedicado de marcas con landing propia (`#035` — Fase 2) e inventario multi-almacén (`016` — Fase 3).

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Propietario de Tienda (`StoreOwner`) | Administrador del catálogo de su tienda | CRUD completo de productos, categorías, variantes y ajustes de stock de su `store_id` |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Gestión unificada de productos y límite por plan (`#031`–`#033`)
> **Cuando** el comerciante intenta crear un nuevo producto, **el sistema debe** verificar primero el cupo permitido por su plan SaaS activo (`PlanEntitlements`) y, si dispone de cupo, persistir el producto con sus imágenes, precios, tipo (`PHYSICAL` | `DIGITAL`) y estado.

**Criterios de aceptación:**
- [ ] Si alcanza el tope de productos de su plan, muestra un aviso claro con acceso directo a mejorar de plan (`#086`).
- [ ] El slug del producto es único dentro de la misma tienda (`store_id + slug`), aunque dos tiendas distintas vendan un producto con el mismo nombre.

### RF-02: Generación y validación de variantes (`#036`)
> **Cuando** un producto define atributos (ej. Talla: `S, M` y Color: `Negro, Blanco`), **el sistema debe** generar o actualizar las combinaciones de variantes permitiendo definir precio, SKU y stock individual por variante.

**Criterios de aceptación:**
- [ ] El SKU no puede duplicarse dentro de un mismo `store_id`.

### RF-03: Control transaccional de inventario (`#037`)
> **Mientras** un producto tenga habilitado el seguimiento de inventario y deshabilitada la venta sin existencias, **el sistema debe** impedir compras por encima del stock disponible y registrar cada ajuste manual de inventario con motivo y marca temporal.

**Criterios de aceptación:**
- [ ] El inventario nunca cae a valores negativos cuando la sobreventa está desactivada.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Optimización multimedia | Validación de formato/tamaño de imágenes (WebP/AVIF/JPEG/PNG, máx. 5 MB por archivo) |
| RNF-02 | Búsqueda en panel | Filtrado del listado `#031` en < 250ms con hasta 10,000 SKUs por tienda |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Eliminación de un producto que ya forma parte de pedidos históricos | Se bloquea el borrado físico o se realiza *soft-delete/archive* preservando intacta la información histórica del pedido |
| CB-02 | Precio de oferta (`compareAtPrice`) menor al precio de venta actual | Rechazado por validación de negocio con mensaje claro |

---

## 8. Dependencias con otras Features

- **Depende de:** `004-merchant-core-and-settings` (y consulta límites de `008-saas-subscriptions-and-billing`).
- **Es prerrequisito de:** `006-storefront-and-theme-editor` y `007-checkout-orders-and-customers`.

---

## 9. Preguntas Abiertas (Para sesión con Spec Agent)

- [ ] Para **productos digitales** en el MVP: ¿se entregará mediante enlace seguro de descarga alojado en almacenamiento de objetos (S3/R2 compatible) tras confirmar el pago, o mediante URL externa?
- [ ] ¿Cuántas imágenes máximas por producto y variantes máximas por producto se permitirán en el MVP?
