# Tareas: 003 — Autenticación, Acceso y Onboarding de Tienda
> **Plan de referencia:** [`specs/003-auth-and-onboarding/plan.md`](plan.md)
> **Inicio:** 2026-12-11 | **Estado:** APROBADO PARA EJECUCIÓN

---

## Progreso General

```text
Total:       5 tareas
Completadas: 0
En curso:    1
Pendientes:  4
```

---

## Bloque 1: Esquema Relacional y Runtime PostgreSQL Resiliente

- [~] **T-01** — Extender esquema Drizzle (`auth_sessions`, `auth_action_tokens`, `store_onboarding_profiles`, `stores.plan_tier`), generar migración SQL `0001` y crear conector runtime auto-migrado (`src/shared/db/runtime.ts`)
  - **Tests requeridos:** Aplicación limpia de migraciones `0000` + `0001` sobre PostgreSQL real (`PGlite`)

---

## Bloque 2: Dominio de Identidad, Criptografía y Onboarding Multi-tienda

- [ ] **T-02** — Implementar `password.ts` (`scrypt` + `SHA-256`), `rate-limiter.ts`, `auth.service.ts`, `country-presets.ts` (LATAM + Global) y `onboarding.service.ts` (tope de 2 tiendas `FREE`, colisión de slugs con sufijo automático y bloqueo de publicación sin email verificado)
  - **Tests requeridos:** Suite de integración SQL cubriendo registro, login, ruteo `0 / 1 / 2+` tiendas, verificación de email, recuperación de clave con revocación de sesiones, colisión de slug y tope de 2 tiendas gratuitas

---

## Bloque 3: Endpoints REST Seguros y Cookies `HttpOnly`

- [ ] **T-03** — Construir `session-cookie.ts` y los Route Handlers en `src/app/api/auth/*` y `src/app/api/stores/*` con validación `Zod` y protección *rate-limit*
  - **Tests requeridos:** Validación de contratos y manejo de errores HTTP (`400`, `401`, `403`, `409`, `429`)

---

## Bloque 4: Las 7 Pantallas Originales bajo Dirección OBSIDIAN

- [ ] **T-04** — Diseñar e implementar las 7 pantallas (`#018` Login, `#019` Registro, `#020` Verificar correo, `#021` Recuperar clave, `#022` Restablecer clave, `#026` Selector `/stores` y `#027` Estudio `/onboarding` + vista activa `/stores/[storeSlug]`) con composiciones asimétricas OBSIDIAN originales
  - **Tests requeridos:** Tests de componentes UI verificando accesibilidad, presets reactivos de país/moneda LATAM y persistencia del flujo

---

## Bloque 5: Auditoría Impeccable, Suite Integral y Cierre de Épica 003

- [ ] **T-05** — Auditar contraste/teclado/originalidad con criterios `impeccable` + `obsidian-art-direction`, validar `tsc --noEmit` (`0` errores) + suite completa Vitest y cerrar `003-auth-and-onboarding`
