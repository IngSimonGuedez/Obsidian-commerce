CREATE TABLE IF NOT EXISTS "multichannel_connections" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "channel_code" varchar(32) NOT NULL,
  "account_handle" varchar(120) NOT NULL DEFAULT '',
  "status" varchar(24) NOT NULL DEFAULT 'CONNECTED',
  "sync_interval_minutes" integer NOT NULL DEFAULT 60,
  "synced_products_count" integer NOT NULL DEFAULT 0,
  "last_sync_summary" varchar(240) NOT NULL DEFAULT '',
  "last_synced_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "multichannel_connections_store_channel_uq" ON "multichannel_connections" ("store_id", "channel_code");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_multi_storefronts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "name" varchar(120) NOT NULL,
  "handle" varchar(64) NOT NULL,
  "locale_code" varchar(16) NOT NULL DEFAULT 'es-419',
  "currency_code" varchar(3) NOT NULL REFERENCES "currencies"("code"),
  "theme_template_id" varchar(48) NOT NULL DEFAULT 'atelier-split',
  "custom_hostname" varchar(190),
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_multi_storefronts_store_handle_uq" ON "store_multi_storefronts" ("store_id", "handle");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_multi_storefronts_store_idx" ON "store_multi_storefronts" ("store_id");
