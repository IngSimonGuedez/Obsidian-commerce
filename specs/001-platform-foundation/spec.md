# Especificación: 001 — Fundación Multi-tenant y Arquitectura Base
> **Estado:** BORRADOR
> **Versión:** 1.0.0 | **Fecha:** 2026-12-06
> **Aprobado por:** — | **Spec Agent sesión:** Pendiente de refinamiento

---

## 1. Contexto y Motivación

Antes de construir cualquiera de las pantallas de los cuatro entornos del Ecommerce SaaS, la plataforma requiere unos cimientos técnicos verificables que garanticen **aislamiento multi-tenant absoluto**, resolución de tiendas por subdominio/host, control de acceso base por entorno, manejo exacto de dinero/monedas ISO 4217 y fechas en UTC, además del pipeline de calidad (linter, typecheck y tests automatizados).

---

## 2. Objetivos

- [ ] Establecer la estructura base del proyecto TypeScript + Next.js + PostgreSQL conforme a `docs/constitution.md`.
- [ ] Garantizar por diseño el aislamiento de datos por `store_id` (`TenantContext`) impidiendo lecturas o escrituras cruzadas entre comercios.
- [ ] Definir el enrutamiento diferenciado de hosts para los entornos: Sitio Comercial, Panel del Comerciante, Storefront por subdominio (`{slug}.{dominio}`) y Superadministrador.
- [ ] Proveer primitivos transversales reutilizables: `Money` (sin `float`), `UTCDateTime`, `AuditLogger` y manejo tipado de errores de dominio.

---

## 3. Fuera de Alcance

- Interfaces gráficas finales de páginas comerciales, catálogo, checkout o paneles (cubiertas en `002` a `009`).
- Aprovisionamiento automático de certificados SSL para dominios personalizados (diferido a `012`).
- Matriz granular personalizada de roles de equipo (diferida a `013`; aquí solo se sientan los roles base de sistema).

---

## 4. Actores

| Actor | Descripción | Permisos Base |
|-------|-------------|---------------|
| Visitante Público | Navega sitio comercial o storefront de una tienda | Lectura pública acotada al host actual |
| Propietario de Tienda (`StoreOwner`) | Dueño de uno o más comercios creados | Acceso completo únicamente sobre sus `store_id` asignados |
| Comprador (`StoreCustomer`) | Cliente final de una tienda específica | Alcance exclusivo sobre su cuenta y carrito en ese `store_id` |
| Superadministrador (`PlatformAdmin`) | Operador global dueño del SaaS | Gobierno global con registro obligatorio en `audit_logs` |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Resolución de contexto de tienda por host o ruta
> **Cuando** ingresa una petición HTTP a un subdominio de tienda (`{storeSlug}.plataforma.com`) o a una ruta del panel (`/stores/{storeSlug}/*`), **el sistema debe** resolver el comercio activo e inyectar un `TenantContext` inmutable en toda la ejecución.

**Criterios de aceptación:**
- [ ] Si el `storeSlug` corresponde a una tienda activa, el `store_id` queda disponible para la capa de aplicación.
- [ ] Si el `storeSlug` no existe o la tienda está suspendida, el sistema responde con estado controlado (`404` o pantalla de tienda no disponible) sin filtrar datos internos.

### RF-02: Aislamiento estricto de consultas por comercio
> **El sistema debe** exigir un `store_id` explícito en toda operación de lectura, creación, actualización o borrado sobre entidades pertenecientes al dominio de un comercio.

**Criterios de aceptación:**
- [ ] Los tests automatizados comprueban que un repositorio contextualizado en `Tienda A` jamás devuelve ni modifica registros de `Tienda B`.

### RF-03: Manejo exacto de valores monetarios y monedas LATAM/Global
> **El sistema debe** representar y operar importes monetarios mediante enteros en unidad mínima (o precisión decimal exacta) asociados a un código ISO 4217 válido (ej. `USD`, `MXN`, `COP`, `PEN`, `CLP`, `ARS`, `BRL`), respetando la cantidad de decimales propia de cada divisa.

**Criterios de aceptación:**
- [ ] Operaciones de suma, porcentaje de descuento e impuesto no producen errores de coma flotante (`0.1 + 0.2`).
- [ ] Monedas sin decimales habituales (ej. `CLP`) y con 2 decimales (`USD`, `MXN`) se formatean correctamente.

### RF-04: Trazabilidad de eventos críticos (`audit_logs`)
> **Cuando** ocurre una acción administrativa sensible (creación/suspensión de tienda, cambio de plan, acción de superadministrador), **el sistema debe** registrar un evento inmutable con actor, fecha UTC, entidad afectada y metadatos sin secretos.

**Criterios de aceptación:**
- [ ] El registro persiste en PostgreSQL con marca temporal `TIMESTAMPTZ` en UTC.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Tipado estricto | `tsc --noEmit` con `strict: true` y `0` errores |
| RNF-02 | Cobertura de núcleo | Coverage ≥ 90% en utilidades `Money`, resolución de `TenantContext` y guardas de aislamiento |
| RNF-03 | Rendimiento de resolución | Resolución de tienda activa en < 30ms usando índice único por `slug` |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Subdominio reservado (`www`, `app`, `admin`, `api`, `mail`) usado como slug de tienda | Rechazado por validador de slugs reservados |
| CB-02 | Operación monetaria intentando sumar dos monedas distintas (`USD` + `MXN`) | Lanza `CurrencyMismatchError` tipado |
| CB-03 | Falta variable de entorno crítica al iniciar la aplicación | Falla en arranque (*fail-fast*) con mensaje descriptivo de configuración |

---

## 8. Dependencias con otras Features

- **Depende de:** Ninguna (es la épica raíz `001` de todo el proyecto).
- **Es prerrequisito de:** Todas las épicas posteriores (`002` a `018`).

---

## 9. Preguntas Abiertas (Para sesión con Spec Agent)

- [ ] ¿Se utilizará arquitectura **Monorepo (`pnpm workspaces` + Turborepo)** separando `apps/` y `packages/`, o una **única aplicación modular Next.js** con grupos de rutas y `modules/` internos para maximizar simplicidad en el MVP?
- [ ] ¿Cuál será el ORM definitivo entre **Prisma** y **Drizzle ORM**?
- [ ] ¿Cuáles serán las monedas habilitadas en el *seed* inicial para el lanzamiento en Latinoamérica?
