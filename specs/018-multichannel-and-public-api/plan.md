# Plan de Implementación: 018 — Venta Multicanal, Multi-Storefront y Public API v1
> **Spec de referencia:** [`specs/018-multichannel-and-public-api/spec.md`](spec.md)
> **Fecha:** 2026-12-15 | **Architect Agent:** Fase 3 (Épica 018)

---

## 1. Esquema SQL (`drizzle/0017_multichannel_and_public_api.sql` + `src/shared/db/schema.ts`)

1. `multichannel_connections`: `id`, `store_id`, `channel_code`, `account_handle`, `status`, `sync_interval_minutes`, `synced_products_count`, `last_sync_summary`, `last_synced_at`, `created_at`, `updated_at` · único `(store_id, channel_code)`.
2. `store_multi_storefronts`: `id`, `store_id`, `name`, `handle`, `locale_code`, `currency_code`, `theme_template_id`, `custom_hostname`, `is_active`, `created_at` · único `(store_id, handle)`.

---

## 2. Servicio, APIs y UI OBSIDIAN

- **Servicio:** `src/modules/multichannel/multichannel-public-api.service.ts` (`MultichannelPublicApiService`, `SALES_CHANNELS_CATALOG`, `buildOpenApi31Spec`).
- **APIs:** `/api/stores/[storeSlug]/multichannel` + `/api/v1/catalog` + `/api/v1/orders` + `/api/v1/openapi`.
- **UI OBSIDIAN:** `src/modules/multichannel/ui/merchant-multichannel-suite.tsx` + `/stores/[storeSlug]/channels`, `/channels/storefronts`, `/channels/developers`.
