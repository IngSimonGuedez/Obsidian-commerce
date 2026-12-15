CREATE TABLE IF NOT EXISTS "ai_content_generations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "product_id" uuid REFERENCES "catalog_products"("id") ON DELETE SET NULL,
  "kind" varchar(24) NOT NULL DEFAULT 'PRODUCT_COPY',
  "tone" varchar(24) NOT NULL DEFAULT 'EDITORIAL',
  "locale" varchar(16) NOT NULL DEFAULT 'es-419',
  "prompt_summary" text NOT NULL DEFAULT '',
  "generated_title" varchar(200) NOT NULL,
  "generated_description" text NOT NULL,
  "generated_visual_prompt" text NOT NULL,
  "highlights_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "applied_at" timestamp with time zone,
  "created_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_content_generations_store_created_idx" ON "ai_content_generations" ("store_id", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ai_recommendation_rules" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "source_product_id" uuid NOT NULL REFERENCES "catalog_products"("id") ON DELETE CASCADE,
  "target_product_id" uuid NOT NULL REFERENCES "catalog_products"("id") ON DELETE CASCADE,
  "strategy" varchar(24) NOT NULL DEFAULT 'CROSS_SELL',
  "priority" integer NOT NULL DEFAULT 1,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "ai_recommendation_rules_store_pair_uq" ON "ai_recommendation_rules" ("store_id", "source_product_id", "target_product_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_recommendation_rules_store_idx" ON "ai_recommendation_rules" ("store_id");
