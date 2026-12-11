# Hoja de Ruta SDD — Fases, Épicas y Orden de Ejecución
> **Propósito:** Organizar el alcance total del Ecommerce SaaS (138 páginas core + 6 suites internacionales) en **épicas SDD modulares y secuenciales** dentro de [`specs/`](../specs/).

---

## 1. Estrategia de Construcción Progresiva

Siguiendo el principio constitucional **2.1 Simplicidad ante todo**, el producto se divide en **3 fases evolutivas** y **18 épicas SDD**:

1. **Fase 1 — MVP Comercial (`001` a `009`):** Producto comercialmente completo y operable en Latinoamérica con arquitectura lista para el mundo (~65 rutas lógicas resueltas mediante ~48 vistas reutilizables). Sus carpetas ya están creadas en `specs/`.
2. **Fase 2 — Plataforma Profesional (`010` a `013`):** Completa las 138 páginas del catálogo core con marketing automatizado, analítica profunda, multidioma/multimoneda/dominios propios y ecosistema de apps/webhooks.
3. **Fase 3 — Competencia Internacional (`014` a `018`):** Capacidades *enterprise* (B2B mayorista, POS físico, logística multi-almacén, IA y venta multicanal).

---

## 2. Grafo de Dependencias — Fase 1 (MVP Comercial)

```mermaid
flowchart TD
    E000["000 · Sistema de Diseño y Frontend Universal"]
    E001["001 · Fundación Multi-tenant y Arquitectura Base"]
    E002["002 · Sitio Público Comercial y Páginas Legales"]
    E003["003 · Autenticación, Acceso y Onboarding de Tienda"]
    E004["004 · Panel del Comerciante: Core, Configuración y Soporte"]
    E005["005 · Catálogo, Productos, Categorías e Inventario"]
    E006["006 · Storefront Público, Editor Básico de Temas y SEO"]
    E007["007 · Carrito, Checkout, Pagos LATAM/Global, Pedidos y Clientes"]
    E008["008 · Planes Comerciales, Suscripciones y Facturación SaaS"]
    E009["009 · Panel de Superadministrador SaaS (Gobierno Global)"]

    E000 --> E002
    E000 --> E003
    E000 --> E004
    E001 --> E002
    E001 --> E003
    E003 --> E004
    E003 --> E008
    E004 --> E005
    E005 --> E006
    E005 --> E007
    E006 --> E007
    E004 --> E009
    E008 --> E009
```

---

## 3. Mapa Completo de las 18 Épicas SDD

### Fase 1 — MVP Comercial (Carpetas activas en `specs/`)

| Código | Carpeta en `specs/` | Entorno Principal | Páginas del Catálogo Cubiertas | Dependencias |
|--------|---------------------|-------------------|--------------------------------|--------------|
| **000** | [`000-universal-design-system`](../specs/000-universal-design-system/spec.md) | Transversal UI | Tokens *Obsidian Cobalt & Solar Gold*, App Shell, KPI Glow Cards, tablas, tabs, forms y `/design-system` | Ninguna |
| **001** | [`001-platform-foundation`](../specs/001-platform-foundation/spec.md) | Transversal | Base técnica multi-tenant, PostgreSQL, RBAC, dinero/UTC, auditoría y CI | Ninguna |
| **002** | [`002-commercial-website`](../specs/002-commercial-website/spec.md) | 01. Sitio Comercial | `#001`–`#003`, `#005`, `#010`–`#011`, `#013`–`#015`, `#017` | `001` |
| **003** | [`003-auth-and-onboarding`](../specs/003-auth-and-onboarding/spec.md) | 02. Auth y Onboarding | `#018`–`#022`, `#026`–`#027` | `001` |
| **004** | [`004-merchant-core-and-settings`](../specs/004-merchant-core-and-settings/spec.md) | 03. Panel Comerciante | `#028`–`#029`, `#063`, `#067`, `#090`–`#092` + Menú de 10 secciones | `001`, `003` |
| **005** | [`005-catalog-and-inventory`](../specs/005-catalog-and-inventory/spec.md) | 03. Panel Comerciante | `#031`–`#034`, `#036`–`#037` *(+ atributo marca base de `#035`)* | `004` |
| **006** | [`006-storefront-and-theme-editor`](../specs/006-storefront-and-theme-editor/spec.md) | 03. Panel + 04. Storefront | `#056`–`#060`, `#062`, `#076`, `#094`–`#098`, `#110`, `#113`–`#115` | `004`, `005` |
| **007** | [`007-checkout-orders-and-customers`](../specs/007-checkout-orders-and-customers/spec.md) | 03. Panel + 04. Storefront | `#039`–`#043`, `#045`–`#047`, `#064`–`#065`, `#100`–`#104`, `#107`–`#108` | `005`, `006` |
| **008** | [`008-saas-subscriptions-and-billing`](../specs/008-saas-subscriptions-and-billing/spec.md) | 03. Panel Comerciante | `#085`–`#088` + motor `PlanEntitlements` (`Free`/`Starter`/`Pro`/`Enterprise`) | `003`, `004` |
| **009** | [`009-superadmin-control-center`](../specs/009-superadmin-control-center/spec.md) | 05. Superadministrador | `#116`–`#122`, `#130`, `#133` | `004`, `008` |

---

### Fase 2 — Plataforma Profesional (Se instancian al cerrar Fase 1)

| Código | Carpeta Reservada | Alcance Principal | Páginas Restantes Cubiertas |
|--------|-------------------|-------------------|-----------------------------|
| **010** | `010-marketing-and-promotions` | Cupones de tienda y SaaS, promociones automáticas, carritos abandonados, campañas, fidelización, segmentos, reseñas, devoluciones avanzadas y wishlist | `#044`, `#048`–`#055`, `#099`, `#106`, `#109`, `#124` |
| **011** | `011-analytics-and-reports` | Reportes avanzados de ventas/productos/pedidos/clientes/conversión, importador CSV de catálogo, centro de ayuda, CMS comercial e informes financieros SaaS | `#007`, `#009`, `#038`, `#071`–`#075`, `#089`, `#123`, `#132`, `#137` |
| **012** | `012-internationalization-and-domains` | Dominios propios con SSL, multidioma real (panel y tiendas), multimoneda activa, zonas de envío avanzadas, plantillas globales, SEO avanzado y DPA legal | `#004`, `#016`, `#061`, `#066`, `#068`–`#070`, `#077`–`#078`, `#127`, `#134` |
| **013** | `013-apps-webhooks-and-rbac` | 2FA obligatorio/opcional, invitaciones y RBAC granular de equipos, marketplace de aplicaciones, webhooks/API privada, anuncios y monitoreo de plataforma | `#008`, `#023`–`#025`, `#030`, `#079`–`#084`, `#126`, `#128`–`#129`, `#131`, `#135`–`#136`, `#138` |

---

### Fase 3 — Competencia Internacional (Escalamiento Global)

| Código | Carpeta Reservada | Capacidades Diferenciadoras |
|--------|-------------------|-----------------------------|
| **014** | `014-b2b-wholesale` | Precios especiales mayoristas, cotizaciones (RFQ), compras por volumen, cuentas empresariales y flujos de aprobación |
| **015** | `015-pos-and-branches` | Punto de Venta (POS) presencial, apertura/arqueo de caja, sucursales y sincronización unificada de stock |
| **016** | `016-advanced-logistics` | Conectores directos con transportistas, etiquetas automáticas, portal de devoluciones y gestión multi-almacén |
| **017** | `017-commerce-ai` | Generación IA de descripciones y recursos visuales, asistente inteligente de configuración, análisis predictivo y recomendaciones |
| **018** | `018-multichannel-and-public-api` | Sincronización con Instagram/Facebook, Google Shopping, marketplaces externos, multi-storefront por comercio y ecosistema developer |

---

## 4. Protocolo Operativo por cada Épica SDD

Para avanzar sin deuda técnica ni ambigüedades, **cada carpeta `specs/00X-.../` sigue estrictamente estas 4 compuertas**:

1. **Compuerta 1 — Especificación (`Spec Agent`):**
   - Comando sugerido: *"Actúa como Spec Agent para `specs/001-platform-foundation/spec.md`"*.
   - Resuelve las **Preguntas Abiertas** de la épica con el Tech Lead y pasa `spec.md` de `BORRADOR` a `APROBADO`.
2. **Compuerta 2 — Diseño Técnico y Desglose (`Architect Agent`):**
   - Comando sugerido: *"Actúa como Architect Agent para `specs/001-platform-foundation`"*.
   - Con `spec.md` aprobado, completa `plan.md` y desglosa `tasks.md` en tareas atómicas `T-01`, `T-02`... hasta recibir `APROBADO`.
3. **Compuerta 3 — Implementación Atómica (`Coder Agent`):**
   - Comando sugerido: *"Actúa como Coder Agent e implementa `T-01` de `specs/001-platform-foundation/tasks.md`"*.
   - Implementa **una tarea a la vez** con sus tests automatizados y validación de linter/tipos.
4. **Compuerta 4 — Auditoría de Calidad (`Reviewer Agent`):**
   - Comando sugerido: *"Actúa como Reviewer Agent para auditar `T-01` de `specs/001-platform-foundation/tasks.md`"*.
   - Verifica constitución, aislamiento multi-tenant, tests y seguridad antes de que el Tech Lead marque `[x]`.
