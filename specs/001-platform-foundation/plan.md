# Plan Técnico: 001 — Fundación Multi-tenant y Arquitectura Base
> **Estado:** REVISIÓN (Pendiente aprobación del Tech Lead)
> **Versión:** 1.0.0 | **Fecha:** 2026-12-11
> **Spec de referencia:** [`specs/001-platform-foundation/spec.md`](spec.md)
> **Aprobado por:** —

---

## 1. Resumen de la Solución

La fundación de **OBSIDIAN Commerce** se implementa como un **Monolito Modular sobre Next.js (App Router) y TypeScript estricto**, manteniendo los cinco entornos del SaaS dentro de un único proceso desplegable pero con límites de dominio estrictos en `src/modules/` y utilidades puras sin dependencias de framework en `src/shared/`.

La persistencia se construye sobre **PostgreSQL 16 + Drizzle ORM** utilizando el driver ligero `postgres` (`postgres.js`) en ejecución real (`docker-compose.yml` en desarrollo local o cualquier URL PostgreSQL como Neon/Supabase en producción) y una factoría compatible con **`@electric-sql/pglite`** (PostgreSQL real compilado a WASM) para que toda la suite de tests de integración multi-tenant se ejecute en milisegundos en Vitest y CI sin requerir infraestructura externa encendida.

---

## 2. Arquitectura General

```text
                       [ Petición HTTP entrante (Host + Path) ]
                                          │
                                          ▼
                   ┌──────────────────────────────────────────────┐
                   │   Next.js Middleware + SurfaceClassifier     │
                   │  • www / raíz        → COMMERCIAL_SAAS       │
                   │  • /auth, /onboarding→ AUTH_ONBOARDING       │
                   │  • /stores/[slug]/*  → MERCHANT_ADMIN        │
                   │  • {slug}.root / /s/ → BUYER_STOREFRONT      │
                   │  • /admin/*          → PLATFORM_SUPERADMIN   │
                   └──────────────────────┬───────────────────────┘
                                          │
                                          ▼
                   ┌──────────────────────────────────────────────┐
                   │     TenantContext { storeId, storeSlug }     │
                   │  (Inmutable · Obligatorio en todo comercio)  │
                   └──────────────────────┬───────────────────────┘
                                          │
              ┌───────────────────────────┼───────────────────────────┐
              ▼                           ▼                           ▼
   [ src/modules/tenants ]    [ src/shared/domain/money ]  [ src/modules/platform-ops ]
    StoreService & SlugGuard   Money (ISO 4217 LATAM/USD)   AuditService (Sanitizado)
              │                                                       │
              └───────────────────────────┬───────────────────────────┘
                                          ▼
                   ┌──────────────────────────────────────────────┐
                   │    Drizzle ORM Repositories (store_id =)     │
                   └──────────────────────┬───────────────────────┘
                                          ▼
                   ┌──────────────────────────────────────────────┐
                   │   PostgreSQL 16 (Docker / Cloud / PGlite)    │
                   └──────────────────────────────────────────────┘
```

---

## 3. Decisiones Técnicas

| # | Decisión | Opción Elegida | Alternativas | Justificación |
|---|----------|----------------|--------------|---------------|
| 1 | Organización del código | Monolito Modular en Next.js (`src/modules/*` + `src/shared/*`) | Microservicios o Monorepo multi-app | Cumple Principio 2.1 (Simplicidad): un solo servidor maneja los 5 entornos mientras los dominios permanecen desacoplados |
| 2 | ORM y Migraciones | **Drizzle ORM** + `drizzle-kit` | Prisma, TypeORM | Cero binarios pesados en runtime, SQL 100% predecible, excelente rendimiento serverless/Node y tipado estricto |
| 3 | Motor PostgreSQL en Tests | `@electric-sql/pglite` compartido con el mismo `schema.ts` de Drizzle | Mocks falsos en memoria | Ejecuta SQL real de PostgreSQL (FKs, `UNIQUE`, `JSONB`, `TIMESTAMPTZ`) garantizando que los tests de aislamiento multi-tenant sean fidedignos |
| 4 | Validación de Entorno y Datos | `zod` | Validación manual | Falla temprano (*fail-fast*) al arranque con mensajes legibles y reutiliza esquemas entre backend y formularios |
| 5 | Representación Monetaria | Clase inmutable `Money` en enteros (`amountMinor`) + tabla `CURRENCY_CATALOG` | `number` decimal (`float`) | Elimina errores de redondeo IEEE-754 y soporta divisas sin centavos (`CLP`) junto a divisas de 2 decimales (`USD`, `MXN`, `COP`, `PEN`, `ARS`, `BRL`, `DOP`, `EUR`) |

---

## 4. Estructura de Módulos y Archivos a Crear

```text
Ecommerce/
├── docker-compose.yml                         # PostgreSQL 16 local listo con un comando
├── .env.example                               # Plantilla documentada de variables requeridas
├── drizzle.config.ts                          # Configuración de migraciones SQL versionadas
├── drizzle/                                   # Carpeta de migraciones SQL generadas
├── src/
│   ├── middleware.ts                          # Clasificación de los 5 entornos y subdominios
│   ├── shared/
│   │   ├── config/
│   │   │   └── env.ts                         # Validador fail-fast con Zod
│   │   ├── domain/
│   │   │   ├── errors.ts                      # DomainError, TenantIsolationError, CurrencyMismatchError...
│   │   │   ├── money.ts                       # Value Object Money + 9 divisas LATAM/Global
│   │   │   └── utc-date.ts                    # Helpers deterministas UTC ISO-8601
│   │   └── db/
│   │       ├── schema.ts                      # Esquema fundacional Drizzle (5 tablas raíz)
│   │       ├── client.ts                      # Conexión PostgreSQL + inyección PGlite en tests
│   │       └── seed-currencies.ts             # Seed idempotente de las 9 monedas aprobadas
│   └── modules/
│       ├── tenants/
│       │   ├── tenant-context.ts              # Guardas de TenantContext y slugs reservados
│       │   ├── surface-classifier.ts          # Resolución pura de Host + Path hacia los 5 entornos
│       │   └── store.repository.ts            # Acceso a tiendas y recursos acotados por store_id
│       └── platform-ops/
│           └── audit.service.ts               # Escritura inmutable y sanitizada en audit_logs
└── tests/
    ├── unit/
    │   ├── env-config.test.ts                 # Tests de configuración fail-fast
    │   ├── money.test.ts                      # Tests financieros multi-divisa LATAM/Global
    │   └── surface-classifier.test.ts         # Tests de resolución de subdominios y entornos
    └── integration/
        └── tenant-isolation-and-audit.test.ts # Tests SQL reales en PGlite: aislamiento A vs B y auditoría
```

---

## 5. Modelos de Datos Fundacionales (`src/shared/db/schema.ts`)

### 5.1 `currencies`
| Columna | Tipo SQL | Obligatorio | Descripción |
|---------|----------|-------------|-------------|
| `code` | `VARCHAR(3)` PK | ✅ | Código ISO 4217 (`USD`, `MXN`, `COP`, `PEN`, `CLP`, `ARS`, `BRL`, `DOP`, `EUR`) |
| `name` | `VARCHAR(64)` | ✅ | Nombre legible en español |
| `symbol` | `VARCHAR(8)` | ✅ | Símbolo de presentación (`$`, `S/`, `R$`, `RD$`, `€`) |
| `minor_units` | `SMALLINT` | ✅ | Cantidad de decimales (`0` para `CLP`, `2` para el resto inicial) |
| `is_active` | `BOOLEAN` | ✅ | Habilitada para nuevas tiendas |
| `created_at` | `TIMESTAMPTZ` | ✅ | Fecha UTC de creación |

### 5.2 `users`
| Columna | Tipo SQL | Obligatorio | Descripción |
|---------|----------|-------------|-------------|
| `id` | `UUID` PK | ✅ | Identificador único |
| `email` | `VARCHAR(255)` UNIQUE | ✅ | Correo normalizado en minúsculas |
| `password_hash` | `TEXT` | ✅ | Hash seguro de credencial |
| `full_name` | `VARCHAR(160)` | ✅ | Nombre completo |
| `platform_role` | `VARCHAR(32)` | ✅ | `'USER'` o `'PLATFORM_SUPERADMIN'` |
| `email_verified_at` | `TIMESTAMPTZ` | 🔲 | Marca UTC de verificación |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | ✅ | Trazabilidad UTC |

### 5.3 `stores` (Entidad Raíz de Tenant)
| Columna | Tipo SQL | Obligatorio | Descripción |
|---------|----------|-------------|-------------|
| `id` | `UUID` PK | ✅ | Identificador único del comercio (`store_id`) |
| `slug` | `VARCHAR(63)` UNIQUE | ✅ | Subdominio único validado (`{slug}.dominio`) |
| `name` | `VARCHAR(160)` | ✅ | Nombre comercial de la tienda |
| `status` | `VARCHAR(24)` | ✅ | `'DRAFT'`, `'ACTIVE'` o `'SUSPENDED'` |
| `country_code` | `VARCHAR(2)` | ✅ | País ISO 3166-1 alpha-2 (`MX`, `CO`, `PE`, `CL`, `AR`, `VE`, etc.) |
| `default_currency_code` | `VARCHAR(3)` FK | ✅ | Referencia a `currencies.code` |
| `timezone` | `VARCHAR(64)` | ✅ | Zona IANA (`America/Mexico_City`, `America/Bogota`, etc.) |
| `owner_user_id` | `UUID` FK | ✅ | Propietario creador (`users.id`) |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | ✅ | Trazabilidad UTC |

### 5.4 `store_memberships` (Aislamiento RBAC por Comercio)
| Columna | Tipo SQL | Obligatorio | Descripción |
|---------|----------|-------------|-------------|
| `id` | `UUID` PK | ✅ | Identificador único |
| `store_id` | `UUID` FK | ✅ | Tienda (`stores.id` `ON DELETE CASCADE`) |
| `user_id` | `UUID` FK | ✅ | Usuario (`users.id` `ON DELETE CASCADE`) |
| `role` | `VARCHAR(24)` | ✅ | `'OWNER'`, `'ADMIN'` o `'STAFF'` |
| `created_at` | `TIMESTAMPTZ` | ✅ | Restricción `UNIQUE (store_id, user_id)` |

### 5.5 `audit_logs`
| Columna | Tipo SQL | Obligatorio | Descripción |
|---------|----------|-------------|-------------|
| `id` | `UUID` PK | ✅ | Identificador único |
| `store_id` | `UUID` FK | 🔲 | Comercio afectado (nulo en eventos globales SaaS) |
| `actor_user_id` | `UUID` FK | 🔲 | Actor responsable |
| `action` | `VARCHAR(96)` | ✅ | Código de acción (`store.created`, `store.suspended`, etc.) |
| `entity_type` | `VARCHAR(64)` | ✅ | Tipo de recurso (`store`, `plan`, `membership`) |
| `entity_id` | `VARCHAR(128)` | ✅ | ID del recurso afectado |
| `metadata` | `JSONB` | ✅ | Contexto sanitizado sin secretos |
| `created_at` | `TIMESTAMPTZ` | ✅ | Marca temporal inmutable en UTC |

---

## 6. Contratos Internos Principales

1. **`Money.fromMinor(amountMinor: number, currency: CurrencyCode)` / `Money.fromMajor("129.99", "USD")`:**
   - Métodos puros: `add(other)`, `subtract(other)`, `multiply(factor)`, `allocateDiscountPercent(bpsOrPct)`, `calculateTax({ ratePercent, inclusive })`, `format(locale)`.
2. **`createTenantContext({ storeId, storeSlug, status })`:**
   - Lanza `TenantIsolationError` si falta `storeId` y `StoreUnavailableError` si `status === "SUSPENDED"` en acceso de storefront.
3. **`classifyRequestSurface({ host, pathname, rootDomain })`:**
   - Devuelve `{ surface: "COMMERCIAL_SAAS" | "AUTH_ONBOARDING" | "MERCHANT_ADMIN" | "BUYER_STOREFRONT" | "PLATFORM_SUPERADMIN", storeSlug?: string }` sin acoplarse a objetos internos de Next, facilitando 100% de cobertura unitaria.
4. **`AuditService.record(entry)`:**
   - Filtra recursivamente claves sensibles (`password`, `secret`, `token`, `apiKey`, `authorization`, `cookie`) antes de insertar en `audit_logs`.

---

## 7. Estrategia de Testing

| Nivel | Cobertura | Herramienta |
|-------|-----------|-------------|
| Unitario | `env.ts`, `money.ts` (9 monedas, bordes y redondeo), `utc-date.ts`, validación de slugs y `surface-classifier.ts` | Vitest |
| Integración SQL Real | Creación de 2 comercios (`Tienda A` y `Tienda B`), membresías, pruebas negativas de lectura/mutación cruzada y sanitización de `audit_logs` | Vitest + Drizzle + `@electric-sql/pglite` |

---

## 8. Dependencias Externas Nuevas (100% Gratuitas Open Source)

| Paquete | Licencia | Propósito |
|---------|----------|-----------|
| `zod` | MIT | Validación tipada de variables `.env` y entradas de dominio |
| `drizzle-orm` | Apache 2.0 | ORM SQL ligero y tipado estricto para PostgreSQL |
| `postgres` | Unlicense / MIT | Driver TCP rápido para PostgreSQL 16 (Docker y Cloud) |
| `drizzle-kit` *(dev)* | MIT | Generación y ejecución de migraciones SQL versionadas |
| `@electric-sql/pglite` *(dev)* | Apache 2.0 | Motor PostgreSQL 16 embebido para tests de integración SQL reales sin fricción |
