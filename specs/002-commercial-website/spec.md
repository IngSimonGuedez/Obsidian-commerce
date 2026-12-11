# Especificación: 002 — Sitio Público Comercial del SaaS y Páginas Legales
> **Estado:** BORRADOR
> **Versión:** 1.0.0 | **Fecha:** 2026-12-06
> **Aprobado por:** — | **Spec Agent sesión:** Pendiente de refinamiento

---

## 1. Contexto y Motivación

Es la carta de presentación comercial donde emprendedores y empresas de Latinoamérica y el mundo descubren la plataforma Ecommerce SaaS, entienden sus módulos, comparan planes mensuales/anuales (`Free`, `Starter`, `Professional`, `Enterprise`), resuelven dudas frecuentes, revisan términos legales y se dirigen al flujo de creación de tienda.

**Páginas del Catálogo Maestro cubiertas en MVP (10 de 17):**
- `#001` Inicio · `#002` Funcionalidades · `#003` Cómo funciona · `#005` Precios *(con tabla comparativa integrada de `#006`)* · `#010` Contacto · `#011` Preguntas frecuentes · `#013` Términos y condiciones · `#014` Política de privacidad · `#015` Política de cookies · `#017` Política de uso aceptable.

---

## 2. Objetivos

- [ ] Presentar claramente la propuesta de valor del SaaS con llamadas a la acción (CTA) hacia el registro gratuito o prueba.
- [ ] Mostrar planes comerciales con selector de facturación **mensual vs anual** (mostrando ahorro anual).
- [ ] Captar consultas comerciales mediante el formulario de contacto con protección anti-spam/validación.
- [ ] Publicar el marco legal esencial del SaaS utilizando una plantilla reutilizable y optimizada para SEO.

---

## 3. Fuera de Alcance (Diferido a Fase 2)

- Galería interactiva completa de plantillas (`#004`), Casos de éxito dinámicos (`#007`), Directorio público de integraciones (`#008`), Blog con CMS completo (`#009`), Agenda automatizada de demos (`#012`) y DPA internacional dedicado (`#016`).

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Visitante / Prospecto | Persona interesada en contratar el SaaS | Navegación pública, cambio de ciclo mensual/anual, envío de contacto |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Conmutador de precios mensuales y anuales
> **Cuando** el visitante alterna entre facturación mensual y anual en `/pricing` (`#005`), **el sistema debe** actualizar instantáneamente los importes, periodicidad y porcentaje de ahorro de cada plan (`Free`, `Starter`, `Professional`, `Enterprise`) y propagar el plan elegido al enlace de registro.

**Criterios de aceptación:**
- [ ] El botón CTA de cada plan redirige a `/auth/register?plan={slug}&interval={monthly|yearly}`.

### RF-02: Envío validado del formulario de contacto comercial
> **Cuando** un visitante envía el formulario en `/contact` (`#010`), **el sistema debe** validar los campos requeridos, aplicar limitación de tasa (*rate-limit*), almacenar/notificar la solicitud y mostrar confirmación clara.

**Criterios de aceptación:**
- [ ] Entradas vacías o emails inválidos devuelven errores descriptivos por campo.

### RF-03: Renderizado SEO e indexación comercial
> **El sistema debe** servir todas las páginas comerciales y legales con renderizado en servidor (SSR/SSG), metadatos Open Graph, etiquetas canónicas y diseño responsive móvil/escritorio.

**Criterios de aceptación:**
- [ ] Todas las rutas `#001`–`#017` incluidas en MVP cargan sin requerir sesión y exponen `<title>` y `<meta name="description">` únicos.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Rendimiento Web (LCP) | Largest Contentful Paint < 2.5s en conexión móvil estándar |
| RNF-02 | Accesibilidad | Navegación completa por teclado y contraste mínimo WCAG AA |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Envío repetitivo automatizado en formulario de contacto | Bloqueado con HTTP `429 Too Many Requests` |
| CB-02 | Usuario ya autenticado visita `/` o `/pricing` | Muestra CTA adaptado ("Ir a mi panel" / "Mejorar plan") en lugar de pedir nuevo registro ciego |

---

## 8. Dependencias con otras Features

- **Depende de:** `001-platform-foundation`.
- **Conecta con:** `003-auth-and-onboarding` (conversión de visitante a cuenta nueva) y `008-saas-subscriptions-and-billing` (definición oficial de planes).

---

## 9. Preguntas Abiertas (Para sesión con Spec Agent)

- [ ] ¿En qué moneda se mostrarán los precios de suscripción del SaaS en `/pricing` (USD global como referencia estándar en SaaS LATAM, o geolocalizado por país)?
- [ ] ¿Cuáles serán los precios y límites iniciales exactos de los planes `Free`, `Starter`, `Professional` y `Enterprise`?
