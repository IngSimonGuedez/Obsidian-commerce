# Especificación: 009 — Panel de Superadministrador SaaS (Gobierno Global)
> **Estado:** APROBADO
> **Versión:** 1.1.0 | **Fecha:** 2026-12-14
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** Cierre integral de Fase 1 MVP

---

## 1. Contexto y Motivación

Es el centro de gobierno exclusivo del propietario y operadores autorizados de **OBSIDIAN Commerce** (`PLATFORM_SUPERADMIN`). Permite supervisar la salud financiera y operativa de toda la plataforma SaaS (MRR, ARR, comercios activos/suspendidos, altas de usuarios, suscripciones en USD, catálogo maestro de planes, facturación consolidada, bandeja centralizada de soporte y parámetros globales) con trazabilidad total en `audit_logs` y sin invadir sesiones privadas de tiendas individuales.

**Páginas del Catálogo Maestro cubiertas en MVP (9 de 23):**
- `#116` Dashboard global (`/admin/dashboard`)
- `#117` Usuarios registrados (`/admin/users`)
- `#118` Comercios / tiendas (`/admin/stores`)
- `#119` Detalle de tienda (`/admin/stores/[storeId]`)
- `#120` Suscripciones (`/admin/subscriptions`)
- `#121` Planes comerciales (`/admin/plans`)
- `#122` Facturación global (`/admin/billing`)
- `#130` Tickets de soporte (`/admin/support`)
- `#133` Configuración global (`/admin/settings`)

---

## 2. Objetivos

- [x] Visualizar métricas financieras y operativas del SaaS en `#116`: MRR, ARR, tiendas activas/borrador/suspendidas, distribución por plan comercial, usuarios, tickets abiertos y bitácora global.
- [x] Administrar usuarios (`#117`) y comercios (`#118`, `#119`), permitiendo suspensión o reactivación con motivo obligatorio que deshabilita/habilita el storefront público en tiempo real.
- [x] Gobernar el catálogo de planes comerciales (`#121`), monitorear suscripciones (`#120`) y facturación global (`#122`), responder tickets de comerciantes (`#130`) y ajustar parámetros maestros (`#133`).

---

## 3. Fuera de Alcance (Diferido a Fase 2)

- Impersonación de sesión de comerciante (reservada a Fase 2 `013-apps-webhooks-and-rbac` junto con 2FA), explorador crudo de webhooks (`#123`), cupones SaaS (`#124`), aprobación de apps (`#126`), gestor global de temas (`#127`), RBAC granular de staff interno (`#128`–`#129`), anuncios masivos (`#131`), CMS editorial (`#132`) y reportes de cohortes (`#137`).

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Superadministrador (`PLATFORM_SUPERADMIN`) | Dueño u operador global de la plataforma SaaS | Gobierno auditado sobre planes, comercios, usuarios, facturación, soporte y configuración maestra |
| Comerciante / Comprador Regular (`USER`) | Usuario sin rol global | Acceso denegado con HTTP `403` en todo `/admin/*` y `/api/admin/*` (`RNF-01`) |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Control y suspensión auditada de comercios (`#118`, `#119`)
> **Cuando** el Superadministrador suspende o reactiva una tienda desde `/admin/stores/[storeId]`, **el sistema debe** exigir un motivo explícito, actualizar el estado del comercio en tiempo real (bloqueando su storefront público `/s/[storeSlug]` mientras esté `SUSPENDED`), notificar al comerciante titular y escribir el evento en `audit_logs`.

**Criterios de aceptación:**
- [x] Toda suspensión o reactivación exige motivo de al menos 8 caracteres y deja rastro inmutable en `audit_logs`.
- [x] Una tienda `SUSPENDED` no expone su catálogo ni checkout público en `/s/[storeSlug]`.

### RF-02: Gestión del catálogo de planes comerciales (`#121`)
> **Cuando** el Superadministrador actualiza precios o límites de un plan en `/admin/plans`, **el sistema debe** persistir las nuevas condiciones para futuras contrataciones sin alterar retroactivamente el importe pactado (`price_usd_minor`) de suscripciones activas existentes.

**Criterios de aceptación:**
- [x] Los ajustes de precio, días de prueba, cupos o visibilidad comercial quedan persistidos en `saas_platform_plans` y auditados en `audit_logs`.

### RF-03: Atención centralizada de soporte a comerciantes (`#130`)
> **Cuando** el Superadministrador responde o cambia el estado de un ticket en `/admin/support`, **el sistema debe** registrar el mensaje con rol `PLATFORM_SUPPORT`, actualizar el ticket y enviar una notificación al comerciante titular en su panel (`#029` / `#090`).

**Criterios de aceptación:**
- [x] Permite filtrar tickets por estado (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`), prioridad y plan del comercio, mostrando el hilo completo de conversación.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Seguridad reforzada RBAC | `/admin/*` y `/api/admin/*` rechazan sesiones sin `PLATFORM_SUPERADMIN` con HTTP `403` |
| RNF-02 | Auditoría total | 100% de mutaciones ejecutadas por Superadmin quedan registradas en `audit_logs` |
| RNF-03 | Originalidad Visual | Arquitectura Split Enterprise bajo `obsidian-art-direction` + `impeccable` (`Operate` mode) |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Intento de eliminar un plan comercial con tiendas suscritas activas | Bloquea el borrado físico (`409 PLAN_HAS_ACTIVE_SUBSCRIBERS`) y permite marcar el plan como legado/oculto (`is_publicly_listed = false`) |
| CB-02 | Intento de un superadmin de revocar su propio rol siendo el único superadministrador activo | Bloqueado (`409 LAST_SUPERADMIN_LOCKOUT_PREVENTED`) para impedir dejar la plataforma huérfana |

---

## 8. Dependencias con otras Features

- **Depende de:** `001-platform-foundation`, `004-merchant-core-and-settings` y `008-saas-subscriptions-and-billing`.

---

## 9. Decisiones Resueltas

- [x] **Resuelto (`2026-12-14`):** La impersonación directa de sesión de comerciante se reserva para Fase 2 (`013-apps-webhooks-and-rbac` junto con 2FA); en Fase 1 `#119` ofrece inspección ejecutiva completa de métricas, suscripción, tickets, bitácora y control auditado de suspensión/reactivación.
