# Arquitectura Maestra del Producto — Ecommerce SaaS Multi-tenant
> **Referencia SDD:** Complemento arquitectónico oficial subordinado a [`docs/constitution.md`](constitution.md).

---

## 1. Visión del Producto y Decisiones Estratégicas

Este sistema no es una tienda online individual, sino una **plataforma Ecommerce SaaS multi-tenant tipo Shopify** comercializable mediante suscripción mensual o anual. Cualquier emprendedor o empresa puede registrarse, crear su propia tienda independiente, personalizarla sin programar, vender productos físicos o digitales y escalar su operación.

| Dimensión Estratégica | Definición Aprobada |
|-----------------------|---------------------|
| **Modelo de Negocio** | **SaaS generalista tipo Shopify (Multi-tenant puro)**. Cada comercio opera su propio escaparate, catálogo, clientes y pedidos aislados. No existe un marketplace compartido entre comercios. |
| **Mercado Inicial (Fase 1)** | **Latinoamérica primero**, con arquitectura preparada desde el día 1 para **expansión internacional global** (monedas ISO 4217, zonas horarias UTC, impuestos configurables y pasarelas desacopladas). |
| **Planes Comerciales** | **Free**, **Starter**, **Professional** y **Enterprise**, gobernados por límites cuantitativos (productos, staff, comisiones) y feature flags por módulo. |
| **Alcance Funcional Total** | **138 páginas lógicas** distribuidas en 5 bloques operativos + **6 suites avanzadas internacionales** (Fase 3). |
| **Estrategia de Lanzamiento** | **Fase 1 MVP Comercial (~55 rutas lógicas / ~38 vistas reutilizables)** → **Fase 2 Plataforma Profesional** → **Fase 3 Competencia Internacional**. |

---

## 2. Arquitectura de Entornos Conectados

La plataforma se compone de **cuatro entornos centrales más la experiencia pública independiente de cada tienda**, conectados sobre un núcleo de dominio compartido pero con **sesiones, permisos y contextos de seguridad estrictamente separados**:

```mermaid
flowchart TB
    subgraph PUBLIC_SAAS["01. Sitio Web Comercial SaaS (www.plataforma.com)"]
        MKT["Landing · Precios · Comparativa · Plantillas · Legal (17 págs.)"]
    end

    subgraph AUTH_FLOW["02. Autenticación y Onboarding (auth / app.plataforma.com)"]
        AUTH["Login · Registro · 2FA · Invitaciones · Selector · Onboarding (10 págs.)"]
    end

    subgraph MERCHANT_ENV["03. Panel del Comerciante (app.plataforma.com/{storeSlug})"]
        M_ADMIN["Dashboard · Catálogo · Pedidos · Clientes · Marketing · Editor · Config · Billing (66 págs.)"]
    end

    subgraph BUYER_ENV["04. Tienda Pública del Comprador ({tienda}.plataforma.com / dominio propio)"]
        STOREFRONT["Motor de Plantillas · Catálogo · Carrito · Checkout · Cuenta Comprador (22 págs.)"]
    end

    subgraph SUPERADMIN_ENV["05. Superadministración SaaS (admin.plataforma.com)"]
        S_ADMIN["Métricas SaaS · Comercios · Suscripciones · Planes · Soporte · Auditoría (23 págs.)"]
    end

    PUBLIC_SAAS -->|"Conversión / Registro"| AUTH_FLOW
    AUTH_FLOW -->|"Crea / Selecciona comercio"| MERCHANT_ENV
    MERCHANT_ENV -->|"Publica catálogo, tema y precios"| BUYER_ENV
    BUYER_ENV -->|"Genera pedidos, clientes e ingresos"| MERCHANT_ENV
    SUPERADMIN_ENV -->|"Gobierna planes, límites, plantillas y estado"| MERCHANT_ENV
    SUPERADMIN_ENV -->|"Gestiona CMS comercial"| PUBLIC_SAAS
```

---

## 3. Separación de Dominios Web, Sesiones y Permisos

| Entorno | Host / Enrutamiento Lógico | Actor Principal | Alcance de Datos (`Tenant Scope`) |
|---------|---------------------------|-----------------|-----------------------------------|
| **01. Sitio Comercial SaaS** | `plataforma.com/*` | Visitante / Prospecto | Público global (contenido comercial del SaaS) |
| **02. Auth y Onboarding** | `app.plataforma.com/auth/*` y `/onboarding/*` | Usuario SaaS autenticado o en registro | Identidad global de usuario (`user_id`) previa o vinculada a `store_id` |
| **03. Panel del Comerciante** | `app.plataforma.com/stores/{storeSlug}/*` | Propietario (`Owner`) y Miembros del Equipo (`Staff`) | **Aislado estrictamente por `store_id`** + RBAC interno del comercio |
| **04. Tienda del Comprador** | `{storeSlug}.plataforma.com/*` *(y dominio propio en Fase 2)* | Comprador anónimo o Comprador registrado | **Aislado estrictamente por `store_id`** (un comprador en Tienda A no comparte carrito ni cuenta con Tienda B) |
| **05. Superadministración** | `admin.plataforma.com/*` | Dueño del SaaS y Equipo Interno (`Superadmin`, `Support`, `Finance`) | **Transversal de plataforma** con bitácora obligatoria en `audit_logs` y protección 2FA |

---

## 4. Organización del Menú Principal del Comerciante (UX de 10 Secciones)

Para evitar exponer 66 enlaces sueltos en la navegación lateral del comerciante, todas las pantallas del **Panel del Propietario de la Tienda** se agrupan en **10 secciones jerárquicas**:

| # | Sección en Barra Lateral | Submódulos Agrupados | Páginas del Catálogo |
|---|--------------------------|----------------------|----------------------|
| 1 | **General** | Dashboard · Notificaciones · Actividad reciente | `#028` – `#030` |
| 2 | **Catálogo** | Productos · Categorías · Marcas · Variantes · Inventario · Importar/Exportar | `#031` – `#038` |
| 3 | **Ventas** | Todos los pedidos · Estados · Devoluciones y reembolsos · Facturas y comprobantes | `#039` – `#045` |
| 4 | **Clientes** | Directorio · Perfil del cliente · Segmentos · Reseñas y valoraciones | `#046` – `#049` |
| 5 | **Marketing** | Centro de marketing · Cupones · Promociones · Carritos abandonados · Campañas · Fidelización | `#050` – `#055` |
| 6 | **Diseño de tienda** | Editor visual · Temas · Colores y tipografía · Páginas · Navegación · Banners · Publicación · SEO | `#056` – `#062`, `#076` – `#078` |
| 7 | **Analítica** | Resumen de ventas · Reportes de productos, pedidos y clientes · Conversiones | `#071` – `#075` |
| 8 | **Integraciones** | Marketplace de aplicaciones · Mis integraciones · API y webhooks | `#079` – `#081` |
| 9 | **Configuración** | General · Pagos · Envíos y zonas · Impuestos · Monedas · Idiomas · Dominios · Equipo · Seguridad · Soporte | `#063` – `#070`, `#082` – `#084`, `#089` – `#093` |
| 10 | **Mi suscripción** | Mi plan · Cambiar de plan · Historial de facturación · Métodos de pago SaaS | `#085` – `#088` |

---

## 5. Pilares para Competir en Latinoamérica y Escalar al Mundo

1. **Multi-tenancy con aislamiento verificable:** Toda entidad operativa del comercio exige `store_id`. Los tests de integración de cada épica deben incluir pruebas negativas de acceso cruzado (*Tenant A nunca lee ni modifica recursos de Tenant B*).
2. **Motor de Planes y Entitlements (`Free`, `Starter`, `Professional`, `Enterprise`):** Los límites (cantidad de productos, miembros de equipo, plantillas premium, comisiones por transacción, acceso a reportes o API) se evalúan mediante un servicio central de `PlanEntitlements`, nunca con condicionales dispersos en la interfaz.
3. **Adaptadores Regionales para LATAM + Global:**
   - **Pagos de Suscripción SaaS y Checkout de Tienda:** Arquitectura basada en `PaymentProviderAdapter` (preparada para Stripe + Mercado Pago / pasarelas locales en LATAM + pago manual/transferencia verificable).
   - **Impuestos y Facturación:** Reglas de impuestos configurables por país/región (IVA en México/Colombia/Chile/Argentina/España, IGV en Perú, ITBMS en Panamá, Sales Tax, precios con o sin impuesto incluido).
   - **Monedas, Idiomas y Zonas Horarias:** Soporte nativo de códigos ISO 4217 (USD, MXN, COP, PEN, CLP, ARS, BRL, DOP, EUR), manejo de decimales según moneda (ej. CLP sin centavos vs USD/MXN con 2 decimales) e infraestructura `i18n` lista desde Fase 1 (español base en MVP, extensible a portugués e inglés en Fase 2).
4. **Experiencia sin código (No-Code Store Builder):** Las 22 páginas de la tienda pública del comprador se generan dinámicamente a partir de **plantillas parametrizadas en JSON + tokens de diseño** (colores, tipografías, bloques hero, colecciones), evitando desarrollos a medida por cliente.
5. **Cumplimiento Legal, Accesibilidad y Mobile-First:** Storefronts y checkout optimizados para tráfico móvil (predominante en redes sociales en LATAM), cumplimiento WCAG AA base y gestión de consentimiento/políticas legales tanto a nivel SaaS como por tienda individual.
