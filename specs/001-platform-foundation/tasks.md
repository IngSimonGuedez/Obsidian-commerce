# Tareas: 001 — Fundación Multi-tenant y Arquitectura Base
> **Plan de referencia:** [`specs/001-platform-foundation/plan.md`](plan.md)
> **Inicio:** 2026-12-11 | **Estado:** EN REVISIÓN DEL TECH LEAD

---

## Progreso General

```text
Total:       7 tareas
Completadas: 0
En curso:    0
Pendientes:  7
```

---

## Bloque 1: Infraestructura PostgreSQL, Dependencias y Configuración Segura

- [ ] **T-01** — Configurar PostgreSQL 16 local (`docker-compose.yml`), `.env.example`, dependencias Drizzle/Zod/PGlite y validador *fail-fast* de entorno
  - **Archivos a crear:** `docker-compose.yml`, `.env.example`, `drizzle.config.ts`, `src/shared/config/env.ts`, `tests/unit/env-config.test.ts`
  - **Archivos a modificar:** `package.json` (scripts `db:generate`, `db:migrate`, `db:up` y dependencias)
  - **Tests requeridos:** Sí — validación exitosa de entorno completo y fallo descriptivo ante variables faltantes o inválidas
  - **Dependencias:** Ninguna
  - **Criterio de completitud:** `EnvConfig` validado con Vitest y configuración Docker/Drizzle lista.

---

## Bloque 2: Primitivos de Dominio (`Errors`, `UTC`, `Money` LATAM/Global)

- [ ] **T-02** — Implementar errores tipados de dominio, utilidades `UTC` y clase inmutable `Money` con catálogo de las 9 divisas aprobadas (`USD`, `MXN`, `COP`, `PEN`, `CLP`, `ARS`, `BRL`, `DOP`, `EUR`)
  - **Archivos a crear:** `src/shared/domain/errors.ts`, `src/shared/domain/utc-date.ts`, `src/shared/domain/money.ts`, `tests/unit/money.test.ts`
  - **Tests requeridos:** Sí — sumas/restas sin error `0.1 + 0.2`, `CLP` sin decimales vs `USD`/`COP`/`MXN` con 2 decimales, descuentos, impuestos incluidos/excluidos y `CurrencyMismatchError`
  - **Dependencias:** T-01
  - **Criterio de completitud:** ≥ 95% coverage en `money.ts` y `0` uso de `float` impreciso.

---

## Bloque 3: Esquema Relacional Drizzle y Seed de Monedas

- [ ] **T-03** — Definir esquema fundacional PostgreSQL (`currencies`, `users`, `stores`, `store_memberships`, `audit_logs`), cliente Drizzle dual (`postgres` / `PGlite`), migración SQL inicial y *seed* idempotente de las 9 monedas
  - **Archivos a crear:** `src/shared/db/schema.ts`, `src/shared/db/client.ts`, `src/shared/db/seed-currencies.ts`, `drizzle/0000_*.sql`
  - **Tests requeridos:** Sí — ejecución limpia de migración y *seed* idempotente sobre PostgreSQL real (`PGlite`) verificando las 9 divisas
  - **Dependencias:** T-01, T-02
  - **Criterio de completitud:** Migraciones SQL generadas por `drizzle-kit` y *seed* probado dos veces seguidas sin duplicados.

---

## Bloque 4: Aislamiento Multi-tenant Estricto y Repositorio de Comercios

- [ ] **T-04** — Implementar `TenantContext`, validador de `storeSlug` con lista de subdominios reservados y `StoreRepository` con aislamiento obligatorio por `store_id`
  - **Archivos a crear:** `src/modules/tenants/tenant-context.ts`, `src/modules/tenants/store.repository.ts`, `tests/integration/tenant-isolation-and-audit.test.ts`
  - **Tests requeridos:** Sí — bloqueo de slugs reservados (`admin`, `api`, `www`, `app`), creación de `Tienda A` y `Tienda B`, y prueba negativa demostrando que el contexto de `Tienda A` jamás lee ni modifica membresías/datos de `Tienda B`
  - **Dependencias:** T-03
  - **Criterio de completitud:** Tests SQL reales de aislamiento cruzado pasando al 100%.

---

## Bloque 5: Trazabilidad Inmutable (`AuditService`)

- [ ] **T-05** — Implementar `AuditService` con sanitización recursiva de secretos en `metadata` y persistencia UTC en `audit_logs`
  - **Archivos a crear:** `src/modules/platform-ops/audit.service.ts`
  - **Archivos a modificar:** `tests/integration/tenant-isolation-and-audit.test.ts`
  - **Tests requeridos:** Sí — persistencia de evento de tienda y evento global de superadmin, comprobando que campos como `password` o `token` son redactados automáticamente antes de guardarse
  - **Dependencias:** T-03, T-04
  - **Criterio de completitud:** Bitácora verificada en BD con `TIMESTAMPTZ` UTC y `0` filtración de secretos.

---

## Bloque 6: Clasificador de los 5 Entornos y Middleware de Next.js

- [ ] **T-06** — Construir `SurfaceClassifier` y `src/middleware.ts` para resolver los 5 entornos por `Host` y ruta (incluyendo subdominios `{tienda}.localhost:3000` y ruta espejo `/s/{tienda}`)
  - **Archivos a crear:** `src/modules/tenants/surface-classifier.ts`, `src/middleware.ts`, `tests/unit/surface-classifier.test.ts`
  - **Tests requeridos:** Sí — resolución exacta de `COMMERCIAL_SAAS`, `AUTH_ONBOARDING`, `MERCHANT_ADMIN`, `BUYER_STOREFRONT` (subdominio y `/s/{slug}`), `PLATFORM_SUPERADMIN` y rechazo de subdominios reservados
  - **Dependencias:** T-04
  - **Criterio de completitud:** Middleware tipado sin romper las rutas actuales `/` y `/design-system`, con 100% de casos de host probados.

---

## Bloque 7: Auditoría Integral y Cierre de Épica 001

- [ ] **T-07** — Ejecutar verificación completa (`tsc --noEmit`, suite completa Vitest unitaria + integración, validación del servidor Next.js) y cerrar `001-platform-foundation`
  - **Archivos a modificar:** `specs/001-platform-foundation/tasks.md`, `specs/README.md`
  - **Tests requeridos:** Suite completa en verde (`0` fallos) y `0` errores TypeScript
  - **Dependencias:** T-01 → T-06 completas

---

## Notas de Implementación para el Coder Agent

1. **Commits por tarea:** Al terminar y validar cada tarea (`T-01`, `T-02`...), subir un commit individual en **español** con redacción técnica natural de ingeniero en sistemas.
2. **Idioma:** Todo el código fuente (clases, funciones, columnas TS, tests) va en **inglés**; documentación `.md` y mensajes de error orientados al usuario final en **español**.
3. **Prohibido `any` y `float` monetario:** `Money` solo acepta enteros seguros en `fromMinor` o cadenas decimales validadas en `fromMajor`.
