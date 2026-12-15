CREATE TABLE IF NOT EXISTS "store_custom_domains" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "hostname" varchar(190) NOT NULL UNIQUE,
  "verification_token" varchar(80) NOT NULL,
  "dns_target" varchar(160) NOT NULL DEFAULT 'cname.obsidian.commerce',
  "ssl_status" varchar(24) NOT NULL DEFAULT 'PENDING_DNS',
  "is_primary" boolean NOT NULL DEFAULT false,
  "verified_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_custom_domains_store_idx" ON "store_custom_domains" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_currency_configs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "currency_code" varchar(3) NOT NULL REFERENCES "currencies"("code"),
  "rate_micros" integer NOT NULL DEFAULT 1000000,
  "rounding_mode" varchar(24) NOT NULL DEFAULT 'EXACT',
  "is_enabled" boolean NOT NULL DEFAULT true,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_currency_configs_store_code_uq" ON "store_currency_configs" ("store_id", "currency_code");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_language_configs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "locale_code" varchar(16) NOT NULL,
  "label" varchar(64) NOT NULL,
  "is_default" boolean NOT NULL DEFAULT false,
  "is_published" boolean NOT NULL DEFAULT true,
  "translations_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_language_configs_store_locale_uq" ON "store_language_configs" ("store_id", "locale_code");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_shipping_zones" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "name" varchar(120) NOT NULL,
  "country_codes" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "region_pattern" varchar(160) NOT NULL DEFAULT '*',
  "base_rate_minor" integer NOT NULL DEFAULT 0,
  "free_over_minor" integer,
  "estimated_min_days" integer NOT NULL DEFAULT 2,
  "estimated_max_days" integer NOT NULL DEFAULT 6,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_shipping_zones_store_idx" ON "store_shipping_zones" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_catalog_brands" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "name" varchar(120) NOT NULL,
  "slug" varchar(120) NOT NULL,
  "origin_country" varchar(2) NOT NULL DEFAULT 'CO',
  "story_excerpt" varchar(280) NOT NULL DEFAULT '',
  "is_featured" boolean NOT NULL DEFAULT false,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_catalog_brands_store_slug_uq" ON "store_catalog_brands" ("store_id", "slug");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_media_banners" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "title" varchar(160) NOT NULL,
  "subtitle" varchar(240) NOT NULL DEFAULT '',
  "image_url" text NOT NULL,
  "cta_label" varchar(80) NOT NULL DEFAULT 'Explorar colección',
  "cta_href" varchar(200) NOT NULL DEFAULT '/catalog',
  "placement" varchar(32) NOT NULL DEFAULT 'HERO_PRIMARY',
  "sort_order" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_media_banners_store_sort_idx" ON "store_media_banners" ("store_id", "sort_order");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_seo_settings" (
  "store_id" uuid PRIMARY KEY REFERENCES "stores"("id") ON DELETE CASCADE NOT NULL,
  "product_title_template" varchar(160) NOT NULL DEFAULT '{{product_title}} — {{store_name}}',
  "category_title_template" varchar(160) NOT NULL DEFAULT '{{category_name}} | Catálogo {{store_name}}',
  "canonical_domain_preference" varchar(24) NOT NULL DEFAULT 'CUSTOM_IF_ACTIVE',
  "robots_policy" varchar(40) NOT NULL DEFAULT 'INDEX_FOLLOW',
  "structured_data_enabled" boolean NOT NULL DEFAULT true,
  "twitter_card_style" varchar(32) NOT NULL DEFAULT 'SUMMARY_LARGE_IMAGE',
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_seo_redirects" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "source_path" varchar(240) NOT NULL,
  "target_path" varchar(240) NOT NULL,
  "http_code" smallint NOT NULL DEFAULT 301,
  "hits_count" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_seo_redirects_store_source_uq" ON "store_seo_redirects" ("store_id", "source_path");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_buyer_password_resets" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "customer_id" uuid NOT NULL REFERENCES "store_customers"("id") ON DELETE CASCADE,
  "token_hash" varchar(64) NOT NULL UNIQUE,
  "expires_at" timestamp with time zone NOT NULL,
  "consumed_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_buyer_password_resets_store_idx" ON "store_buyer_password_resets" ("store_id", "customer_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "saas_global_themes" (
  "template_id" varchar(48) PRIMARY KEY NOT NULL,
  "name" varchar(120) NOT NULL,
  "tagline" varchar(240) NOT NULL,
  "ideal_for" varchar(180) NOT NULL,
  "min_plan_tier" varchar(24) NOT NULL DEFAULT 'FREE',
  "preview_image_url" text NOT NULL,
  "accent_hex" varchar(16) NOT NULL DEFAULT '#0787A4',
  "is_active" boolean NOT NULL DEFAULT true,
  "is_featured" boolean NOT NULL DEFAULT false,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "saas_global_providers" (
  "provider_code" varchar(48) PRIMARY KEY NOT NULL,
  "category" varchar(24) NOT NULL,
  "display_name" varchar(140) NOT NULL,
  "region_scope" varchar(80) NOT NULL,
  "mode" varchar(16) NOT NULL DEFAULT 'SANDBOX',
  "status" varchar(24) NOT NULL DEFAULT 'OPERATIONAL',
  "endpoint_hint" varchar(200) NOT NULL,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
