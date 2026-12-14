# Plan Técnico: 002 — Sitio Público Comercial del SaaS y Páginas Legales
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-14
> **Spec de referencia:** [`specs/002-commercial-website/spec.md`](spec.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Arquitectura Modular (`src/modules/commercial/`)

Siguiendo la arquitectura de monolito modular definida en `docs/constitution.md`:

1. **Persistencia (`drizzle/0007_commercial_website_leads.sql` + `src/shared/db/schema.ts`):**
   - Tabla `commercial_leads`:
     - `id` (`uuid` PK), `reference_code` (`varchar(24)` único, ej. `LEAD-2026-XXXX`), `full_name`, `work_email`, `company_name`, `country_code`, `monthly_volume_band`, `topic`, `message`, `requester_fingerprint` (`varchar(128)` para rate-limiting por ventana temporal), `status` (`NEW` | `CONTACTED` | `ARCHIVED`), `created_at` (`timestamptz` UTC).
   - Índices sobre `(requester_fingerprint, created_at)` y `work_email` para evaluar la ventana anti-spam (`CB-01`) directamente en SQL transaccional (sin depender de Redis externo en MVP).

2. **Dominio y Servicios (`src/modules/commercial/`):**
   - `api-contracts.ts`: Esquema Zod `commercialContactSchema` con validaciones granulares por campo (`fieldErrors`) para `RF-02`.
   - `commercial.service.ts`:
     - `submitContactLead(...)`: Verifica límite de tasa (`máx. 3 solicitudes cada 15 minutos` por huella IP/correo -> `DomainError("TOO_MANY_CONTACT_REQUESTS", ..., 429)` para `CB-01`), genera `referenceCode`, persiste en `commercial_leads` y registra traza en `audit_logs` (`storeId: null`, evento de plataforma).
   - `session-viewer.ts`: Helper SSR ligero que lee la cookie `HttpOnly` opcional y resuelve `{ isAuthenticated, userFullName, primaryStoreSlug }` sin bloquear páginas públicas (`CB-02`).
   - `legal-documents.ts`: Repositorio estructurado y versionado de los 4 contratos legales MVP (`terms` `#013`, `privacy` `#014`, `cookies` `#015`, `acceptable-use` `#017`).

3. **Interfaz y Dirección Artística (`obsidian-art-direction` + `impeccable` `Persuade` & `Read`):**
   - `ui/commercial-site-shell.tsx`: Header oscuro `#161A1C` unificado con selector compacto de las 3 atmósferas (`Split`, `Oscuro`, `Protector de Vista`), navegación activa, detección de sesión (`CB-02`) y pie arquitectónico con enlaces legales y acceso a `/design-system`.
   - `ui/commercial-home-view.tsx` (`#001` `/`): Composición asimétrica (cero hero centrado genérico): escenario oscuro dividido con espécimen interactivo multimoneda (`Money` ISO 4217 + `0%` comisión), plano interactivo de los 4 entornos conectados del SaaS, vitrina fotográfica real de las 3 plantillas (`/demo-catalog/piece-*.png`) y comparativa económica transparente.
   - `ui/commercial-features-view.tsx` (`#002` `/features`): Índice lateral interactivo + expediente técnico de los 8 módulos operativos reales del sistema.
   - `ui/commercial-how-it-works-view.tsx` (`#003` `/how-it-works`): Recorrido cronológico en 4 etapas verificables desde el alta de identidad y moneda hasta la liquidación con Kardex.
   - `ui/commercial-pricing-view.tsx` (`#005` + `#006` `/pricing`): Conectado a `SAAS_PLANS_CATALOG` (USD, toggle `Mensual` vs `Anual -20%`, trial 14 días sin tarjeta, propagación `/auth/register?plan=...&interval=...` y matriz comparativa completa `#006`).
   - `ui/commercial-contact-view.tsx` (`#010` `/contact`): Formulario `.studio-control` con errores por campo, canales de soporte y acuse con código `LEAD-YYYY-XXXX`.
   - `ui/commercial-faq-view.tsx` (`#011` `/faq`): Buscador instantáneo, filtro por categoría y acordeones accesibles por teclado.
   - `ui/legal-document-view.tsx` (`#013`, `#014`, `#015`, `#017`): Layout de lectura `68ch` con tabla de contenido lateral e historial de vigencia.
   - Actualización de `/auth/register` para reconocer `?plan=...&interval=...` (`RF-01`).

---

## 2. Estrategia de Pruebas

- **Unitarias y UI (`tests/unit/commercial-website-ui.test.tsx`):**
  - Verifica `#001` composición asimétrica + simulador multimoneda y adaptación de CTA para usuario autenticado (`CB-02`).
  - Verifica `#005` `/pricing` toggle mensual/anual (`$49` -> `$39`/mes) y enlaces `/auth/register?plan=professional&interval=yearly` (`RF-01`) + matriz comparativa `#006`.
  - Verifica `#011` `/faq` filtrado y acordeón + `#013`–`#017` renderizado legal.
- **Integración SQL PGlite (`tests/integration/commercial-website.test.ts`):**
  - Verifica persistencia real en `commercial_leads` + `audit_logs` (`RF-02`), rechazo de campos inválidos y bloqueo HTTP `429` (`TOO_MANY_CONTACT_REQUESTS`) al cuarto envío consecutivo (`CB-01`).
