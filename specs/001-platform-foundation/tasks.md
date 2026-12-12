# Tareas: 001 — Fundación Multi-tenant y Arquitectura Base
> **Plan de referencia:** [`specs/001-platform-foundation/plan.md`](plan.md)
> **Inicio:** 2026-12-11 | **Estado:** COMPLETADO Y AUDITADO (7/7)

---

## Progreso General

```text
Total:       7 tareas
Completadas: 7
En curso:    0
Pendientes:  0
```

---

## Bloque 1: Infraestructura PostgreSQL, Dependencias y Configuración Segura

- [x] **T-01** — Configurar PostgreSQL 16 local (`docker-compose.yml`), `.env.example`, dependencias Drizzle/Zod/PGlite y validador *fail-fast* de entorno
  - **Archivos creados:** `docker-compose.yml`, `.env.example`, `drizzle.config.ts`, `src/shared/config/env.ts`, `tests/unit/env-config.test.ts`

---

## Bloque 2: Primitivos de Dominio (`Errors`, `UTC`, `Money` LATAM/Global)

- [x] **T-02** — Implementar errores tipados de dominio, utilidades `UTC` y clase inmutable `Money` con catálogo de las 9 divisas aprobadas (`USD`, `MXN`, `COP`, `PEN`, `CLP`, `ARS`, `BRL`, `DOP`, `EUR`)
  - **Archivos creados:** `src/shared/domain/errors.ts`, `src/shared/domain/utc-date.ts`, `src/shared/domain/money.ts`, `tests/unit/money.test.ts`

---

## Bloque 3: Esquema Relacional Drizzle y Seed de Monedas

- [x] **T-03** — Definir esquema fundacional PostgreSQL (`currencies`, `users`, `stores`, `store_memberships`, `audit_logs`), cliente Drizzle dual (`postgres` / `PGlite`), migración SQL inicial y *seed* idempotente de las 9 monedas
  - **Archivos creados:** `src/shared/db/schema.ts`, `src/shared/db/client.ts`, `src/shared/db/seed-currencies.ts`, `drizzle/0000_foundational_multitenant.sql`

---

## Bloque 4: Aislamiento Multi-tenant Estricto y Repositorio de Comercios

- [x] **T-04** — Implementar `TenantContext`, validador de `storeSlug` con lista de subdominios reservados y `StoreRepository` con aislamiento obligatorio por `store_id`
  - **Archivos creados:** `src/modules/tenants/tenant-context.ts`, `src/modules/tenants/store.repository.ts`, `tests/integration/tenant-isolation-and-audit.test.ts`

---

## Bloque 5: Trazabilidad Inmutable (`AuditService`)

- [x] **T-05** — Implementar `AuditService` con sanitización recursiva de secretos en `metadata` y persistencia UTC en `audit_logs`
  - **Archivos creados:** `src/modules/platform-ops/audit.service.ts`

---

## Bloque 6: Clasificador de los 5 Entornos y Middleware de Next.js

- [x] **T-06** — Construir `SurfaceClassifier` y `src/middleware.ts` para resolver los 5 entornos por `Host` y ruta (incluyendo subdominios `{tienda}.localhost:3000` y ruta espejo `/s/{tienda}`)
  - **Archivos creados:** `src/modules/tenants/surface-classifier.ts`, `src/middleware.ts`, `tests/unit/surface-classifier.test.ts`

---

## Bloque 7: Auditoría Integral y Cierre de Épica 001

- [x] **T-07** — Ejecutar verificación completa (`tsc --noEmit` con `0` errores y `24/24` tests pasando en Vitest unitario + PostgreSQL `PGlite`) y cerrar `001-platform-foundation`
