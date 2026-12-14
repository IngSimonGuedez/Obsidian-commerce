# Plan Técnico: 009 — Panel de Superadministrador SaaS (Gobierno Global)
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-14
> **Spec de referencia:** [`specs/009-superadmin-control-center/spec.md`](spec.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Persistencia y Esquema (`drizzle/0008_superadmin_platform_governance.sql`)

1. **Extensión de `stores` para suspensión auditada (`RF-01`):**
   - Columnas `suspension_reason` (`text` nullable) y `suspended_at` (`timestamptz` nullable).
   - En `src/app/s/[storeSlug]/layout.tsx`, cuando `bootstrap.store.status === "SUSPENDED"`, se bloquea siempre el escaparate público (incluso si el visitante es miembro de la tienda) mostrando un aviso sobrio de tienda suspendida.

2. **Tabla `saas_platform_plans` (`#121`, `RF-02`, `CB-01`):**
   - Clave primaria `tier` (`FREE`, `STARTER`, `PROFESSIONAL`, `ENTERPRISE`), `code`, `name`, `tagline`, `monthly_usd_minor`, `yearly_monthly_equivalent_usd_minor`, `yearly_total_usd_minor`, `trial_days`, `max_products` (nullable), `max_team_members`, `max_stores_owned`, `custom_domain_allowed`, `is_publicly_listed` (`boolean` default `true`), `updated_at`.
   - Seed idempotente inicializado desde `SAAS_PLANS_CATALOG`.

3. **Tabla `platform_global_settings` (`#133`):**
   - Registro singleton (`id = 'global'`) con `platform_name`, `support_email`, `sales_email`, `maintenance_mode`, `allow_new_registrations`, `default_trial_days`, `past_due_grace_days`, `max_free_stores_per_owner`, `platform_announcement`, `updated_at`.

---

## 2. Dominio y APIs (`src/modules/superadmin/` y `src/app/api/admin/**`)

- `api-contracts.ts`: Esquemas Zod para cambio de rol (`updateUserPlatformRoleSchema`), suspensión/reactivación (`storeSuspensionSchema`), edición/retiro de plan (`updatePlatformPlanSchema`), respuesta de soporte (`superadminTicketUpdateSchema`) y ajustes maestros (`updateGlobalSettingsSchema`).
- `superadmin.service.ts` (`SuperadminService`):
  - Guardián `assertSuperadmin(actorUserId)` que lanza `403 SUPERADMIN_ROLE_REQUIRED` (`RNF-01`).
  - Bootstrap seguro de desarrollo `claimInitialLocalSuperadmin(actorUserId)` habilitado únicamente fuera de producción cuando existen `0` cuentas `PLATFORM_SUPERADMIN`.
  - Métodos de lectura y mutación auditada (`RNF-02`) para las 9 pantallas MVP (`#116`–`#122`, `#130`, `#133`), incluyendo protección anti-lockout (`CB-02`) y bloqueo de borrado de planes con suscriptores activos (`CB-01`).
- Rutas API protegidas:
  - `POST /api/admin/claim-initial` (solo entorno local cuando hay `0` superadmins)
  - `PATCH /api/admin/users/[userId]/role`
  - `POST /api/admin/stores/[storeId]/status`
  - `PATCH /api/admin/plans/[tier]` y `DELETE /api/admin/plans/[tier]`
  - `POST /api/admin/support/[ticketId]`
  - `PATCH /api/admin/settings`

---

## 3. Arquitectura UI (`SuperadminWorkspaceShell` + 9 Vistas Split Enterprise)

- `SuperadminWorkspaceShell`: Sidebar lateral adaptativo (`248px`) con 3 capítulos de gobierno (`Panorama`, `Ecosistema`, `Ingresos y Gobierno`), topbar `#161A1C` unificado con selector compacto de las 3 atmósferas visuales, insignia `SUPERADMIN` y acceso rápido al portafolio `/stores`.
- 9 vistas especializadas bajo `src/modules/superadmin/ui/` y rutas `src/app/admin/**` con composiciones diferenciadas y cero plantillas genéricas.

---

## 4. Estrategia de Pruebas

- `tests/unit/superadmin-ui.test.tsx`: Verifica navegación del `SuperadminWorkspaceShell`, métricas MRR/ARR de `#116`, controles de `#121` planes y bandeja `#130` de soporte.
- `tests/integration/superadmin-control-center.test.ts` (PGlite SQL): Verifica rechazo `403` a comerciantes regulares (`RNF-01`), protección anti-lockout del último superadmin (`CB-02`), suspensión/reactivación auditada de comercio (`RF-01`), edición de plan sin alterar suscripciones históricas + bloqueo de borrado con suscriptores activos (`RF-02` / `CB-01`), respuesta centralizada de ticket con notificación al comerciante (`RF-03`) y actualización auditada de parámetros globales (`#133` / `RNF-02`).
