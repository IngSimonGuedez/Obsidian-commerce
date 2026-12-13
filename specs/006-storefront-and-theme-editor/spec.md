# Especificación: 006 — Storefront Público, Editor Visual de Temas y SEO
> **Estado:** APROBADO
> **Versión:** 2.0.0 | **Fecha:** 2026-12-13
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent:** Aprobado tras respuestas A1–A3

---

## 1. Contexto y Motivación

Cada comercio creado en OBSIDIAN recibe su propia **tienda online pública independiente** para compradores, completamente aislada por `store_id`. Esta épica construye el **módulo de Diseño de Tienda y SEO del comerciante** y el **motor público de renderizado multi-tenant por plantillas** para que cualquier persona personalice tema, paleta de colores, tipografía, secciones de portada, menús, páginas legales y SEO sin escribir código.

**Páginas del Catálogo Maestro cubiertas en esta épica:**
- **Panel del Comerciante (`/stores/[storeSlug]/storefront/*`):**
  - `#056` Editor visual de tienda (estudio dividido en vivo)
  - `#057` Temas y plantillas (3 plantillas oficiales)
  - `#058` Personalización de colores y tipografía (con alerta WCAG en tiempo real)
  - `#059` Gestión de páginas informativas y legales
  - `#060` Menús y navegación del escaparate
  - `#062` Vista previa interactiva (Desktop/Móvil) y flujo Borrador → Publicar
  - `#076` Configuración SEO, metadatos OpenGraph y sitemap
- **Tienda Pública del Comprador (`/s/[storeSlug]/*` + rewrite automático `{storeSlug}.*`):**
  - `#094` Inicio de la tienda (hero, colecciones, productos destacados)
  - `#095` Catálogo general (filtros por categoría, rango de precio y orden)
  - `#096` Categorías (`/s/[storeSlug]/categories/[categorySlug]`)
  - `#097` Resultados de búsqueda (`/s/[storeSlug]/catalog?q=...`)
  - `#098` Detalle del producto (`/s/[storeSlug]/products/[productSlug]`) con selector interactivo de variantes, galería y JSON-LD `Product`
  - `#110` Contacto de la tienda (`/s/[storeSlug]/contact`)
  - `#113` Políticas de envío y devoluciones (`/s/[storeSlug]/pages/shipping`)
  - `#114` Política de privacidad (`/s/[storeSlug]/pages/privacy`)
  - `#115` Términos y condiciones (`/s/[storeSlug]/pages/terms`)

---

## 2. Decisiones Aprobadas por el Tech Lead

1. **3 Plantillas Oficiales MVP:**
   - `atelier-split` (**Atelier Split**): cabecera carbón elegante, lienzo blanco limpio y tarjetas nítidas.
   - `boutique-editorial` (**Boutique Editorial**): ritmo editorial, tipografía serif expresiva y fotografía protagónica.
   - `retail-catalog` (**Catálogo Retail**): enfoque en conversión rápida, barra de categorías prominente y badges claros.
2. **Doble Acceso Multi-Tenant:**
   - Ruta inmediata `/s/[storeSlug]/*` en `localhost:3000` (cero configuración DNS/hosts) + rewrite automático en `src/middleware.ts` para subdominios `{storeSlug}.*`.
3. **Estudio Dividido en Vivo (`#056`–`#062`):**
   - Panel izquierdo con capítulos estructurados (Plantilla, Colores y Tipografía, Secciones de Portada, Menús, Páginas Legales y SEO) + panel derecho con vista previa en tiempo real alternable entre **Escritorio / Móvil**, flujo **Guardar borrador → Publicar** y alerta automática de contraste WCAG.

---

## 3. Requisitos Funcionales (Notación EARS)

### RF-01: Separación Borrador vs Publicado (`#056`, `#062`)
> **Mientras** el comerciante edita plantilla, colores, fuentes, bloques, menús o SEO en el Editor de Tienda, **el sistema debe** persistir los cambios únicamente en `draft_config` sin afectar lo que ven los compradores en el storefront hasta que pulse explícitamente **Publicar cambios** (copiando `draft_config` → `published_config` con marca de tiempo `published_at` y registro en `audit_logs`).

### RF-02: Validación preventiva de contraste WCAG (`CB-02`, `#058`)
> **Cuando** el comerciante elige un color de fondo y un color de texto o acento cuya relación de contraste WCAG 2.1 sea inferior a `4.5:1`, **el editor debe** mostrar una advertencia legible indicando el ratio exacto y sugiriendo ajuste, sin bloquear el guardado en borrador.

### RF-03: Catálogo público, búsqueda, filtros y ficha de producto (`#094`–`#098`)
> **Cuando** un comprador visita el storefront de una tienda, **el sistema debe** mostrar exclusivamente productos en estado `ACTIVE` pertenecientes a ese `store_id`, permitir filtrar por categoría, buscar por texto, ordenar por precio/novedad y en la ficha `#098` cambiar de variante actualizando precio exacto (`Money`), SKU y disponibilidad en tiempo real.

### RF-04: Páginas informativas, legales y contacto (`#059`, `#110`, `#113`–`#115`)
> **El sistema debe** aprovisionar automáticamente páginas base editables por tienda (`shipping`, `privacy`, `terms`, `about`) y una página de contacto (`/s/[storeSlug]/contact`) alimentada con el correo, teléfono y dirección fiscal de la tienda (`store_settings`).

### RF-05: SEO técnico automático, JSON-LD, `sitemap.xml` y `robots.txt` (`#076`)
> **El sistema debe** generar dinámicamente metadatos `<title>`, `description` y OpenGraph por tienda/producto, inyectar JSON-LD `schema.org/Product` en `#098`, y exponer `/s/[storeSlug]/sitemap.xml` y `/s/[storeSlug]/robots.txt`. Si la tienda no está en estado `ACTIVE` (`DRAFT` o `SUSPENDED`), inyectará `robots: noindex, nofollow`.

---

## 4. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado |
|----|-----------|-------------------------|
| CB-01 | Comprador abre URL directa de producto en `DRAFT`, `ARCHIVED` o inexistente | Página `404` estilizada con el tema de la tienda y botón directo al catálogo |
| CB-02 | Comerciante configura fondo y texto con contraste `< 4.5:1` | Alerta visual en tiempo real con el ratio exacto (ej. `2.4:1`) |
| CB-03 | Tienda en estado `DRAFT` visitada sin sesión del propietario | Si el visitante no es miembro autenticado, muestra pantalla elegante de "Tienda en preparación" (y permite vista previa con `?preview=draft` al propietario autenticado) |
| CB-04 | Producto físico agotado (`stock = 0` y `allowBackorder = false`) | Muestra etiqueta "Agotado" y deshabilita el botón de compra preparatorio (conectará al carrito en Épica `007`) |

---

## 5. Dependencias

- **Depende de:** `000-universal-design-system`, `004-merchant-core-and-settings`, `005-catalog-and-inventory`.
- **Habilita:** `007-checkout-orders-and-customers`.
