# Especificación: 002 — Sitio Público Comercial del SaaS y Páginas Legales
> **Estado:** APROBADO
> **Versión:** 1.1.0 | **Fecha:** 2026-12-14
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** Refinamiento completo MVP Fase 1 (`A5`)

---

## 1. Contexto y Motivación

Es el entorno público comercial (`COMMERCIAL_SAAS`) donde emprendedores, estudios y empresas de Latinoamérica y el mercado global conocen **OBSIDIAN Commerce**, exploran su arquitectura operativa real, comparan los planes en **USD** (`Free`, `Starter`, `Professional`, `Enterprise` con `20%` de descuento anual y `14` días de prueba sin tarjeta), envían consultas comerciales, revisan el marco legal vigente e inician la creación de su tienda.

**Páginas del Catálogo Maestro cubiertas en MVP (10 rutas públicas + `#006` integrada):**
- `#001` Inicio (`/`)
- `#002` Funcionalidades (`/features`)
- `#003` Cómo funciona (`/how-it-works`)
- `#005` Precios + `#006` Matriz comparativa integrada (`/pricing`)
- `#010` Contacto comercial (`/contact`)
- `#011` Preguntas frecuentes (`/faq`)
- `#013` Términos y condiciones (`/legal/terms`)
- `#014` Política de privacidad (`/legal/privacy`)
- `#015` Política de cookies (`/legal/cookies`)
- `#017` Política de uso aceptable (`/legal/acceptable-use`)

*(Nota: El laboratorio interactivo del sistema de diseño permanece intacto en `/design-system`).*

---

## 2. Objetivos

- [x] Presentar la propuesta de valor real del SaaS (`0%` comisión propia, multi-tenant aislado, monedas ISO 4217 LATAM/USD) bajo dirección artística Split Enterprise original (cero plantillas SaaS genéricas).
- [x] Conectar `/pricing` directamente al catálogo único `SAAS_PLANS_CATALOG` de la Épica 008 con selector **Mensual vs Anual (-20%)** y matriz comparativa completa (`#006`).
- [x] Captar y persistir consultas comerciales en PostgreSQL (`commercial_leads`) mediante `/api/commercial/contact` con validación Zod por campo y protección *rate-limit* (`429 Too Many Requests`).
- [x] Publicar las 4 páginas legales esenciales (`#013`, `#014`, `#015`, `#017`) mediante una arquitectura editorial `LegalDocumentView` en modo lectura (`Read`, medida `68ch`, índice lateral y metadatos SEO únicos).

---

## 3. Fuera de Alcance (Diferido a Fase 2)

- Galería pública dedicada de plantillas (`#004`), Casos de éxito gestionados por CMS (`#007`), Directorio público de apps (`#008`), Blog editorial con CMS (`#009`), Agenda automatizada de demos (`#012`) y DPA internacional dedicado (`#016`).

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Visitante / Prospecto | Persona interesada en evaluar o contratar el SaaS | Navegación pública SSR, conmutador mensual/anual, simulador multimoneda, envío de contacto |
| Comerciante Autenticado | Usuario con sesión `HttpOnly` activa que visita `/` o `/pricing` | Visualiza CTAs adaptados (`Ir a mi panel` / `Cambiar plan en mi tienda`) en vez de registro ciego (`CB-02`) |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Conmutador de precios mensuales/anuales y propagación al registro
> **Cuando** el visitante alterna entre facturación mensual y anual en `/pricing` (`#005`), **el sistema debe** actualizar instantáneamente los importes en USD (`Free $0`, `Starter $19 -> $15/mes`, `Professional $49 -> $39/mes`, `Enterprise $149 -> $119/mes`), mostrar el ahorro anual del `20%` y propagar el plan elegido hacia `/auth/register?plan={tier}&interval={monthly|yearly}`.

**Criterios de aceptación:**
- [x] El botón CTA de cada plan enlaza a `/auth/register?plan={free|starter|professional|enterprise}&interval={monthly|yearly}` (o al panel de suscripción si el usuario ya inició sesión) y `/auth/register` muestra el contexto del plan preseleccionado.

### RF-02: Envío validado y persistido del formulario de contacto comercial
> **Cuando** un visitante envía el formulario en `/contact` (`#010`), **el sistema debe** validar cada campo con Zod, verificar la ventana de *rate-limit*, almacenar la consulta en `commercial_leads`, registrar el evento en `audit_logs` y devolver un código de seguimiento legible.

**Criterios de aceptación:**
- [x] Entradas vacías o correos inválidos retornan HTTP `400` con mensajes descriptivos por campo, y los envíos válidos quedan persistidos en PostgreSQL.

### RF-03: Renderizado SSR, SEO único y detección de sesión (`CB-02`)
> **El sistema debe** servir todas las páginas comerciales y legales con renderizado en servidor, metadatos `<title>`, `<meta name="description">` y Open Graph únicos por ruta, adaptando los botones principales cuando exista sesión activa.

**Criterios de aceptación:**
- [x] Las 10 rutas públicas cargan sin requerir autenticación y exponen navegación completa por teclado y contraste WCAG AA.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Rendimiento Web | Server Components ligeros + fotografías locales optimizadas `/demo-catalog/*.png` |
| RNF-02 | Accesibilidad | Contraste WCAG AA (`>= 4.5:1`), `tabular-nums` en cifras, acordeones y tabs accesibles por teclado |
| RNF-03 | Originalidad Visual | Cumplimiento estricto de Principio 2.8 (`obsidian-art-direction` + `impeccable` `craft-floor.md`) |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Envío repetitivo automatizado en formulario de contacto (`> 3` envíos por ventana desde misma huella IP/email) | Bloqueado con HTTP `429 Too Many Requests` y mensaje claro de enfriamiento |
| CB-02 | Usuario ya autenticado visita `/` o `/pricing` | El header comercial y los CTAs detectan la sesión y ofrecen `"Ir a mis tiendas"` (`/stores`) o `"Gestionar mi plan"` (`/stores/{slug}/billing/plans`) |

---

## 8. Dependencias con otras Features

- **Depende de:** `000-universal-design-system`, `001-platform-foundation` y `008-saas-subscriptions-and-billing` (`SAAS_PLANS_CATALOG`).
- **Conecta con:** `003-auth-and-onboarding` (`/auth/register?plan=...&interval=...`).

---

## 9. Decisiones Resueltas

- [x] **Resuelto (`2026-12-13`, `A5`):** Precios comerciales en **USD** (`Free $0`, `Starter $19`, `Professional $49`, `Enterprise $149` mensuales, `20%` descuento anual y `14` días de prueba gratis sin tarjeta).
