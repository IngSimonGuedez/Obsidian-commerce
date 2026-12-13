CREATE TABLE IF NOT EXISTS "storefront_themes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "draft_config" jsonb NOT NULL,
  "published_config" jsonb NOT NULL,
  "has_unpublished_changes" boolean NOT NULL DEFAULT false,
  "published_at" timestamp with time zone,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "storefront_themes_store_uq" ON "storefront_themes" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "storefront_pages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "slug" varchar(100) NOT NULL,
  "title" varchar(180) NOT NULL,
  "body_markdown" text NOT NULL DEFAULT '',
  "is_published" boolean NOT NULL DEFAULT true,
  "is_system_legal" boolean NOT NULL DEFAULT false,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "storefront_pages_store_slug_uq" ON "storefront_pages" ("store_id", "slug");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "storefront_pages_store_idx" ON "storefront_pages" ("store_id");
