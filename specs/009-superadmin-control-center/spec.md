# Especificación: 009 — Panel de Superadministrador SaaS (Gobierno Global)
> **Estado:** BORRADOR
> **Versión:** 1.0.0 | **Fecha:** 2026-12-06
> **Aprobado por:** — | **Spec Agent sesión:** Pendiente de refinamiento

---

## 1. Contexto y Motivación

Es el centro de mando exclusivo del propietario y equipo operador de la plataforma SaaS. Permite supervisar la salud comercial y operativa de todo el ecosistema (MRR, comercios activos, altas, suscripciones, planes, facturación global y tickets de soporte) sin tener que intervenir manualmente en la base de datos ni invadir tiendas individuales sin control.

**Páginas del Catálogo Maestro cubiertas en MVP (9 de 23):**
- `#116` Dashboard global · `#117` Usuarios registrados · `#118` Comercios / tiendas · `#119` Detalle de tienda · `#120` Suscripciones · `#121` Planes comerciales · `#122` Facturación global · `#130` Tickets de soporte · `#133` Configuración global.

---

## 2. Objetivos

- [ ] Visualizar métricas globales del negocio SaaS en `#116`: MRR, ARR, tiendas activas/nuevas/suspendidas, distribución por plan y GMV agregado.
- [ ] Administrar el ciclo de vida de usuarios (`#117`) y comercios (`#118`, `#119`), incluyendo suspensión preventiva ante fraude o violación de política de uso aceptable (`#017`).
- [ ] Crear y ajustar planes comerciales y precios (`#121`), supervisar suscripciones e ingresos (`#120`, `#122`), atender tickets de comerciantes (`#130`) y controlar parámetros globales (`#133`).

---

## 3. Fuera de Alcance (Diferido a Fase 2)

- Explorador detallado de webhooks/transacciones crudas (`#123`), cupones SaaS (`#124`), aprobación de apps de terceros (`#126`), gestor global de temas (`#127`), RBAC granular de staff interno (`#128`–`#129`), anuncios masivos (`#131`), CMS completo (`#132`) y reportes financieros de cohortes avanzadas (`#137`).

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Superadministrador (`PlatformOwner`) | Dueño u operador autorizado de la plataforma SaaS | Gobierno global sobre planes, comercios, usuarios, soporte y parámetros maestros con auditoría obligatoria |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Control y suspensión auditada de comercios (`#118`, `#119`)
> **Cuando** el Superadministrador suspende o reactiva una tienda desde `/admin/stores/[storeId]`, **el sistema debe** exigir un motivo explícito, actualizar el estado del comercio en tiempo real (deshabilitando su storefront público si fue suspendida) y escribir el evento en `audit_logs`.

**Criterios de aceptación:**
- [ ] Ninguna acción administrativa de superadmin se ejecuta sin dejar rastro de quién, cuándo y por qué la realizó.

### RF-02: Gestión de catálogo de planes comerciales (`#121`)
> **Cuando** el Superadministrador actualiza precios o límites de un plan en `/admin/plans`, **el sistema debe** aplicar las nuevas condiciones a nuevas contrataciones sin romper ni alterar retroactivamente suscripciones históricas con precio pactado salvo migración explícita.

**Criterios de aceptación:**
- [ ] Los planes activos se reflejan automáticamente en la página pública `/pricing` (`#005`) y en el selector de cambio de plan (`#086`).

### RF-03: Atención centralizada de soporte a comerciantes (`#130`)
> **Cuando** el Superadministrador responde o cambia el estado de un ticket en `/admin/support`, **el sistema debe** notificar al comerciante titular en su panel (`#090`).

**Criterios de aceptación:**
- [ ] Permite filtrar tickets por estado (`OPEN`, `IN_PROGRESS`, `RESOLVED`), prioridad y plan del comercio.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Seguridad reforzada | El entorno `/admin/*` rechaza cualquier sesión de comerciante o comprador regular con HTTP `403` |
| RNF-02 | Auditoría total | 100% de mutaciones ejecutadas en `/admin/*` quedan registradas en `audit_logs` |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Intento de eliminar un plan comercial que tiene tiendas suscritas activas | Bloquea el borrado físico y ofrece marcar el plan como "legado / oculto para nuevas ventas" |
| CB-02 | Intento de un superadmin de revocar su propio rol siendo el único superadministrador activo | Bloqueado para impedir dejar la plataforma huérfana (*lockout*) |

---

## 8. Dependencias con otras Features

- **Depende de:** `004-merchant-core-and-settings` y `008-saas-subscriptions-and-billing`.

---

## 9. Preguntas Abiertas (Para sesión con Spec Agent)

- [ ] ¿Se requerirá funcionalidad de "Modo Soporte / Impersonación con consentimiento y auditoría" en Fase 1, o se reserva para Fase 2 por seguridad?
