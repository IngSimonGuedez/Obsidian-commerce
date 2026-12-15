# Plan de Implementación: 017 — Comercio con IA
> **Spec de referencia:** [`specs/017-commerce-ai/spec.md`](spec.md)
> **Fecha:** 2026-12-15 | **Architect Agent:** Fase 3 (Épica 017)

---

## 1. Esquema SQL (`drizzle/0016_commerce_ai.sql` + `src/shared/db/schema.ts`)

1. `ai_content_generations`: `id`, `store_id`, `product_id`, `kind`, `tone`, `locale`, `prompt_summary`, `generated_title`, `generated_description`, `generated_visual_prompt`, `highlights_json`, `applied_at`, `created_by_user_id`, `created_at`.
2. `ai_recommendation_rules`: `id`, `store_id`, `source_product_id`, `target_product_id`, `strategy`, `priority`, `is_active`, `created_at` · único `(store_id, source_product_id, target_product_id)`.

---

## 2. Dominio, APIs y UI OBSIDIAN

- **Servicio:** `src/modules/ai/commerce-ai.service.ts` (`CommerceAiService`, `computeSkuDemandForecast`, `buildStructuredProductCopy`, `AI_MONTHLY_QUOTA_BY_PLAN`).
- **APIs:** `/api/stores/[storeSlug]/ai` (`GET`, `POST`) y `/api/s/[storeSlug]/recommendations` (`GET`).
- **UI OBSIDIAN:** `src/modules/ai/ui/merchant-ai-suite.tsx` + `/stores/[storeSlug]/ai`, `/ai/copywriter`, `/ai/forecast`.
