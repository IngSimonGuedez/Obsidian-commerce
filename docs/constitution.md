# Constitución del Proyecto — Reglas Innegociables
> **Documento de máxima prioridad. No puede ser modificado por ningún agente sin aprobación explícita del Tech Lead.**

---

## 1. Identidad del Proyecto

| Campo | Valor |
|-------|-------|
| **Nombre del Proyecto** | Ecommerce SaaS Platform *(nombre comercial por confirmar)* |
| **Descripción** | Plataforma Ecommerce SaaS multi-tenant tipo Shopify que permite a cualquier persona o empresa crear, configurar, operar y escalar su propia tienda online internacional mediante suscripción mensual o anual. |
| **Modelo de Negocio** | SaaS generalista multi-tenant puro (tiendas independientes por comercio + panel de comerciante + sitio comercial SaaS + superadministración global) |
| **Mercado Objetivo** | Fase 1 (MVP): Latinoamérica primero · Arquitectura preparada desde el inicio para expansión internacional global |
| **Tech Lead** | Saimon *(Tech Lead del Proyecto)* |
| **Organización / Empresa** | Proyecto Ecommerce SaaS — Pasantía / Producto Comercial 2026 |
| **Fecha de inicio** | 2026-11-09 |
| **Última revisión** | 2026-12-06 |
| **Stack tecnológico** | TypeScript, Next.js (App Router), Backend Modular (NestJS / servicios modulares tipados), PostgreSQL, Prisma/Drizzle ORM |

---

## 2. Principios de Diseño (Inmutables)

### 2.1 Simplicidad ante todo
- Privilegia siempre la solución más simple que resuelva el problema actual de la fase activa (MVP Fase 1 antes que Fase 2 o 3).
- Evita over-engineering: no añadas microservicios ni abstracciones prematuras que no estén justificadas por una tarea aprobada.
- Reutiliza vistas y plantillas funcionales (ej. formulario compartido crear/editar producto, layout compartido por rol) para mantener coherencia en las 138 rutas lógicas del alcance total.

### 2.2 Separación de responsabilidades y entornos
- La lógica de negocio **nunca** debe mezclarse con la capa de presentación (UI) ni con el acceso directo a base de datos.
- Cada módulo o clase tiene **una sola razón para cambiar** (Principio de Responsabilidad Única).
- Los **4 entornos del sistema** mantienen límites estrictos de permisos, sesiones y responsabilidades:
  1. **Sitio Público Comercial SaaS** (captación y venta de suscripciones).
  2. **Autenticación, Acceso y Onboarding** (identidad transversal y aprovisionamiento de tiendas).
  3. **Panel del Comerciante (Merchant Admin)** (operación privada de una tienda específica).
  4. **Tienda Pública del Comprador (Storefront)** (experiencia de compra aislada por comercio mediante plantillas).
  5. **Panel de Superadministrador SaaS** (gobierno global de plataforma, planes, cobros y soporte sin invadir datos operativos sin trazabilidad).

### 2.3 Aislamiento Multi-tenant estricto (Innegociable)
- Cada comercio (`tenant` / `store`) posee sus propios productos, pedidos, clientes, configuraciones, dominios y miembros de equipo.
- **Ninguna** consulta, caché, archivo o endpoint de tienda puede exponer ni mutar registros de otro comercio.
- Toda tabla perteneciente al dominio de un comercio **debe** incluir `store_id` (o `tenant_id`) indexado y validado en capa de dominio/acceso a datos (y Row-Level Security en PostgreSQL cuando aplique).

### 2.4 Internacionalización y localización desde los cimientos (LATAM-first, Global-ready)
- Nunca hardcodees textos visibles al usuario, símbolos monetarios (`$`), tasas impositivas fijas ni husos horarios locales.
- Todas las fechas/horas se almacenan en **UTC (`TIMESTAMPTZ`)** y se renderizan según la zona horaria configurada por la tienda o el usuario.
- Los importes monetarios se almacenan como enteros en la unidad mínima (`amount_minor` / centavos) o `DECIMAL` de precisión fija junto a su código ISO 4217 (`currency_code`), **nunca** usando `float` nativo.
- Las integraciones de pago, impuestos y envíos deben implementarse tras contratos/adaptadores desacoplados para soportar pasarelas de Latinoamérica (ej. Mercado Pago, Stripe LATAM, pasarelas locales) y globales sin reescribir el checkout.

### 2.5 Código legible sobre código inteligente
- Código que se entiende en una lectura es mejor que código que necesita comentarios.
- Los nombres de variables, funciones, tipos y clases deben ser autodescriptivos en **inglés**.
- No uses abreviaciones ambiguas. Prefiere `storeSubscriptionService` sobre `strSubSvc`.

### 2.6 Tests no son opcionales
- Todo código de producción **debe** tener tests automatizados.
- Ninguna tarea de `tasks.md` se marca `[x]` sin que sus tests pasen y el Reviewer Agent la apruebe.
- El **coverage mínimo aceptable** es: **80%** global en capa de dominio/aplicación (y **90%+** en aislamiento multi-tenant, cálculo de totales/impuestos, checkout y facturación de suscripciones).

### 2.7 Seguridad y privacidad por defecto
- Nunca hardcodees credenciales, llaves de pasarelas, tokens o secrets en el código fuente.
- Usa variables de entorno validadas al arranque (`.env` excluido en `.gitignore`, con `.env.example` documentado).
- Valida y sanitiza toda entrada externa con esquemas tipados (ej. `Zod` / `class-validator`).
- Audita acciones críticas (cambios de plan, reembolsos, accesos de superadmin, cambios de permisos) en registros trazables (`audit_logs`).

### 2.8 ORIGINALIDAD SIEMPRE (Cero Diseño IA y Cero Componentes Genéricos)
- **Regla innegociable de producto:** Ninguna pantalla, layout ni componente UI puede parecer una plantilla genérica de IA ni un kit SaaS repetitivo por defecto.
- **Prohibido por diseño:** Héroes centrados genéricos, filas repetitivas de tarjetas redondeadas con iconos flotantes, badges chillones, efectos neón, gradientes multicolores, *steppers* de círculos numerados, *loaders* `animate-pulse` genéricos o formularios encajonados sin criterio compositivo.
- **Requisito obligatorio de autoría:** Todo componente y cada nueva pantalla debe concebirse desde composición, asimetría, tipografía editorial y espacio negativo bajo [`.agents/skills/obsidian-art-direction/SKILL.md`](../.agents/skills/obsidian-art-direction/SKILL.md) y auditarse con `impeccable`.
- **Causa de rechazo inmediato:** El `Reviewer Agent` rechazará cualquier implementación que, aun funcionando técnicamente, luzca como una plantilla estándar de IA.

---

## 3. Reglas de Arquitectura

- **Lenguaje principal:** TypeScript (`strict: true`, prohibido `any` sin justificación explícita).
- **Frontend y SSR/Storefront:** Next.js (App Router) con renderizado híbrido (SSR/ISR para SEO en Sitio Comercial y Storefront de tiendas; SPA interactiva protegida para paneles de Comerciante y Superadmin).
- **Backend / Dominio:** Arquitectura Modular (Monolito Modular con separación Clean/Hexagonal por dominios; NestJS o módulos de dominio desacoplados sobre Node.js, a confirmar en `specs/001-platform-foundation/plan.md`).
- **Base de datos principal:** PostgreSQL (relacional, transacciones ACID, soporte JSONB para atributos dinámicos/temas y RLS para multi-tenancy).
- **ORM / Acceso a datos:** Prisma o Drizzle ORM (tipado estático end-to-end y migraciones versionadas; elección exacta documentada en `specs/001-platform-foundation/plan.md`).
- **API:** REST documentada con OpenAPI 3.1 (y webhooks firmados con HMAC para integraciones).

### 3.1 Estructura de carpetas obligatoria

```text
src/
├── apps/                        # Aplicaciones o entrypoints por entorno (si aplica monorepo/modular)
│   ├── marketing/               # 01. Sitio público comercial del SaaS
│   ├── auth/                    # 02. Flujos transversales de autenticación y onboarding
│   ├── merchant-admin/          # 03. Panel del propietario de la tienda
│   ├── storefront/              # 04. Tienda pública renderizada por plantillas (multi-tenant)
│   └── superadmin/              # 05. Panel de superadministración SaaS
├── modules/                     # Módulos de negocio desacoplados (Clean / Hexagonal)
│   ├── identity/                # Usuarios, sesiones, 2FA, membresías y RBAC
│   ├── tenants/                 # Comercios, subdominios, dominios propios y configuración
│   ├── billing-saas/            # Planes, suscripciones, trials, cupones SaaS y cobros
│   ├── catalog/                 # Productos, variantes, categorías, marcas e inventario
│   ├── storefront-themes/       # Plantillas, editor visual, páginas, menús y SEO
│   ├── orders-checkout/         # Carrito, checkout, pagos de tienda, envíos, pedidos y facturas
│   ├── customers/               # Compradores de tienda, direcciones, segmentos y reseñas
│   ├── marketing-store/         # Cupones de tienda, promociones y campañas
│   ├── analytics/               # Métricas de tienda y métricas globales SaaS
│   └── platform-ops/            # Soporte, anuncios, auditoría y estado del sistema
└── shared/                      # Utilidades puras, tipos base (Money, Locale, TenantContext), errores
```

> *Nota:* El `Architect Agent` podrá refinar la organización exacta (monorepo `pnpm workspaces` vs aplicación modular unificada) en `specs/001-platform-foundation/plan.md`, respetando siempre esta separación de dominios.

### 3.2 Convenciones de nombrado

| Elemento | Convención | Ejemplo |
|----------|-----------|---------|
| Variables y propiedades | `camelCase` | `storeSlug`, `netRevenue` |
| Funciones y métodos | `camelCase` | `calculateOrderTotals()` |
| Clases, Tipos, Interfaces y Componentes React | `PascalCase` | `StoreRepository`, `ProductVariantForm` |
| Constantes globales | `SCREAMING_SNAKE_CASE` | `DEFAULT_TRIAL_DAYS` |
| Archivos de código | `kebab-case` | `subscription-plan.service.ts` |
| Carpetas | `kebab-case` | `orders-checkout/` |
| Tablas y columnas SQL | `snake_case` | `store_memberships`, `tenant_id` |

---

## 4. Reglas de Control de Versiones

- **Rama principal:** `main`
- **Estrategia:** Feature branches (`feature/<epic-o-tarea>`, `fix/<nombre>`, `docs/<nombre>`) → Pull Request → Revisión → Merge.
- **Regla de commits por cambio:** Por cada cambio realizado se debe generar y subir un commit inmediatamente.
- **Idioma y tono de commits:** Todos los commits se escriben en **español**, con redacción natural y técnica propia de un ingeniero en sistemas (evitando mensajes genéricos o robóticos de IA). Formato Conventional Commits:

```text
feat(catalogo): valida unicidad de SKU por tienda al registrar variantes
fix(checkout): corrige cálculo negativo cuando el cupón supera el subtotal
docs(arquitectura): define aislamiento multi-tenant y flujo de suscripciones
test(tenants): comprueba que tienda A no pueda consultar pedidos de tienda B
refactor(pagos): desacopla adaptador de Mercado Pago detrás de interfaz común
chore(repo): ajusta reglas de gitignore y hooks de calidad
```

- **Prohibido** hacer push directo a `main` con código no revisado.
- Cada PR de implementación debe estar vinculado a una tarea específica (`T-XX`) de `specs/<feature>/tasks.md`.

---

## 5. Reglas de Documentación

- Todos los documentos de especificación, arquitectura y gobierno (`.md` en `docs/`, `specs/`, `.agents/`) se escriben en **español**.
- El código fuente (identificadores, tipos, comentarios técnicos, nombres de tests) se escribe en **inglés**.
- Toda función, caso de uso o servicio público debe contar con TSDoc/JSDoc conciso indicando su propósito y contratos.
- Todo endpoint de API debe estar tipado y reflejado en la especificación OpenAPI.
- El catálogo maestro de las 138 páginas (`docs/page-catalog.md`) y la hoja de ruta (`docs/roadmap-sdd.md`) deben mantenerse sincronizados cuando se agreguen o reubiquen pantallas entre fases.

---

## 6. Reglas de Calidad

| Herramienta | Elección Estándar | Obligatorio |
|-------------|-------------------|-------------|
| Linter | ESLint (reglas estrictas TypeScript + fronteras de módulos) | ✅ Sí |
| Formatter | Prettier | ✅ Sí |
| Typecheck | `tsc --noEmit` (cero errores de tipos) | ✅ Sí |
| Tests Unitarios / Integración | Vitest | ✅ Sí |
| Tests E2E | Playwright (flujos críticos multi-tenant) | ✅ Sí (en flujos críticos) |
| CI/CD | GitHub Actions | ✅ Recomendado desde `001` |

- El linter y el chequeo de tipos **no deben reportar errores** antes de aprobar cualquier tarea.

---

## 7. Lo que está FUERA de alcance en Fase 1 (MVP Comercial)

> Estas capacidades forman parte de la visión de 138+ páginas, pero quedan **explícitamente excluidas de la Fase 1 (MVP)** para garantizar un lanzamiento comercial sólido (~52 pantallas operativas) y se reservan para Fases 2 y 3:

- **No es un Marketplace compartido:** No existe un catálogo público central donde se mezclen productos de distintos comercios (modelo descartado en favor de SaaS tipo Shopify con tiendas independientes).
- **Diferido a Fase 2 (Plataforma Profesional):**
  - Recuperación automatizada de carritos abandonados, campañas masivas y programas de puntos/fidelización.
  - Segmentación dinámica avanzada de clientes y moderación avanzada de reseñas con multimedia.
  - Dominios personalizados con aprovisionamiento SSL automatizado (en MVP cada tienda opera bajo subdominio `{tienda}.{dominio-saas}` y deja preparada la resolución de host).
  - Marketplace público de aplicaciones de terceros y webhooks configurables por autoservicio.
- **Diferido a Fase 3 (Competencia Internacional):**
  - Portal Mayorista B2B (cotizaciones, listas de precios mayoristas, órdenes con flujo de aprobación corporativa).
  - Punto de Venta físico (POS), arqueos de caja y gestión multisucursal presencial.
  - Logística multi-almacén e impresión directa de etiquetas con múltiples carriers.
  - Asistentes de Inteligencia Artificial generativa (descripciones, generación de imágenes, forecasting).
  - Sincronización nativa multicanal (Instagram/Facebook Shop, Google Shopping, Marketplaces externos) y Multi-storefront por comercio.

---

## 8. Historial de Cambios

| Fecha | Versión | Cambio | Autor |
|-------|---------|--------|-------|
| 2026-11-09 | 1.0.0 | Versión inicial de plantilla de la constitución | Tech Lead |
| 2026-12-06 | 1.1.0 | Definición de identidad SaaS tipo Shopify, enfoque LATAM + global, aislamiento multi-tenant, stack TypeScript/Next.js/PostgreSQL y alcance Fase 1–3 | Tech Lead + Orquestador SDD |
| 2026-12-11 | 1.2.0 | Regla de commits en español por cambio y principio innegociable 2.8: ORIGINALIDAD SIEMPRE (cero diseño IA y cero componentes genéricos) | Tech Lead (Saimon) |

---

> ⚠️ **IMPORTANTE:** Cualquier excepción a estas reglas debe ser documentada explícitamente en el `spec.md` correspondiente con la justificación técnica. El Tech Lead es el único que puede aprobar excepciones.
