# Especificación: 018 — Venta Multicanal, Multi-Storefront y Ecosistema Public API v1 (OpenAPI 3.1)
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-15
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** Fase 3 — Competencia Internacional (Épica 018)

---

## 1. Contexto y Motivación

La **Épica 018** completa el roadmap completo del proyecto (**Fase 3 — Competencia Internacional**) habilitando sincronización del catálogo hacia canales externos y marketplaces (`Instagram Shop`, `Facebook Commerce`, `Google Shopping`, `Mercado Libre`, `Amazon Seller`, `TikTok Shop`), operación **multi-storefront** por comercio (escaparates regionales/headless por idioma, moneda y host) y un ecosistema **Public API v1** autenticado por API Keys SHA-256 con scopes granulares y especificación **OpenAPI 3.1**.

**Pantallas y Rutas cubiertas (`3` rutas bajo `/stores/[storeSlug]/channels/...` + `3` endpoints `/api/v1/...`):**
- `/stores/[storeSlug]/channels` — Canales externos, marketplaces y sincronización de catálogo
- `/stores/[storeSlug]/channels/storefronts` — Multi-storefront regional y headless por comercio
- `/stores/[storeSlug]/channels/developers` — Ecosistema Developer: Public API v1 y OpenAPI 3.1
- `/api/v1/catalog` · `/api/v1/orders` · `/api/v1/openapi`

---

## 2. Requisitos Funcionales (Notación EARS)

### RF-01: Canales externos y sincronización de catálogo activo
> **Cuando** un administrador conecta un canal externo o ejecuta una sincronización en `/stores/[storeSlug]/channels`, **el sistema debe** exigir que el canal esté `CONNECTED` (`CB-01`), contabilizar los productos `ACTIVE` del `store_id` y registrar resumen y timestamp UTC de sincronización.

### RF-02: Multi-storefront aislado por comercio
> **Cuando** un comercio registra un escaparate adicional en `/stores/[storeSlug]/channels/storefronts`, **el sistema debe** normalizar su `handle`, impedir handles duplicados dentro del mismo `store_id` (`CB-02`) y permitir activarlo o pausarlo de forma independiente.

### RF-03: Public API v1 autenticado por Bearer API Key SHA-256 y scopes
> **Cuando** un cliente externo invoca `/api/v1/catalog` o `/api/v1/orders` con cabecera `Authorization: Bearer <key>`, **el sistema debe** calcular `SHA-256`, rechazar claves inválidas o revocadas (`CB-03`), verificar el scope requerido (`read:catalog` / `read:orders`, `CB-04`), actualizar `last_used_at` y responder exclusivamente con datos del `store_id` propietario de la clave.

### RF-04: Especificación OpenAPI 3.1.0 pública
> **El sistema debe** servir un documento **OpenAPI `3.1.0`** válido en `/api/v1/openapi` documentando los endpoints v1 y el esquema de seguridad `bearerAuth`.

---

## 3. Casos Borde

| ID | Escenario | Comportamiento esperado |
|----|-----------|-------------------------|
| RNF-01 | Aislamiento Multi-Tenant | 100% de canales, storefronts y consultas `/api/v1/*` filtran por `store_id` |
| CB-01 | Intento de sincronizar un canal en estado `PAUSED` o `ERROR` | Rechazado con `409 CHANNEL_NOT_ACTIVE` |
| CB-02 | Alta de multi-storefront con `handle` repetido en la misma tienda | Rechazado con `409 STOREFRONT_HANDLE_EXISTS` |
| CB-03 | Invocación a `/api/v1/*` sin token, con token inválido o revocado | Rechazada con `401 INVALID_API_KEY` |
| CB-04 | API Key válida sin el scope requerido (`read:catalog` o `read:orders`) | Rechazada con `403 INSUFFICIENT_API_SCOPE` |
