# Especificación: 003 — Autenticación, Acceso y Onboarding de Tienda
> **Estado:** APROBADO
> **Versión:** 1.1.0 | **Fecha:** 2026-12-11
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** 2026-12-11

---

## 1. Contexto y Motivación

Gestiona el ciclo completo de identidad de los comerciantes y el paso crítico de activación del producto: el **Onboarding Inicial guiado**, donde cualquier emprendedor o empresa convierte su cuenta en una tienda real configurada con país, moneda ISO 4217, zona horaria, rubro, plantilla inicial y preferencias de pago/envío, bajo composiciones **OBSIDIAN — Dark Cinematic Art Direction** (cero formularios centrados genéricos de IA).

**Páginas del Catálogo Maestro cubiertas en MVP (7 de 10):**
- `#018` Iniciar sesión (`/auth/login`)
- `#019` Crear cuenta (`/auth/register`)
- `#020` Verificar correo electrónico (`/auth/verify-email`)
- `#021` Recuperar contraseña (`/auth/forgot-password`)
- `#022` Restablecer contraseña (`/auth/reset-password`)
- `#026` Seleccionar o crear una tienda (`/stores`)
- `#027` Onboarding inicial (`/onboarding`) + aterrizaje contextual `/stores/[storeSlug]`

---

## 2. Decisiones Cerradas por el Tech Lead

1. **Verificación de correo sin fricción (estilo Shopify):** El comerciante recién registrado pasa directamente al Onboarding (`#027`) y puede crear y configurar su tienda de inmediato en estado `DRAFT`. La verificación de correo (`#020`) solo es requisito para publicar la tienda a estado `ACTIVE` y recibir cobros reales.
2. **Límite anti-abuso en plan `Free`:** Una misma cuenta de usuario puede ser propietaria de **máximo 2 tiendas en plan `FREE`**. Para crear una tercera tienda deberá contar con al menos una suscripción paga activa.

---

## 3. Objetivos

- [ ] Implementar registro, login, cierre de sesión, verificación de correo y recuperación/restablecimiento de contraseña con hashing criptográfico seguro (`scrypt` + comparación en tiempo constante) y sesiones opacas `HttpOnly` hasheadas con `SHA-256` en PostgreSQL.
- [ ] Aplicar protección *rate-limit* contra fuerza bruta en login y recuperación de contraseña.
- [ ] Proveer el selector multi-tienda (`/stores`, `#026`) mostrando tiendas asociadas, estado (`DRAFT` / `ACTIVE`), cuota del plan `Free` (`X / 2`) y acceso directo.
- [ ] Construir el Wizard de Onboarding (`/onboarding`, `#027`) con persistencia local de borrador, autocompletado inteligente LATAM/Global (país → moneda + zona horaria), sugerencia automática de `storeSlug` libre ante colisiones y aprovisionamiento transaccional en PostgreSQL + `audit_logs`.

---

## 4. Fuera de Alcance (Diferido a Fase 2 — `013`)

- Segundo factor TOTP (`#023`) e invitaciones de colaboradores externos (`#024`, `#025`).

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Registro seguro y sesión inmediata hacia Onboarding (`#019`, `#020`)
> **Cuando** un usuario envía `/auth/register` con nombre, correo y contraseña válida (≥ 8 caracteres), **el sistema debe** almacenar la credencial hasheada con `scrypt`, generar un token de verificación de correo de un solo uso (expiración 24h UTC), iniciar sesión en cookie `HttpOnly` y redirigirlo sin bloqueo a `/onboarding`.

**Criterios de aceptación:**
- [ ] Correos ya registrados devuelven error controlado (`409`) con mensaje claro.
- [ ] El token crudo nunca se persiste en base de datos; solo su hash `SHA-256`.

### RF-02: Inicio de sesión con enrutamiento inteligente multi-tienda (`#018`, `#026`)
> **Cuando** un comerciante se autentica en `/auth/login`, **el sistema debe** redirigirlo a `/onboarding` si posee `0` tiendas, a `/stores/{storeSlug}` si pertenece a exactamente `1` tienda, o al índice `/stores` (`#026`) si pertenece a `2` o más tiendas.

**Criterios de aceptación:**
- [ ] Superar 5 intentos fallidos desde la misma llave en 15 minutos devuelve HTTP `429`.

### RF-03: Recuperación y restablecimiento de contraseña de un solo uso (`#021`, `#022`)
> **Cuando** un usuario solicita recuperar contraseña en `#021` y luego confirma nueva clave en `#022` con un token vigente, **el sistema debe** actualizar el hash de contraseña, marcar el token como consumido, invalidar todas las sesiones previas del usuario y registrar el evento en `audit_logs`.

**Criterios de aceptación:**
- [ ] `#021` responde siempre con mensaje neutro para evitar enumeración de correos registrados.
- [ ] Tokens vencidos o ya consumidos en `#022` son rechazados con enlace para solicitar uno nuevo.

### RF-04: Aprovisionamiento transaccional en Onboarding con presets LATAM (`#027`)
> **Cuando** el comerciante completa los 4 capítulos del onboarding, **el sistema debe** verificar el cupo de máximo 2 tiendas `FREE` por propietario, resolver colisiones de `storeSlug` sugiriendo sufijo disponible (ej. `atelier-sur-2`), crear atómicamente la tienda (`DRAFT` si el email aún no está verificado, `ACTIVE` si ya lo verificó), guardar su perfil comercial de 9 atributos y registrar `store.onboarded` en `audit_logs`.

**Criterios de aceptación:**
- [ ] Seleccionar país (`MX`, `CO`, `PE`, `CL`, `AR`, `BR`, `DO`, `ES`, `US`) preselecciona moneda ISO 4217 y huso horario IANA correspondiente.
- [ ] Si intenta crear una 3.ª tienda en plan `FREE`, el backend rechaza con `FreeStoreLimitReachedError` (`403`).

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Seguridad de sesión | Cookies `HttpOnly`, `SameSite=Lax`, `Secure` en producción; en BD solo `SHA-256(token)` |
| RNF-02 | Originalidad Visual | **ORIGINALIDAD SIEMPRE (Principio 2.8):** 0 tarjetas de login centradas genéricas; composiciones asimétricas OBSIDIAN |
| RNF-03 | Cobertura de tests | ≥ 90% en `identity` y `onboarding` sobre PostgreSQL real (`PGlite`) |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Colisión de nombre/slug de tienda con comercio existente | Sugiere automáticamente el siguiente slug libre (`mi-marca-2`) |
| CB-02 | Comerciante con email sin verificar intenta publicar su tienda a `ACTIVE` | El sistema mantiene estado `DRAFT` e invita a completar `#020` |
| CB-03 | Intento de crear 3.ª tienda gratuita por el mismo propietario | Bloqueado con código `FREE_STORE_LIMIT_REACHED` |
