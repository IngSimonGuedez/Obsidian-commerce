# Especificación: 013 — Apps, Webhooks, RBAC Granular, 2FA y Monitoreo de Plataforma
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-15
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** Fase 2 — Plataforma Profesional (Épica 013)

---

## 1. Contexto y Motivación

La **Épica 013** cierra la **Fase 2 — Plataforma Profesional** completando las últimas **18 páginas** de las 138 del catálogo maestro: seguridad de segundo factor (2FA TOTP + códigos de respaldo), colaboración multiusuario con invitaciones y matriz RBAC granular por tienda, ecosistema extensible de aplicaciones (marketplace comercial, instalación por tienda y aprobación global), credenciales API privadas + webhooks firmados HMAC-SHA256, bitácora operativa por comercio y centro de gobierno de seguridad, staff interno, anuncios globales, auditoría inmutable y estado de servicios en Superadmin.

**Páginas del Catálogo Maestro cubiertas (18 páginas completas):**
- **Sitio Público Comercial del SaaS (`1` página):**
  - `#008` Integraciones (`/integrations`)
- **Autenticación y Colaboración (`3` páginas):**
  - `#023` Verificación de dos factores (`/auth/two-factor`)
  - `#024` Invitación de miembros al equipo (`/auth/team-invite`)
  - `#025` Aceptar invitación (`/auth/accept-invite`)
- **Panel del Comerciante (`7` páginas bajo `/stores/[storeSlug]/...`):**
  - `#030` Actividad reciente (`/stores/[storeSlug]/activity`)
  - `#079` Marketplace de aplicaciones (`/stores/[storeSlug]/apps`)
  - `#080` Mis aplicaciones e integraciones (`/stores/[storeSlug]/apps/installed`)
  - `#081` API y webhooks (`/stores/[storeSlug]/settings/webhooks`)
  - `#082` Miembros del equipo (`/stores/[storeSlug]/settings/team`)
  - `#083` Roles y permisos (`/stores/[storeSlug]/settings/roles`)
  - `#084` Invitaciones y accesos (`/stores/[storeSlug]/settings/invitations`)
- **Panel de Superadministrador SaaS (`7` páginas bajo `/admin/...`):**
  - `#126` Aplicaciones globales (`/admin/apps`)
  - `#128` Personal y administradores (`/admin/staff`)
  - `#129` Roles y permisos internos (`/admin/roles`)
  - `#131` Anuncios globales (`/admin/announcements`)
  - `#135` Registros y auditoría (`/admin/audit-logs`)
  - `#136` Seguridad y accesos (`/admin/security`)
  - `#138` Estado de la plataforma (`/admin/system-status`)

---

## 2. Objetivos

- [ ] Habilitar **2FA TOTP (RFC 6238)** con secreto Base32, URI `otpauth://`, códigos de respaldo de un solo uso hasheados en SHA-256 y estado de verificación (`#023`).
- [ ] Implementar gestión completa de **equipo, invitaciones con token opaco SHA-256 y RBAC granular** por tienda (`#024`, `#025`, `#082`–`#084`), preservando siempre al menos un `OWNER` activo (anti-lockout).
- [ ] Operar **Marketplace de Aplicaciones** gobernado por Superadmin (`#126`), visible en `/integrations` (`#008`), instalable por tienda (`#079`–`#080`) con scopes explícitos y configuración JSON aislada por `store_id`.
- [ ] Proveer **API Keys privadas y Webhooks salientes** (`#081`) con generación de secreto HMAC-SHA256, rotación/revocación, firma de payload de prueba y registro de entregas (`webhook_deliveries`).
- [ ] Exponer la **Bitácora de Actividad** por tienda (`#030`) y el **Centro de Gobierno de Seguridad, Staff, Roles Internos, Anuncios, Auditoría y Estado de Plataforma** en Superadmin (`#128`–`#129`, `#131`, `#135`–`#136`, `#138`).

---

## 3. Requisitos Funcionales (Notación EARS)

### RF-01: Autenticación 2FA TOTP y códigos de respaldo (`#023`)
> **Cuando** un usuario autenticado activa 2FA o verifica un código TOTP/respaldo en `/auth/two-factor`, **el sistema debe** generar un secreto Base32 + 6 códigos de respaldo hasheados (`SHA-256`), validar códigos TOTP de 6 dígitos con ventana ±1 paso (`30s`) o consumir un código de respaldo de un solo uso y registrar el evento en `audit_logs`.

### RF-02: Invitaciones de equipo y RBAC granular por tienda (`#024`, `#025`, `#082`–`#084`)
> **Cuando** un administrador de tienda envía una invitación o modifica un rol en `/stores/[storeSlug]/settings/team|roles|invitations`, **el sistema debe** emitir un token opaco con expiración de 7 días (almacenando solo `SHA-256`), impedir degradar o expulsar al último `OWNER`, y al aceptar la invitación en `/auth/accept-invite` vincular al usuario en `store_memberships` respetando la matriz de permisos de la tienda.

### RF-03: Marketplace de aplicaciones e integraciones (`#008`, `#079`, `#080`, `#126`)
> **Cuando** Superadmin aprueba o suspende una aplicación en `/admin/apps`, **el sistema debe** reflejar solo aplicaciones aprobadas en `/integrations` (`#008`) y en `/stores/[storeSlug]/apps` (`#079`), y **cuando** un comercio instala o desinstala una app en `#079`/`#080`, aislar sus credenciales/configuración estrictamente por `store_id`.

### RF-04: Credenciales API privadas y webhooks firmados HMAC-SHA256 (`#081`)
> **Cuando** un administrador crea una API Key o registra un endpoint webhook en `/stores/[storeSlug]/settings/webhooks`, **el sistema debe** mostrar el secreto/clave una única vez (almacenando únicamente `SHA-256` y prefijo visible para API Keys, y secreto HMAC para firma de webhooks), validar URL `https://` (o `http://localhost` en dev) y registrar cada entrega de prueba en `store_webhook_deliveries`.

### RF-05: Bitácora operativa (`#030`) y Gobierno Superadmin (`#128`–`#129`, `#131`, `#135`–`#136`, `#138`)
> **El sistema debe** exponer la bitácora cronológica filtrada por `store_id` en `/stores/[storeSlug]/activity`, y permitir al Superadministrador gestionar personal/roles internos (`#128`, `#129`), anuncios globales (`#131`), auditoría inmutable (`#135`), alertas/IPs bloqueadas (`#136`) y estado de servicios (`#138`).

---

## 4. Requisitos No Funcionales y Casos Borde

| ID | Escenario / Requisito | Comportamiento esperado |
|----|-----------------------|-------------------------|
| RNF-01 | Aislamiento Multi-Tenant | 100% de apps instaladas, API keys, webhooks, roles, invitaciones y actividad filtran por `store_id` |
| CB-01 | Intento de revocar o degradar al último `OWNER` de una tienda | Rechazado con `409 LAST_OWNER_PROTECTED` |
| CB-02 | Invitación expirada, revocada o ya aceptada en `/auth/accept-invite` | Rechazada con `410 INVITATION_INVALID_OR_EXPIRED` sin crear membresía |
| CB-03 | Código TOTP inválido o código de respaldo ya utilizado | Rechazado con `401 INVALID_TWO_FACTOR_CODE` |
| CB-04 | Webhook con URL no válida (`javascript:`, `ftp://`, vacía) | Rechazado con `400 INVALID_WEBHOOK_URL` |
| CB-05 | Superadmin intenta bloquear su propia IP o degradar su propio rol `SUPERADMIN` | Rechazado con `409 SELF_LOCKOUT_PREVENTED` |
