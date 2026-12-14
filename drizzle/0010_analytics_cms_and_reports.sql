CREATE TABLE IF NOT EXISTS "saas_cms_entries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "entry_type" varchar(24) NOT NULL DEFAULT 'BLOG_POST',
  "slug" varchar(160) NOT NULL UNIQUE,
  "title" varchar(200) NOT NULL,
  "excerpt" varchar(360) NOT NULL,
  "body_markdown" text NOT NULL,
  "category" varchar(80) NOT NULL,
  "author_name" varchar(120) NOT NULL,
  "reading_minutes" integer NOT NULL DEFAULT 5,
  "company_name" varchar(140),
  "country_code" varchar(2),
  "headline_metric" varchar(120),
  "quote_author_role" varchar(140),
  "cover_image_url" text,
  "is_featured" boolean NOT NULL DEFAULT false,
  "status" varchar(20) NOT NULL DEFAULT 'DRAFT',
  "published_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "saas_cms_entries_type_status_idx" ON "saas_cms_entries" ("entry_type", "status", "published_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "catalog_import_jobs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "actor_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "filename" varchar(180) NOT NULL,
  "duplicate_strategy" varchar(24) NOT NULL DEFAULT 'REJECT_DUPLICATES',
  "total_rows" integer NOT NULL DEFAULT 0,
  "imported_count" integer NOT NULL DEFAULT 0,
  "skipped_count" integer NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "catalog_import_jobs_store_created_idx" ON "catalog_import_jobs" ("store_id", "created_at");
