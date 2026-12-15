# Especificación: 012 — Internacionalización, Multimoneda, Dominios SSL, Zonas de Envío, Plantillas Globales y SEO Avanzado
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-14
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** Fase 2 — Plataforma Profesional (Épica 012)

---

## 1. Contexto y Motivación

La **Épica 012** habilita la expansión internacional completa de cada comercio en **OBSIDIAN Commerce**: dominios personalizados con verificación DNS y certificado SSL (`#070`), multimoneda activa con conversión entera sin coma flotante (`#068`), multidioma y traducciones de escaparate (`#069`), zonas geográficas de envío (`#066`), biblioteca de banners multimedia (`#061`), gestión dedicada de marcas (`#035`), SEO avanzado de metadatos y redirecciones 301/302 libres de bucles (`#077`–`#078`), recuperación de clave del comprador (`#105`), gobierno global de plantillas y proveedores en Superadmin (`#127`, `#134`), y las páginas comerciales/legales de plantillas (`#004`), comparativa dedicada (`#006`), solicitud de demostración (`#012`) y DPA internacional (`#016`).

**Páginas del Catálogo Maestro cubiertas (15 páginas completas):**
- **Sitio Público Comercial del SaaS (`4` páginas):**
  - `#004` Galería de plantillas (`/templates`)
  - `#006` Comparativa detallada de planes (`/pricing/compare`)
  - `#012` Solicitar demostración comercial (`/demo`)
  - `#016` Acuerdo de Tratamiento de Datos — DPA (`/legal/dpa`)
- **Panel del Comerciante (`8` páginas bajo `/stores/[storeSlug]/...`):**
  - `#035` Marcas y fabricantes del catálogo (`/stores/[storeSlug]/brands`)
  - `#061` Banners y biblioteca multimedia (`/stores/[storeSlug]/storefront/media`)
  - `#066` Zonas geográficas de envío (`/stores/[storeSlug]/settings/shipping-zones`)
  - `#068` Multimoneda activa y tasas de conversión (`/stores/[storeSlug]/settings/currencies`)
  - `#069` Idiomas publicados y traducciones (`/stores/[storeSlug]/settings/languages`)
  - `#070` Dominios personalizados y SSL (`/stores/[storeSlug]/settings/domains`)
  - `#077` Metadatos SEO y plantillas de URLs (`/stores/[storeSlug]/seo/metadata`)
  - `#078` Redirecciones 301/302 y Sitemap (`/stores/[storeSlug]/seo/redirects`)
- **Tienda Pública del Comprador (`1` página):**
  - `#105` Recuperación de contraseña del comprador (`/s/[storeSlug]/account/forgot-password`)
- **Panel de Superadministrador SaaS (`2` páginas bajo `/admin/...`):**
  - `#127` Plantillas globales por nivel de plan (`/admin/themes`)
  - `#134` Pasarelas y proveedores globales (`/admin/providers`)

---

## 2. Objetivos

- [x] Permitir conectar dominios propios (`#070`) validando `PlanEntitlements.customDomainAllowed` (`Starter`, `Professional`, `Enterprise`), generando desafío DNS `TXT`/`CNAME` determinista, transición `PENDING_DNS` → `ACTIVE_SSL` y resolución en `classifyRequestSurface`.
- [x] Operar multimoneda secundaria (`#068`) mediante tasas enteras escaladas (`rate_micros`, donde `1_000_000` = `1.000000`) respetando `minorUnits` ISO 4217 (`0` decimales en `CLP`, `2` en `USD`/`COP`/`MXN`/`PEN`/`ARS`/`BRL`/`EUR`) sin usar `float` contable.
- [x] Configurar idiomas publicados (`es-419`, `es-ES`, `pt-BR`, `en-US`) y glosario de traducciones por tienda (`#069`), además de zonas geográficas de envío por países/regiones (`#066`), marcas (`#035`) y banners promocionales (`#061`).
- [x] Gobernar plantillas SEO de metadatos (`#077`) y reglas de redirección `301`/`302` (`#078`) bloqueando auto-redirecciones y ciclos `A → B → A`.
- [x] Sincronizar el catálogo global de plantillas gobernado por Superadmin (`#127`) con la galería comercial pública `/templates` (`#004`) y administrar proveedores globales de infraestructura (`#134`).

---

## 3. Requisitos Funcionales (Notación EARS)

### RF-01: Dominios personalizados con entitlement por plan y ciclo DNS/SSL (`#070`)
> **Cuando** un administrador de tienda registra un dominio personalizado en `/stores/[storeSlug]/settings/domains`, **el sistema debe** verificar `customDomainAllowed` del plan activo, validar que el hostname no sea un dominio reservado ni esté vinculado a otro comercio, emitir el token DNS de verificación y permitir activar SSL y marcarlo como primario una vez verificado.

### RF-02: Multimoneda entera ISO 4217 e idiomas/traducciones aisladas (`#068`, `#069`)
> **Cuando** un comercio habilita monedas secundarias o idiomas adicionales, **el sistema debe** calcular precios convertidos usando aritmética entera escalada (`rate_micros`) ajustada a `minorUnits` de la moneda destino, mantener intacta la moneda base contable y almacenar traducciones aisladas por `store_id`.

### RF-03: Zonas de envío, marcas y biblioteca de banners (`#035`, `#061`, `#066`)
> **El sistema debe** permitir a cada comercio definir zonas geográficas de envío con códigos de país ISO y tarifa base en `Money`, gestionar su directorio de marcas de catálogo (`#035`) y administrar banners promocionales con orden y enlace (`#061`).

### RF-04: SEO avanzado de metadatos y redirecciones libres de ciclos (`#077`, `#078`)
> **Cuando** el comercio registra una redirección `301` o `302` en `#078`, **el sistema debe** normalizar rutas relativas (`/origen` → `/destino`), rechazar auto-redirecciones y detectar ciclos transitivos dentro del mismo `store_id`.

### RF-05: Gobierno global de plantillas (`#127` → `#004`), proveedores (`#134`), DPA (`#016`), demo (`#012`) y recuperación comprador (`#105`)
> **Cuando** el Superadministrador publica o restringe una plantilla global por plan en `/admin/themes` o actualiza proveedores en `/admin/providers`, **el sistema debe** auditar la mutación en `audit_logs` y reflejar únicamente las plantillas activas en `/templates` (`#004`).

---

## 4. Requisitos No Funcionales y Casos Borde

| ID | Escenario / Requisito | Comportamiento esperado |
|----|-----------------------|-------------------------|
| RNF-01 | Aislamiento Multi-Tenant | 100% de dominios, monedas, idiomas, zonas, marcas, banners y redirecciones filtran estrictamente por `store_id` |
| CB-01 | Tienda en plan `FREE` intenta registrar un dominio personalizado en `#070` | Rechazado con `403 CUSTOM_DOMAIN_PLAN_REQUIRED` invitando a actualizar a `Starter` o superior |
| CB-02 | Dominio personalizado ya registrado por otra tienda en la plataforma | Rechazado con `409 DOMAIN_ALREADY_CLAIMED` impidiendo secuestro de host entre tenants |
| CB-03 | Regla de redirección SEO `#078` que genera bucle (`A -> B` cuando ya existe `B -> A`, o `A -> A`) | Rechazado con `400 SEO_REDIRECT_LOOP_DETECTED` antes de persistir |
| CB-04 | Solicitud de recuperación de contraseña de comprador `#105` para email inexistente o de otra tienda | Respuesta neutra uniforme sin revelar existencia de cuentas ni cruzar `store_id` |
