# Plan de Implementación: 013 — Apps, Webhooks, RBAC Granular, 2FA y Monitoreo de Plataforma
> **Spec de referencia:** [`specs/013-apps-webhooks-and-rbac/spec.md`](spec.md)
> **Fecha:** 2026-12-15 | **Architect Agent:** Fase 2 (Épica 013)

---

## 1. Arquitectura de Datos (`drizzle/0012_apps_webhooks_rbac_and_security.sql` + `src/shared/db/schema.ts`)

Se añaden **10 tablas** y los tipos asociados en `src/shared/db/schema.ts`:
1. `user_two_factor`: configuración TOTP (`secret_base32`, `enabled_at`, `backup_codes_hashes`, `last_verified_at`).
2. `store_role_permissions`: matriz RBAC granular por `store_id` y `role` (`OWNER`, `ADMIN`, `STAFF`, `VIEWER`) con permisos por módulo (`catalog`, `orders`, `customers`, `marketing`, `analytics`, `settings`, `apps`, `team`).
3. `store_team_invitations`: invitaciones con `token_hash` SHA-256, `email`, `role`, `status` (`PENDING`, `ACCEPTED`, `REVOKED`, `EXPIRED`), `expires_at` y `invited_by_user_id`.
4. `saas_marketplace_apps`: catálogo global de aplicaciones (`app_slug`, `name`, `category`, `developer`, `approval_status`, `is_featured`, `scopes`, `summary`).
5. `store_installed_apps`: apps conectadas por tienda (`store_id`, `app_slug`, `status`, `config_json`, `installed_by_user_id`).
6. `store_api_keys`: credenciales API privadas por tienda (`key_prefix`, `key_hash`, `scopes`, `last_used_at`, `revoked_at`).
7. `store_webhooks`: suscripciones de eventos por tienda (`target_url`, `signing_secret`, `events`, `is_active`).
8. `store_webhook_deliveries`: historial de entregas/pruebas (`webhook_id`, `event_name`, `http_status`, `signature_header`, `payload_preview`, `delivered_at`).
9. `saas_global_announcements`: anuncios globales publicados por Superadmin (`title`, `body`, `severity`, `target_audience`, `is_active`).
10. `saas_security_blocks`: reglas de bloqueo/alertas de seguridad en Superadmin (`ip_or_cidr`, `reason`, `severity`, `is_active`, `created_by_user_id`).

---

## 2. Servicios de Dominio

1. `src/modules/identity/two-factor.service.ts` (`TwoFactorService`):
   - Generación RFC 6238 Base32, cálculo TOTP HMAC-SHA1 (`30s` step, ventana `±1`), generación y consumo de códigos de respaldo SHA-256, activación/desactivación auditada.
2. `src/modules/tenants/team-rbac.service.ts` (`TeamRbacService`):
   - Miembros del equipo (`#082`), matriz RBAC granular (`#083`), invitaciones con token SHA-256 (`#024`, `#084`), aceptación segura (`#025`) con validación de correo/token y protección anti-lockout del último `OWNER` (`CB-01`).
   - Bitácora operativa por comercio (`#030`) leyendo `audit_logs` filtrados por `store_id`.
3. `src/modules/tenants/apps-webhooks.service.ts` (`AppsAndWebhooksService`):
   - Catálogo público `/integrations` (`#008`), marketplace por tienda (`#079`), apps instaladas y configuración (`#080`), API Keys privadas y Webhooks firmados HMAC-SHA256 con prueba de entrega (`#081`).
4. `src/modules/superadmin/platform-security-ops.service.ts` (`PlatformSecurityOpsService`):
   - Aprobación/suspensión de apps globales (`#126`), staff interno y roles (`#128`, `#129`), anuncios globales (`#131`), auditoría inmutable (`#135`), alertas/IPs bloqueadas (`#136`) y estado de servicios (`#138`).

---

## 3. Rutas API y Pantallas UI OBSIDIAN

- **APIs:**
  - `/api/auth/two-factor` (`GET`, `POST`)
  - `/api/auth/team-invite` (`GET`, `POST`)
  - `/api/stores/[storeSlug]/team-rbac` (`GET`, `POST`)
  - `/api/stores/[storeSlug]/apps-webhooks` (`GET`, `POST`)
  - `/api/admin/platform-ops` (`GET`, `POST`)
- **UI (18 páginas completas bajo `OBSIDIAN`):**
  - `#008` `/integrations`
  - `#023` `/auth/two-factor` · `#024` `/auth/team-invite` · `#025` `/auth/accept-invite`
  - `#030` `/stores/[storeSlug]/activity`
  - `#079` `/stores/[storeSlug]/apps` · `#080` `/stores/[storeSlug]/apps/installed`
  - `#081` `/stores/[storeSlug]/settings/webhooks` · `#082` `/stores/[storeSlug]/settings/team`
  - `#083` `/stores/[storeSlug]/settings/roles` · `#084` `/stores/[storeSlug]/settings/invitations`
  - `#126` `/admin/apps` · `#128` `/admin/staff` · `#129` `/admin/roles`
  - `#131` `/admin/announcements` · `#135` `/admin/audit-logs`
  - `#136` `/admin/security` · `#138` `/admin/system-status`
