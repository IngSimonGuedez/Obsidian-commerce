# Ecommerce SaaS Multi-tenant Platform

> Plataforma **Ecommerce SaaS comercializable tipo Shopify**, diseñada para que cualquier persona o empresa cree, configure, opere y escale su propia tienda online independiente con suscripción mensual o anual. Enfocada inicialmente en **Latinoamérica** y construida desde los cimientos para **escalar internacionalmente** bajo metodología **Spec-Driven Development (SDD)**.

---

## 1. Arquitectura de Entornos del Producto

El sistema conecta **5 experiencias con responsabilidades y permisos estrictamente separados** (138 páginas funcionales core + suites avanzadas internacionales):

1. **Sitio Público Comercial SaaS** (`17 págs.`) — Landing, beneficios, precios mensuales/anuales, comparativa, FAQ, contacto y marco legal.
2. **Autenticación, Acceso y Onboarding** (`10 págs.`) — Ciclo completo de identidad, selector multi-tienda y wizard guiado de creación de tienda.
3. **Panel del Propietario de la Tienda** (`66 págs.` agrupadas en `10 secciones`) — Dashboard KPI, catálogo, inventario, pedidos, clientes, marketing, editor de tienda, SEO, integraciones, ajustes y suscripción.
4. **Tienda Pública del Comprador / Storefront** (`22 págs.`) — Escaparate independiente por comercio (`{tienda}.dominio.com`) renderizado mediante plantillas dinámicas, carrito, checkout y seguimiento.
5. **Panel de Superadministrador SaaS** (`23 págs.`) — Centro de control global del dueño del SaaS: métricas MRR/GMV, comercios, suscripciones, planes, facturación, soporte y auditoría.

---

## 2. Estructura del Proyecto (SDD)

```text
Ecommerce/
├── AGENTS.md                                      # Instrucciones maestras de orquestación SDD
├── CLAUDE.md                                      # Puntero directo a @AGENTS.md
├── README.md                                      # Visión general y guía rápida del repositorio
│
├── .agents/                                       # Directivas operativas por rol de agente
│   ├── 01-spec-agent.md                           # Agente de especificación funcional (EARS)
│   ├── 02-architect-agent.md                      # Agente de arquitectura y desglose técnico
│   ├── 03-coder-agent.md                          # Agente de implementación atómica + TDD
│   └── 04-reviewer-agent.md                       # Agente auditor de calidad, seguridad y constitución
│
├── docs/                                          # Gobierno y documentación maestra del producto
│   ├── constitution.md                            # Ley absoluta del proyecto (principios y stack)
│   ├── architecture-overview.md                   # Diseño de entornos, multi-tenancy y menú de 10 bloques
│   ├── page-catalog.md                            # Catálogo indexado de las 138 páginas funcionales
│   └── roadmap-sdd.md                             # Hoja de ruta en 3 fases y 18 épicas SDD
│
├── specs/                                         # Épicas SDD (Fase 1 MVP Comercial activa: 001 a 009)
│   ├── README.md                                  # Tablero de estado de todas las épicas
│   ├── 001-platform-foundation/                   # Cimientos multi-tenant, PostgreSQL, RBAC y Money/UTC
│   ├── 002-commercial-website/                    # Sitio público comercial del SaaS y páginas legales
│   ├── 003-auth-and-onboarding/                   # Autenticación completa y wizard de creación de tienda
│   ├── 004-merchant-core-and-settings/            # Shell del comerciante, Dashboard, ajustes y soporte
│   ├── 005-catalog-and-inventory/                 # Productos físicos/digitales, variantes e inventario
│   ├── 006-storefront-and-theme-editor/           # Storefront por plantillas, editor básico y SEO
│   ├── 007-checkout-orders-and-customers/         # Carrito, checkout, pagos LATAM/global, pedidos y clientes
│   ├── 008-saas-subscriptions-and-billing/        # Planes Free/Starter/Pro/Enterprise y cobro recurrente
│   └── 009-superadmin-control-center/             # Panel de gobierno global del propietario del SaaS
│
└── src/                                           # Código fuente (se poblará únicamente con tareas aprobadas)
```

---

## 3. Stack Tecnológico Constitucional

| Categoría | Definición Aprobada |
|-----------|---------------------|
| **Lenguaje** | TypeScript (`strict: true`) |
| **Frontend / SSR / Storefront** | Next.js (App Router) — SSR/ISR para SEO público + paneles protegidos |
| **Backend y Dominio** | Arquitectura Modular (Clean/Hexagonal por dominios de negocio) |
| **Base de Datos** | PostgreSQL (transacciones ACID, JSONB y aislamiento estricto por `store_id`) |
| **ORM** | Prisma o Drizzle ORM *(a cerrar en `specs/001-platform-foundation/plan.md`)* |
| **Calidad y Testing** | ESLint + Prettier + Vitest (≥ 80% coverage) + Playwright (E2E) |

---

## 4. Cómo Iniciar el Desarrollo (Flujo SDD)

Ningún agente escribe código en `src/` sin pasar por el ciclo de aprobación por épica:

1. **Refinar y aprobar la Épica `001`:**
   > *"Actúa como Spec Agent para revisar y cerrar las preguntas abiertas de `specs/001-platform-foundation/spec.md`"*
2. **Generar Plan Técnico y Tareas Atómicas:**
   > *"Actúa como Architect Agent para `specs/001-platform-foundation`"*
3. **Implementar tarea por tarea con tests:**
   > *"Actúa como Coder Agent e implementa la tarea `T-01` de `specs/001-platform-foundation/tasks.md`"*
4. **Auditar y cerrar tarea:**
   > *"Actúa como Reviewer Agent para auditar `T-01` de `specs/001-platform-foundation/tasks.md`"*

---

*Tech Lead: Saimon | Metodología SDD 2026*
