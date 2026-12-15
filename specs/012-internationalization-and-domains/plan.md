# Plan Técnico: 012 — Internacionalización, Multimoneda, Dominios SSL, Zonas de Envío, Plantillas Globales y SEO Avanzado
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-14
> **Spec de referencia:** [`specs/012-internationalization-and-domains/spec.md`](spec.md)
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Persistencia (`drizzle/0011_internationalization_domains_and_seo.sql`)

1. Tablas multi-tenant por comercio (`store_id` FK `stores.id` `ON DELETE CASCADE`):
   - `store_custom_domains` (`#070`): `hostname` (`UNIQUE`), `verification_token`, `dns_target`, `ssl_status` (`'PENDING_DNS' | 'ACTIVE_SSL'`), `is_primary`, `verified_at`.
   - `store_currency_configs` (`#068`): `currency_code` (FK `currencies.code`), `rate_micros` (`integer` — `1_000_000` = paridad `1:1` respecto a moneda base, ajustado por diferencia de `minorUnits`), `rounding_mode` (`'EXACT' | 'NEAREST_UNIT'`), `is_enabled`.
   - `store_language_configs` (`#069`): `locale_code` (`'es-419' | 'es-ES' | 'pt-BR' | 'en-US'`), `is_default`, `is_published`, `translations_json` (`jsonb` diccionario clave→valor para escaparate/catálogo).
   - `store_shipping_zones` (`#066`): `name`, `country_codes` (`jsonb` `string[]`), `region_pattern`, `base_rate_minor`, `free_over_minor`, `estimated_min_days`, `estimated_max_days`, `is_active`.
   - `store_catalog_brands` (`#035`): `name`, `slug`, `origin_country`, `story_excerpt`, `is_featured` (`UNIQUE (store_id, slug)`).
   - `store_media_banners` (`#061`): `title`, `subtitle`, `image_url`, `cta_label`, `cta_href`, `placement` (`'HERO_PRIMARY' | 'COLLECTION_STRIP' | 'ANNOUNCEMENT_PROMO'`), `sort_order`, `is_active`.
   - `store_seo_settings` (`#077`): `product_title_template`, `category_title_template`, `canonical_domain_preference`, `robots_policy`, `structured_data_enabled`, `twitter_card_style`.
   - `store_seo_redirects` (`#078`): `source_path`, `target_path`, `http_code` (`301 | 302`), `hits_count`, `is_active` (`UNIQUE (store_id, source_path)`).
2. Tablas globales gobernadas por Superadmin:
   - `saas_global_themes` (`#127` → `#004`): `template_id` (`PK`), `name`, `tagline`, `ideal_for`, `min_plan_tier` (`SaasPlanTier`), `preview_image_url`, `accent_hex`, `is_active`, `is_featured`.
   - `saas_global_providers` (`#134`): `provider_code` (`PK`), `category` (`'PAYMENTS' | 'EMAIL' | 'DNS_SSL' | 'STORAGE'`), `display_name`, `region_scope`, `mode` (`'SANDBOX' | 'LIVE'`), `status` (`'OPERATIONAL' | 'DEGRADED' | 'DISABLED'`), `endpoint_hint`, `updated_at`.

---

## 2. Módulos y Servicios

- `src/modules/tenants/internationalization.service.ts` (`StoreInternationalizationService` + conversor puro `convertMoneyByMicros` + detector de bucles `detectRedirectCycle`):
  - Gestiona `#070` Dominios DNS/SSL (con validación `CB-01` `customDomainAllowed` y `CB-02` unicidad global de hostname), `#068` Multimoneda entera, `#069` Idiomas y traducciones, `#066` Zonas de envío, `#035` Marcas, `#061` Biblioteca de banners, `#077` Plantillas de metadatos SEO y `#078` Redirecciones `301`/`302` (`CB-03`).
- `src/modules/tenants/surface-classifier.ts`:
  - Soporte opcional `customDomainHostMap` en `classifyRequestSurface` para enrutar dominios propios verificados (`ACTIVE_SSL`) directamente a `BUYER_STOREFRONT` con su `storeSlug`.
- `src/modules/superadmin/global-themes-providers.service.ts` (`GlobalThemesAndProvidersService`):
  - Seed idempotente y CRUD auditado `PLATFORM_SUPERADMIN` para `#127` Plantillas globales (conectado a `#004` `/templates`) y `#134` Proveedores globales de infraestructura.
- `src/modules/commercial/legal-documents.ts`:
  - Incorpora el documento legal `#016` `dpa` (**Acuerdo de Tratamiento de Datos — DPA Internacional**) reutilizando `LegalDocumentView`.
- `src/modules/customers/buyer-password-recovery.ts`:
  - Flujo aislado por `store_id` para `#105` Recuperación de contraseña de cuenta de comprador (`CB-04`).

---

## 3. Navegación y 15 Vistas bajo Dirección de Arte OBSIDIAN

- `src/modules/merchant-admin/navigation.ts`:
  - `.02 Catálogo`: añade `#035` `Marcas` (`/brands`).
  - `.06 Diseño de tienda`: añade `#061` `Banners y multimedia` (`/storefront/media`), `#077` `Metadatos y URLs` (`/seo/metadata`) y `#078` `Redirecciones y sitemap` (`/seo/redirects`).
  - `.09 Configuración`: añade `#066` `Zonas de envío` (`/settings/shipping-zones`), `#068` `Monedas` (`/settings/currencies`), `#069` `Idiomas y traducciones` (`/settings/languages`) y `#070` `Dominios personalizados` (`/settings/domains`).
- `src/modules/superadmin/ui/superadmin-workspace-shell.tsx`:
  - Añade `#127` `Plantillas globales` (`/admin/themes`) y `#134` `Pasarelas y proveedores` (`/admin/providers`).
- `src/modules/commercial/ui/commercial-site-shell.tsx`:
  - Añade `Plantillas` (`/templates`, `#004`), `Solicitar demo` (`/demo`, `#012`), enlace a `/pricing/compare` (`#006`) y `Acuerdo DPA` (`/legal/dpa`, `#016`).

---

## 4. Pruebas Automatizadas

- `tests/unit/internationalization-and-domains-ui.test.tsx`: Conversión entera multimoneda `convertMoneyByMicros` (`USD` → `CLP` 0 dec. y `COP`/`MXN` 2 dec.), detector de bucles SEO `detectRedirectCycle` (`CB-03`), resolución de dominio propio en `classifyRequestSurface`, y renderizado de las vistas `#004`, `#006`, `#012`, `#016`, `#035`, `#061`, `#066`, `#068`–`#070`, `#077`–`#078`, `#105`, `#127` y `#134`.
- `tests/integration/internationalization-and-domains.test.ts` (PGlite SQL): Bloqueo de dominio propio en plan `FREE` (`CB-01`), alta + verificación SSL en plan pago + bloqueo de secuestro por otro tenant (`CB-02`), aislamiento multi-tenant de monedas/idiomas/zonas/marcas/banners (`RNF-01`), bloqueo de ciclo `301` en BD (`CB-03`), recuperación aislada de comprador (`#105` `CB-04`) y gobierno Superadmin de temas (`#127` → `#004`) y proveedores (`#134`).
