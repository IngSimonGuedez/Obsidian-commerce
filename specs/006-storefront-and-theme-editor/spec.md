# Especificación: 006 — Storefront Público, Editor Básico de Plantillas y SEO
> **Estado:** BORRADOR
> **Versión:** 1.0.0 | **Fecha:** 2026-12-06
> **Aprobado por:** — | **Spec Agent sesión:** Pendiente de refinamiento

---

## 1. Contexto y Motivación

Cada cliente que contrata el SaaS obtiene automáticamente su propia **tienda online independiente** para sus compradores. Esta épica conecta el **módulo de Diseño y SEO del comerciante** con el **motor público de renderizado por plantillas** para que cualquier comercio personalice colores, tipografías, portada, navegación y políticas sin tocar código.

**Páginas del Catálogo Maestro cubiertas en MVP:**
- **Panel del Comerciante:** `#056` Editor visual básico · `#057` Temas y plantillas · `#058` Colores y tipografía · `#059` Gestión de páginas · `#060` Menús y navegación · `#062` Vista previa y publicación · `#076` Configuración SEO.
- **Tienda del Comprador:** `#094` Inicio de la tienda · `#095` Catálogo general · `#096` Categorías · `#097` Resultados de búsqueda · `#098` Detalle del producto · `#110` Contacto de la tienda · `#113` Políticas de envío/devoluciones · `#114` Privacidad · `#115` Términos y condiciones.

---

## 2. Objetivos

- [ ] Renderizar dinámicamente la tienda pública de cada comercio bajo su subdominio `{storeSlug}.plataforma.com` aplicando los tokens de marca y bloques de su plantilla activa.
- [ ] Permitir al comerciante editar secciones de inicio (hero, colecciones destacadas, grilla de productos), colores, tipografía, menús y páginas legales en modo **borrador → vista previa → publicar**.
- [ ] Garantizar SEO técnico automático por tienda: SSR, metadatos dinámicos, datos estructurados `Product` JSON-LD y `sitemap.xml` propio por comercio.

---

## 3. Fuera de Alcance (Diferido a Fase 2)

- Constructor libre *drag-and-drop* a nivel píxel arbitrario (en MVP se usa un editor estructurado por secciones parametrizadas, rápido, limpio y 100% responsive).
- Biblioteca multimedia avanzada (`#061`), redirecciones 301 manuales (`#078`), lista de favoritos (`#099`) y dominios propios (`#070` — Fase 2).

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Propietario de Tienda (`StoreOwner`) | Personaliza y publica el diseño de su tienda | Edición de borrador de tema, páginas, menús y publicación |
| Comprador / Visitante | Explora la tienda pública del comercio | Navegación pública de productos activos y páginas publicadas |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01:Separación entre borrador de diseño y versión publicada (`#056`, `#062`)
> **Mientras** el comerciante edita colores, bloques o textos en el editor de tienda, **el sistema debe** guardar los cambios en estado `draft` para previsualización sin alterar lo que ven los compradores reales hasta que pulse explícitamente **Publicar**.

**Criterios de aceptación:**
- [ ] La vista previa (`#062`) permite alternar entre simulación móvil y escritorio.

### RF-02: Catálogo público, búsqueda y ficha de producto (`#094`–`#098`)
> **Cuando** un comprador visita el storefront de una tienda, **el sistema debe** mostrar exclusivamente productos en estado `ACTIVE` de ese `store_id`, permitiendo filtrar por categoría/precio, buscar por texto y seleccionar variantes disponibles en la ficha `#098`.

**Criterios de aceptación:**
- [ ] Al cambiar de variante (ej. Talla `M` → `L`), se actualizan en tiempo real el precio, imagen asociada y estado de disponibilidad.

### RF-03: Configuración SEO y Sitemap automático por tienda (`#076`)
> **El sistema debe** exponer automáticamente `/robots.txt` y `/sitemap.xml` específicos por cada tienda publicada, incluyendo URLs limpias de productos y colecciones activas.

**Criterios de aceptación:**
- [ ] Una tienda en modo no publicado o suspendida incluye `noindex` para evitar indexación prematura.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Velocidad de Storefront | TTFB < 300ms mediante caché invalidada al publicar cambios (*on-demand revalidation*) |
| RNF-02 | Mobile-First | 100% de las plantillas operables en pantallas desde 360px de ancho sin desbordamiento horizontal |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Comprador abre URL directa de un producto archivado o borrado | Respuesta `404` estilizada con el tema de la tienda y sugerencia de volver al catálogo |
| CB-02 | Comerciante elige colores de fondo y texto sin contraste legible | El editor muestra advertencia preventiva de contraste WCAG |

---

## 8. Dependencias con otras Features

- **Depende de:** `004-merchant-core-and-settings` y `005-catalog-and-inventory`.
- **Es prerrequisito de:** `007-checkout-orders-and-customers`.

---

## 9. Preguntas Abiertas (Para sesión con Spec Agent)

- [ ] ¿Con cuántas plantillas base oficiales saldrá el MVP Fase 1 (ej. 2 o 3 temas versátiles: Minimalista Moda/Retail, Tecnología/General y Catálogo Rápido)?
