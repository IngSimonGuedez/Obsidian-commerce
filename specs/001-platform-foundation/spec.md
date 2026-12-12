# Especificación: 001 — Fundación Multi-tenant y Arquitectura Base
> **Estado:** APROBADO
> **Versión:** 1.1.0 | **Fecha:** 2026-12-11
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** 2026-12-11

---

## 1. Contexto y Motivación

Antes de implementar los flujos transaccionales de los cinco entornos del Ecommerce SaaS, la plataforma requiere cimientos técnicos verificables que garanticen **aislamiento multi-tenant absoluto por comercio (`store_id`)**, resolución determinista de tiendas por subdominio y ruta, separación de entornos sobre un **Monolito Modular en Next.js App Router**, persistencia relacional con **PostgreSQL + Drizzle ORM**, manejo exacto de dinero/monedas ISO 4217 sin `float`, fechas en `UTC` y trazabilidad en `audit_logs`.

---

## 2. Decisiones Cerradas por el Tech Lead

1. **Arquitectura del repositorio:** **Monolito Modular unificado sobre Next.js (App Router)**, separando los 5 entornos mediante *Route Groups* y middleware de host/ruta (`(marketing)`, `(auth)`, `(merchant)`, `(storefront)`, `(superadmin)`), con lógica de negocio desacoplada en `src/modules/*` y primitivos puros en `src/shared/*`.
2. **ORM y Base de Datos:** **Drizzle ORM + PostgreSQL 16** (`docker-compose.yml` para desarrollo local en Docker —detectado en el equipo— y 100% compatible por `DATABASE_URL` con Neon/Supabase en nube, más soporte de PostgreSQL real embebido `PGlite` para que los tests de integración corran en CI sin dependencias manuales).
3. **Monedas iniciales del *seed* LATAM + Global (ISO 4217):** `USD`, `MXN`, `COP`, `PEN`, `CLP`, `ARS`, `BRL`, `DOP` y `EUR`, cada una con su precisión decimal exacta (`minorUnits`: ej. `0` para `CLP`, `2` para `USD`/`MXN`/`COP`/`PEN`/`ARS`/`BRL`/`DOP`/`EUR`).

---

## 3. Objetivos

- [ ] Establecer la estructura modular en `src/modules/` y `src/shared/` conforme a `docs/constitution.md`, con validación estricta de variables de entorno al arranque (`Zod`).
- [ ] Definir y migrar el esquema fundacional en PostgreSQL con Drizzle ORM (`currencies`, `users`, `stores`, `store_memberships`, `audit_logs`).
- [ ] Garantizar por diseño el aislamiento de datos por `store_id` (`TenantContext` + repositorios acotados por comercio) impidiendo lecturas o escrituras cruzadas entre tiendas.
- [ ] Implementar el clasificador y middleware de entornos y hosts (`Sitio Comercial`, `Auth/Onboarding`, `Panel Comerciante`, `Storefront por subdominio {slug}.*` y `Superadmin`), bloqueando slugs reservados.
- [ ] Proveer primitivos transversales probados al ≥ 90%: `Money` (aritmética entera exacta sin `float`), `UTCDateTime`, errores tipados de dominio y `AuditService`.

---

## 4. Fuera de Alcance

- Interfaces completas de páginas comerciales, autenticación con UI final, catálogo, checkout o paneles operativos (cubiertas en las épicas `002` a `009`).
- Certificados SSL automatizados para dominios propios externos (diferido a `012`).
- Permisos granulares personalizados por módulo para empleados (diferido a `013`; aquí se establecen los roles base de membresía `OWNER`, `ADMIN`, `STAFF` y rol global `PLATFORM_SUPERADMIN`).

---

## 5. Actores

| Actor | Descripción | Permisos Base |
|-------|-------------|---------------|
| Visitante Público | Navega sitio comercial o storefront de una tienda | Lectura pública acotada al entorno/host actual |
| Propietario / Miembro (`StoreOwner` / `StoreStaff`) | Titular o colaborador de uno o más comercios | Acceso exclusivo sobre los `store_id` donde posee membresía activa |
| Comprador (`StoreCustomer`) | Cliente final de una tienda específica | Alcance exclusivo sobre su sesión, cuenta y carrito en ese `store_id` |
| Superadministrador (`PlatformSuperadmin`) | Operador global dueño del SaaS | Gobierno global con registro obligatorio en `audit_logs` |

---

## 6. Requisitos Funcionales (Notación EARS)

### RF-01: Validación *fail-fast* de configuración de entorno
> **Cuando** el sistema inicia o carga la configuración del servidor, **el sistema debe** validar las variables requeridas (`DATABASE_URL`, `NEXT_PUBLIC_ROOT_DOMAIN`, `NODE_ENV`, `APP_SECRET`) mediante un esquema tipado y abortar con error descriptivo si falta o es inválido algún valor crítico.

**Criterios de aceptación:**
- [ ] Si `DATABASE_URL` o `APP_SECRET` están ausentes o mal formados, el validador lanza `EnvConfigError` detallando exactamente las claves afectadas sin exponer secretos en logs.

### RF-02: Clasificación de entorno y resolución de tienda (`TenantResolver`)
> **Cuando** ingresa una petición HTTP al servidor, **el sistema debe** clasificar el entorno destino a partir del `Host` y `pathname` (Sitio Comercial, Auth/Onboarding, Panel del Comerciante `/stores/{storeSlug}/*`, Storefront `{storeSlug}.{rootDomain}` o Superadmin `/admin/*`) e inyectar un `TenantContext` inmutable cuando aplique a una tienda.

**Criterios de aceptación:**
- [ ] En desarrollo local soporta tanto `{storeSlug}.localhost:3000` como ruta de respaldo `/s/{storeSlug}` para previsualizar cualquier tienda sin editar archivos `hosts` del sistema operativo.
- [ ] Si el `storeSlug` pertenece a la lista reservada (`www`, `app`, `admin`, `api`, `auth`, `mail`, `static`, `cdn`, `billing`, `support`), nunca se resuelve ni se permite registrar como comercio.
- [ ] Si una tienda está en estado `SUSPENDED` o no existe, el sistema bloquea el acceso público devolviendo estado controlado (`404` / `STORE_UNAVAILABLE`).

### RF-03: Aislamiento estricto multi-tenant en acceso a datos
> **El sistema debe** exigir un `storeId` explícito y no vacío en toda operación de lectura, creación, actualización o borrado sobre repositorios de dominio de comercio, impidiendo consultas globales accidentales desde el contexto de un comerciante o comprador.

**Criterios de aceptación:**
- [ ] Las pruebas de integración sobre PostgreSQL verifican que consultar o actualizar recursos desde el contexto de `Tienda A` jamás retorna ni altera registros pertenecientes a `Tienda B`.
- [ ] Intentar construir un `TenantContext` con `storeId` vacío lanza `TenantIsolationError`.

### RF-04: Aritmética monetaria exacta y formateo multi-divisa (`Money`)
> **El sistema debe** representar y calcular importes monetarios como enteros seguros en la unidad mínima (`amountMinor`) vinculados a una de las monedas ISO 4217 soportadas (`USD`, `MXN`, `COP`, `PEN`, `CLP`, `ARS`, `BRL`, `DOP`, `EUR`), respetando los decimales propios de cada moneda.

**Criterios de aceptación:**
- [ ] Sumas, restas, multiplicaciones por cantidad, descuentos porcentuales y cálculo de impuestos (incluidos o excluidos) operan sin errores de coma flotante (`0.1 + 0.2`).
- [ ] `CLP` opera con `0` decimales (`minorUnits = 0`) mientras que `USD`, `MXN`, `COP`, `PEN`, `ARS`, `BRL`, `DOP` y `EUR` operan con `2` decimales (`minorUnits = 2`).

### RF-05: Registro inmutable de auditoría (`AuditService`)
> **Cuando** se ejecuta una acción crítica de plataforma o comercio (alta de tienda, cambio de estado `ACTIVE`/`SUSPENDED`, modificación de membresía o acción de superadministrador), **el sistema debe** persistir un registro en `audit_logs` con `actorUserId`, `storeId` (si aplica), `action`, `entityType`, `entityId`, `metadata` sanitizada y `createdAt` en UTC (`TIMESTAMPTZ`).

**Criterios de aceptación:**
- [ ] El servicio elimina automáticamente claves sensibles (`password`, `token`, `secret`, `authorization`) si llegan accidentalmente dentro de `metadata`.

---

## 7. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Tipado estricto | `tsc --noEmit` con `strict: true` y `0` errores |
| RNF-02 | Cobertura de núcleo | Coverage ≥ 90% en `Money`, `TenantResolver`, guardas multi-tenant, `EnvConfig` y `AuditService` |
| RNF-03 | Base de datos reproducible | Migraciones SQL versionadas con Drizzle Kit + `docker-compose.yml` para PostgreSQL 16 local |

---

## 8. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Registro de tienda con slug reservado (`admin`, `api`, `www`, `app`) o caracteres inválidos | Rechazado con `ReservedStoreSlugError` / `InvalidStoreSlugError` |
| CB-02 | Operación aritmética entre dos divisas distintas (`USD` + `COP`) | Lanza `CurrencyMismatchError` sin ejecutar cálculo erróneo |
| CB-03 | Arranque sin variables de entorno requeridas | Falla inmediatamente con detalle de variables faltantes |
| CB-04 | Intento de consultar datos de comercio pasando el `id` de un recurso que existe en otra tienda | Retorna `null` / `NotFound` sin revelar que el `id` existe en otro tenant |

---

## 9. Dependencias con otras Features

- **Coordina con:** `000-universal-design-system` (comparten la aplicación Next.js base).
- **Es prerrequisito directo de:** `002` a `009` (toda la Fase 1 MVP).

---

## 10. Preguntas Abiertas (Resueltas)

- [x] **Arquitectura del repositorio:** Monolito Modular unificado en Next.js App Router (`src/modules/*` + `src/shared/*`).
- [x] **ORM definitivo:** Drizzle ORM sobre PostgreSQL 16 (`docker-compose.yml` local + compatible con URLs cloud + `PGlite` en tests de integración).
- [x] **Monedas iniciales del *seed*:** `USD`, `MXN`, `COP`, `PEN`, `CLP`, `ARS`, `BRL`, `DOP` y `EUR`.
