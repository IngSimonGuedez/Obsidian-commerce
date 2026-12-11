# Especificación: 003 — Autenticación, Acceso y Onboarding de Tienda
> **Estado:** BORRADOR
> **Versión:** 1.0.0 | **Fecha:** 2026-12-06
> **Aprobado por:** — | **Spec Agent sesión:** Pendiente de refinamiento

---

## 1. Contexto y Motivación

Gestiona el ciclo completo de identidad de los comerciantes y el paso crítico de activación del producto: el **Onboarding Inicial guiado**, donde una persona sin conocimientos técnicos convierte su cuenta recién creada en una tienda configurada con país, moneda, categoría, plantilla inicial y preferencias de pago/envío.

**Páginas del Catálogo Maestro cubiertas en MVP (7 de 10):**
- `#018` Iniciar sesión · `#019` Crear cuenta · `#020` Verificar correo electrónico · `#021` Recuperar contraseña · `#022` Restablecer contraseña · `#026` Seleccionar o crear una tienda · `#027` Onboarding inicial.

---

## 2. Objetivos

- [ ] Permitir registro, verificación de correo, inicio/cierre de sesión y recuperación segura de contraseña para comerciantes.
- [ ] Soportar que una misma cuenta de usuario pueda poseer o acceder a más de una tienda mediante el selector `#026`.
- [ ] Guiar la creación de una tienda en `#027` capturando: nombre de empresa, nombre/slug de tienda, país, moneda, tipo de negocio, categoría comercial, tipo de productos, diseño inicial y preconfiguración de pagos/envíos.

---

## 3. Fuera de Alcance (Diferido a Fase 2 — `013`)

- Segundo factor de autenticación TOTP (`#023`), envío de invitaciones a miembros de equipo (`#024`) y aceptación de invitaciones (`#025`).
- Inicio de sesión social con OAuth (Google/Apple) en la primera iteración, salvo que el Tech Lead decida incluirlo.

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Usuario en Registro | Persona creando su cuenta de comerciante | Crear cuenta y verificar correo |
| Usuario Autenticado | Comerciante con sesión válida | Seleccionar tienda existente o completar onboarding de nueva tienda |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Registro y verificación de correo electrónico
> **Cuando** un usuario completa `/auth/register` (`#019`) con datos válidos, **el sistema debe** almacenar la contraseña con hash seguro (`Argon2id` o `bcrypt` cost ≥ 12), emitir un token temporal de verificación hacia `/auth/verify-email` (`#020`) e iniciar el flujo hacia onboarding.

**Criterios de aceptación:**
- [ ] Emails duplicados devuelven respuesta controlada sin filtrar información sensible de seguridad.
- [ ] Los tokens de verificación y reseteo expiran automáticamente y son de un solo uso.

### RF-02: Selector de tienda y aprovisionamiento multi-tienda
> **Cuando** un comerciante inicia sesión en `#018`, **el sistema debe** redirigirlo a su tienda activa si posee una sola, a `/onboarding` (`#027`) si aún no tiene ninguna, o al selector `/stores` (`#026`) si pertenece a múltiples tiendas.

**Criterios de aceptación:**
- [ ] Desde `/stores` el usuario también puede iniciar la creación de una tienda adicional (según límites de plan/cuenta).

### RF-03: Wizard de Onboarding Inicial de Tienda (`#027`)
> **Cuando** el comerciante completa los pasos del onboarding inicial, **el sistema debe** crear atómicamente el registro de tienda (`store`), asignar su `storeSlug` único, preconfigurar país/moneda/zona horaria, aplicar la plantilla inicial elegida, activar el plan base (`Free` o trial seleccionado) y redirigir al Dashboard (`#028`).

**Criterios de aceptación:**
- [ ] El progreso parcial por pasos se conserva si el usuario recarga la página antes de finalizar.
- [ ] Al seleccionar un país de Latinoamérica (ej. México, Colombia, Perú, Chile, Argentina), el sistema sugiere automáticamente su moneda y huso horario predeterminado.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Seguridad de credenciales | Hashing con Argon2id / bcrypt (cost ≥ 12), cookies `HttpOnly`, `Secure`, `SameSite=Lax` |
| RNF-02 | Protección fuerza bruta | Rate-limiting en `/auth/login` y `/auth/forgot-password` |
| RNF-03 | Tiempo de onboarding | Creación completa de tienda lista para operar en < 3 minutos |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Dos usuarios intentan registrar el mismo nombre/slug de tienda simultáneamente | Se sugiere sufijo disponible (ej. `mi-tienda-2`) y la restricción `UNIQUE` evita colisiones |
| CB-02 | Token de recuperación de contraseña vencido o ya usado en `#022` | Muestra mensaje claro y enlace directo para solicitar uno nuevo |

---

## 8. Dependencias con otras Features

- **Depende de:** `001-platform-foundation`.
- **Es prerrequisito de:** `004-merchant-core-and-settings` y `008-saas-subscriptions-and-billing`.

---

## 9. Preguntas Abiertas (Para sesión con Spec Agent)

- [ ] ¿El comerciante puede acceder al onboarding antes de verificar su email (bloqueando solo la publicación de la tienda hasta verificar), o la verificación de email en `#020` es bloqueante desde el minuto 1?
- [ ] ¿Cuántas tiendas gratuitas máximas puede crear un mismo usuario en el plan `Free` para prevenir abuso?
