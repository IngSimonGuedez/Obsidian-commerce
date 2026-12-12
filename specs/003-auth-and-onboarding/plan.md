# Plan Técnico: 003 — Autenticación, Acceso y Onboarding de Tienda
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-11
> **Spec de referencia:** [`specs/003-auth-and-onboarding/spec.md`](spec.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Resumen de la Solución

Se construye el dominio `src/modules/identity/` y la extensión de aprovisionamiento en `src/modules/tenants/` sobre **PostgreSQL + Drizzle ORM**, acompañados de un conector runtime resiliente (`getRuntimeDb()`) que utiliza `DATABASE_URL` cuando hay un servidor PostgreSQL externo activo y cae automáticamente a una instancia PostgreSQL 16 local persistente en `.local-pgdata/` (`PGlite`) en desarrollo local cuando aún no se ha levantado Docker, auto-aplicando migraciones y *seed* de monedas.

En la capa de interfaz se diseñan **composiciones OBSIDIAN originales** para las 7 pantallas (`#018`–`#022`, `#026`, `#027`) evitando por completo las tarjetas centradas genéricas de IA:
- **Split Monolítico Asimétrico (`7/5`)** en `/auth/login` y `/auth/register` (manifiesto tipográfico desnudo a la izquierda + losa vertical de grafito `#20242B` de altura completa a la derecha con inputs *bottom-hairline*).
- **Pliego de Despacho con Marco Bronce `1px`** en `/auth/verify-email`, `/auth/forgot-password` y `/auth/reset-password`.
- **Índice Arquitectónico Numerado (`01`, `02`)** en `/stores` con medidor de cuota `Free` (`X / 2`).
- **Estudio de Plano Vivo (`EditorialStepper` + Dossier en Tiempo Real)** en `/onboarding` conectado a `/stores/[storeSlug]`.

---

## 2. Decisiones Técnicas

| # | Decisión | Opción Elegida | Justificación |
|---|----------|----------------|---------------|
| 1 | Hashing de contraseñas | `node:crypto` `scrypt` (`N=16384, r=8, p=1, 64B`) + `timingSafeEqual` | Seguridad criptográfica estándar OWASP sin binarios nativos C++ frágiles en Windows/serverless |
| 2 | Persistencia de sesiones y tokens | Token aleatorio de 32 bytes (`base64url`) al cliente; solo `SHA-256` en PostgreSQL | Si la BD fuese comprometida, nadie puede reconstruir cookies de sesión ni enlaces de reseteo activos |
| 3 | Base de datos local sin fricción | `DATABASE_URL` (`postgres.js`) con fallback automático en dev a `PGlite` persistente en `.local-pgdata/` | Permite probar registro, login y creación real de tiendas en `http://localhost:3000` al instante con SQL PostgreSQL 100% real |
| 4 | Entrega de enlaces en modo desarrollo | Adaptador `OutboxPreview` devuelto solo en `NODE_ENV !== "production"` | Permite probar en 1 clic la verificación de email (`#020`) y reseteo de clave (`#022`) en navegador sin SMTP externo |

---

## 3. Nuevas Tablas Drizzle (`drizzle/0001_auth_and_onboarding.sql`)

1. `stores.plan_tier` (`VARCHAR(24)` NOT NULL DEFAULT `'FREE'`) — Controla el tope de 2 tiendas gratuitas por `owner_user_id`.
2. `auth_sessions` (`id`, `user_id` FK, `token_hash` UNIQUE, `expires_at` TIMESTAMPTZ, `revoked_at` TIMESTAMPTZ, `user_agent`, `ip_address`, `created_at`).
3. `auth_action_tokens` (`id`, `user_id` FK, `purpose` `'EMAIL_VERIFICATION' | 'PASSWORD_RESET'`, `token_hash` UNIQUE, `expires_at` TIMESTAMPTZ, `consumed_at` TIMESTAMPTZ, `created_at`).
4. `store_onboarding_profiles` (`store_id` PK FK `stores.id`, `company_name`, `business_type`, `commercial_category`, `product_focus`, `theme_template_id`, `payment_methods` JSONB, `shipping_methods` JSONB, `completed_at` TIMESTAMPTZ).

---

## 4. Estructura de Archivos a Crear / Modificar

```text
src/
├── shared/
│   ├── db/
│   │   ├── schema.ts                          # + planTier, authSessions, authActionTokens, storeOnboardingProfiles
│   │   └── runtime.ts                         # Singleton PostgreSQL (TCP o PGlite .local-pgdata auto-migrado)
│   └── domain/
│       └── errors.ts                          # + Auth errors & FreeStoreLimitReachedError
├── modules/
│   ├── identity/
│   │   ├── password.ts                        # scrypt hash/verify + SHA-256 token digest
│   │   ├── rate-limiter.ts                    # Ventana deslizante anti-fuerza bruta
│   │   ├── auth.service.ts                    # Register, login, verifyEmail, forgot/reset password, session lookup
│   │   └── session-cookie.ts                  # Lectura/escritura HttpOnly cookie en Next.js
│   └── tenants/
│       ├── country-presets.ts                 # Catálogo LATAM/Global (país -> moneda ISO + timezone IANA)
│       └── onboarding.service.ts              # Cuota 2 Free stores, resolución de colisión de slug y alta atómica
└── app/
    ├── api/
    │   ├── auth/
    │   │   ├── register/route.ts
    │   │   ├── login/route.ts
    │   │   ├── logout/route.ts
    │   │   ├── verify-email/route.ts
    │   │   ├── forgot-password/route.ts
    │   │   ├── reset-password/route.ts
    │   │   └── me/route.ts
    │   └── stores/
    │       ├── route.ts                       # GET listado multi-tienda + POST onboarding nueva tienda
    │       └── [storeSlug]/publish/route.ts   # Publicación condicionada a email verificado
    ├── auth/
    │   ├── login/page.tsx                     # #018 Split Monolítico OBSIDIAN
    │   ├── register/page.tsx                  # #019 Split Monolítico OBSIDIAN
    │   ├── verify-email/page.tsx              # #020 Folio Marco Bronce 1px
    │   ├── forgot-password/page.tsx           # #021 Folio Marco Bronce 1px
    │   └── reset-password/page.tsx            # #022 Folio Marco Bronce 1px
    ├── stores/
    │   ├── page.tsx                           # #026 Índice Arquitectónico Multi-tienda
    │   └── [storeSlug]/page.tsx               # Panel contextual real del comercio recién creado
    └── onboarding/
        └── page.tsx                           # #027 Estudio Guiado de 4 Capítulos + Dossier en Vivo
```
