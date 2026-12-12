# Plan Técnico: 004 — Panel del Comerciante: Core, Configuración, Seguridad y Soporte
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-11
> **Spec de referencia:** [`specs/004-merchant-core-and-settings/spec.md`](spec.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Resumen de la Solución

Se construyen los módulos de dominio desacoplados para la operación privada de cada tienda (`src/modules/tenants/store-settings.service.ts`, `src/modules/analytics/merchant-dashboard.service.ts`, `src/modules/platform-ops/notifications.service.ts`, `src/modules/platform-ops/support-tickets.service.ts` y extensiones de cuenta/sesiones en `src/modules/identity/account.service.ts`) sobre **PostgreSQL + Drizzle ORM**, garantizando aislamiento multi-tenant estricto por `store_id` y trazabilidad en `audit_logs`.

En la capa de experiencia (`src/app/stores/[storeSlug]/*` + `src/modules/merchant-admin/ui/*`), se introduce el **App Shell Multi-tenant de 10 Secciones** (`MerchantWorkspaceShell`) con conmutador rápido de tienda, insignia de plan, contador de alertas y buscador `Ctrl + K` contextual. Cada una de las **7 pantallas operativas (`#028`, `#029`, `#063`, `#067`, `#090`, `#091`, `#092`)** presenta una composición espacial **OBSIDIAN** distinta y libre de clichés de IA (respetando `craft-floor.md`: cero *eyebrows/kickers* sobre titulares, cero filas de 4 cajas neón, elevación declarada una sola vez y formularios *bottom-hairline*).

---

## 2. Arquitectura General

```text
[Next.js App Router: /stores/[storeSlug]/*]
       │
       ├──► layout.tsx (SSR Auth + Tenant Membership Gate + Unread Count)
       │         └──► MerchantWorkspaceShell (10-Section Rail + Store Switcher + Ctrl+K)
       │
       ├──► Route Handlers (/api/stores/[storeSlug]/* & /api/account/*)
       │         └──► Validación Zod + Verificación de Sesión HttpOnly + RBAC (OWNER/ADMIN/STAFF)
       │
       └──► Capa de Dominio / Servicios
                 ├── MerchantDashboardService   ──► store_daily_metrics + stores + store_settings
                 ├── StoreSettingsService       ──► stores + store_settings + audit_logs
                 ├── MerchantNotificationService──► merchant_notifications
                 ├── SupportTicketService       ──► support_tickets + support_ticket_messages + audit_logs
                 └── AccountSecurityService     ──► users + auth_sessions + audit_logs
```

---

## 3. Decisiones Técnicas

| # | Decisión | Opción Elegida | Alternativas | Justificación |
|---|----------|----------------|--------------|---------------|
| 1 | Tasa impositiva sin punto flotante | Entero `tax_rate_basis_points` (`0` a `10000`, donde `1900` = `19.00%`) | `FLOAT` / `REAL` | Cumple Constitución §2.4 evitando errores de redondeo IEEE-754 en tasas fraccionarias (ej. `7.75%` → `775` bps) |
| 2 | Candado de moneda base (`CB-01`) | Contador transaccional `stores.paid_orders_count` (`INTEGER NOT NULL DEFAULT 0`) | `COUNT(*)` dinámico tardío | Permite validar invariante `paid_orders_count === 0` en O(1) dentro de la transacción de `#063` desde `004` y conectarlo con `007` |
| 3 | Agregación rápida de KPIs (`RNF-01`) | Tabla `store_daily_metrics` indexada por `(store_id, metric_date)` en unidades mínimas | Escaneo completo de órdenes en vivo | Garantiza lecturas `< 50ms` para `today`, `7d`, `30d` y `month` con comparativa exacta contra la ventana previa |
| 4 | Navegación jerárquica de 10 bloques | Layout compartido `/stores/[storeSlug]/layout.tsx` + `MerchantWorkspaceShell` | Repetir shell en cada página | Mantiene persistencia visual, enlaces reales para rutas activas de `004` e indicadores limpios de fase/épica para módulos `005`–`013` |
| 5 | Dependencias externas nuevas | **Ninguna (`0`)** | Librerías pesadas de estado/tablas | Todo se resuelve con el stack aprobado (`Drizzle`, `Zod`, `Lucide`, `Motion`, `Sonner`, primitivos `OBSIDIAN`) |

---

## 4. Extensión del Modelo de Datos (`drizzle/0002_merchant_core_and_settings.sql`)

1. **`users` (columnas nuevas):**
   - `phone` (`VARCHAR(40)` NULL)
   - `preferred_locale` (`VARCHAR(16)` NOT NULL DEFAULT `'es-419'`)
2. **`stores` (columna nueva):**
   - `paid_orders_count` (`INTEGER` NOT NULL DEFAULT `0`)
3. **`store_settings` (1:1 con `stores.id`):**
   - `store_id` (`UUID` PK FK `stores.id` ON DELETE CASCADE)
   - `legal_name` (`VARCHAR(160)`), `tax_id` (`VARCHAR(64)`), `contact_email` (`VARCHAR(255)`), `contact_phone` (`VARCHAR(48)`), `fiscal_address` (`TEXT`), `city` (`VARCHAR(96)`), `region` (`VARCHAR(96)`)
   - `tax_label` (`VARCHAR(32)` NOT NULL DEFAULT `'IVA'`)
   - `tax_rate_basis_points` (`INTEGER` NOT NULL DEFAULT `0`)
   - `tax_inclusive` (`BOOLEAN` NOT NULL DEFAULT `true`)
   - `updated_at` (`TIMESTAMPTZ` NOT NULL DEFAULT `NOW()`)
4. **`store_daily_metrics` (serie operativa diaria por tienda):**
   - `id` (`UUID` PK), `store_id` (`UUID` NOT NULL FK `stores.id` ON DELETE CASCADE), `metric_date` (`VARCHAR(10)` `YYYY-MM-DD` NOT NULL)
   - `gross_sales_minor` (`INTEGER` NOT NULL DEFAULT `0`), `net_revenue_minor` (`INTEGER` NOT NULL DEFAULT `0`), `orders_count` (`INTEGER` NOT NULL DEFAULT `0`), `pending_orders_count` (`INTEGER` NOT NULL DEFAULT `0`), `new_customers_count` (`INTEGER` NOT NULL DEFAULT `0`), `visits_count` (`INTEGER` NOT NULL DEFAULT `0`)
   - Índice único `(store_id, metric_date)`
5. **`merchant_notifications` (`#029`):**
   - `id` (`UUID` PK), `store_id` (`UUID` NOT NULL FK `stores.id` ON DELETE CASCADE), `category` (`VARCHAR(24)` `'ORDERS' | 'INVENTORY' | 'ACCOUNT' | 'SYSTEM'`), `title` (`VARCHAR(180)` NOT NULL), `body` (`TEXT` NOT NULL), `action_href` (`VARCHAR(255)`), `read_at` (`TIMESTAMPTZ`), `created_at` (`TIMESTAMPTZ` NOT NULL DEFAULT `NOW()`)
6. **`support_tickets` & `support_ticket_messages` (`#090`):**
   - `support_tickets`: `id` (`UUID` PK), `ticket_number` (`VARCHAR(24)` UNIQUE NOT NULL), `store_id` (`UUID` NOT NULL FK `stores.id` ON DELETE CASCADE), `created_by_user_id` (`UUID` NOT NULL FK `users.id` ON DELETE CASCADE), `category` (`VARCHAR(32)`), `priority` (`VARCHAR(16)`), `subject` (`VARCHAR(180)`), `status` (`VARCHAR(24)` DEFAULT `'OPEN'`), `created_at`, `updated_at`.
   - `support_ticket_messages`: `id` (`UUID` PK), `ticket_id` (`UUID` NOT NULL FK `support_tickets.id` ON DELETE CASCADE), `store_id` (`UUID` NOT NULL FK `stores.id` ON DELETE CASCADE), `author_user_id` (`UUID` FK `users.id` ON DELETE SET NULL), `author_role` (`VARCHAR(24)` `'MERCHANT' | 'PLATFORM_SUPPORT'`), `body` (`TEXT` NOT NULL), `created_at`.

---

## 5. Estructura de Archivos a Crear / Modificar

```text
drizzle/
├── 0002_merchant_core_and_settings.sql
└── meta/_journal.json
src/
├── shared/
│   ├── db/schema.ts                                   # Nuevas tablas y columnas de 004
│   └── domain/errors.ts                               # + StoreCurrencyLockedError, InsufficientStoreRoleError, ResourceNotFoundError
├── modules/
│   ├── identity/
│   │   └── account.service.ts                         # #091 Perfil, #092 Rotación de clave, listado y revocación de sesiones
│   ├── tenants/
│   │   ├── onboarding.service.ts                      # Inicializa store_settings (preset tributario por país) + notificación bienvenida
│   │   └── store-settings.service.ts                  # #063 Configuración general/fiscal (CB-01) y #067 Impuestos + preview Money
│   ├── analytics/
│   │   └── merchant-dashboard.service.ts              # #028 KPIs por ventana temporal, deltas seguros sin NaN% y checklist de activación
│   ├── platform-ops/
│   │   ├── notifications.service.ts                   # #029 Listado, conteo sin leer, marcado individual y masivo por store_id
│   │   └── support-tickets.service.ts                 # #090 Alta de tickets TKT-YYYY-XXXX, consulta e hilo de respuestas por store_id
│   └── merchant-admin/
│       ├── navigation.ts                              # Definición tipada del menú jerárquico de 10 secciones del comerciante
│       └── ui/
│           ├── merchant-workspace-shell.tsx           # Layout OBSIDIAN multi-tenant (10 secciones + Store Switcher + Ctrl+K)
│           ├── merchant-dashboard-view.tsx            # #028 Panorama Ejecutivo Asimétrico + Guía de Activación
│           ├── merchant-notifications-view.tsx        # #029 Hilo Cronológico sin Tarjetas con Filtros Guion
│           ├── general-settings-view.tsx              # #063 Losa Grafito Hairline + Dossier Fiscal Vivo + Candado Moneda
│           ├── tax-settings-view.tsx                  # #067 Estudio Tributario LATAM + Simulador Money.calculateTax en Vivo
│           ├── support-tickets-view.tsx               # #090 Mesa Editorial Maestro-Detalle de Tickets e Hilo de Mensajes
│           ├── account-profile-view.tsx               # #091 Folio de Identidad y Localización del Operador
│           └── account-security-view.tsx              # #092 Rotación Criptográfica + Ledger de Sesiones con SplitConfirmDialog
└── app/
    ├── api/
    │   ├── account/
    │   │   ├── profile/route.ts                       # GET + PATCH perfil (#091)
    │   │   ├── password/route.ts                      # POST cambio de contraseña (#092)
    │   │   └── sessions/route.ts                      # GET sesiones + DELETE individual o todas las remotas (#092)
    │   └── stores/[storeSlug]/
    │       ├── dashboard/route.ts                     # GET KPIs por rango (#028)
    │       ├── notifications/route.ts                 # GET + PATCH lectura (#029)
    │       ├── settings/general/route.ts              # GET + PUT configuración general (#063)
    │       ├── settings/taxes/route.ts                # GET + PUT impuestos (#067)
    │       └── support/tickets/
    │           ├── route.ts                           # GET + POST tickets (#090)
    │           └── [ticketId]/messages/route.ts       # GET detalle + POST respuesta (#090)
    └── stores/[storeSlug]/
        ├── layout.tsx                                 # Gate SSR de sesión/membresía + MerchantWorkspaceShell
        ├── page.tsx                                   # #028 Dashboard principal (compatible con post-auth de 003)
        ├── dashboard/page.tsx                         # #028 Ruta explícita /dashboard del catálogo
        ├── notifications/page.tsx                     # #029 Bandeja de notificaciones
        ├── settings/
        │   ├── general/page.tsx                       # #063 Configuración general y fiscal
        │   └── taxes/page.tsx                         # #067 Impuestos jurisdiccionales
        ├── support/tickets/page.tsx                   # #090 Solicitudes de soporte
        └── account/
            ├── profile/page.tsx                       # #091 Perfil de usuario
            └── security/page.tsx                      # #092 Seguridad y sesiones
```

---

## 6. Estrategia de Testing

| Nivel | Archivo | Cobertura Clave |
|-------|---------|-----------------|
| Integración SQL (`PGlite`) | `tests/integration/merchant-core-and-settings.test.ts` | Aislamiento multi-tenant *Tienda A vs Tienda B* en dashboard, notificaciones, settings, impuestos y tickets; candado `StoreCurrencyLockedError` (`CB-01`); RBAC `STAFF` vs `OWNER` (`CB-03`); cambio de clave y revocación de sesiones remotas preservando sesión actual (`CB-02`) |
| Unitario / UI (`Testing Library`) | `tests/unit/merchant-admin-ui.test.tsx` | Navegación de 10 secciones en `MerchantWorkspaceShell`, estados vacíos guiados sin `NaN%` en `#028`, simulador vivo de impuestos con `Money` (`CLP` y `COP`/`MXN`) en `#067`, candado visual de moneda en `#063` y accesibilidad teclado |
