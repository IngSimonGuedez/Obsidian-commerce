CREATE TABLE IF NOT EXISTS "user_two_factor" (
  "user_id" uuid PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
  "secret_base32" varchar(64) NOT NULL,
  "is_enabled" boolean NOT NULL DEFAULT false,
  "backup_codes_hashes" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "enabled_at" timestamp with time zone,
  "last_verified_at" timestamp with time zone,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_role_permissions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "role" varchar(24) NOT NULL,
  "permissions_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_role_permissions_store_role_uq" ON "store_role_permissions" ("store_id", "role");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_team_invitations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "email" varchar(255) NOT NULL,
  "role" varchar(24) NOT NULL DEFAULT 'STAFF',
  "token_hash" varchar(64) NOT NULL UNIQUE,
  "status" varchar(24) NOT NULL DEFAULT 'PENDING',
  "invited_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "accepted_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_team_invitations_store_idx" ON "store_team_invitations" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "saas_marketplace_apps" (
  "app_slug" varchar(64) PRIMARY KEY,
  "name" varchar(120) NOT NULL,
  "category" varchar(40) NOT NULL,
  "developer" varchar(120) NOT NULL,
  "summary" varchar(320) NOT NULL,
  "scopes" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "approval_status" varchar(24) NOT NULL DEFAULT 'APPROVED',
  "is_featured" boolean NOT NULL DEFAULT false,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_installed_apps" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "app_slug" varchar(64) NOT NULL REFERENCES "saas_marketplace_apps"("app_slug") ON DELETE CASCADE,
  "status" varchar(24) NOT NULL DEFAULT 'ACTIVE',
  "config_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "installed_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "installed_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_installed_apps_store_slug_uq" ON "store_installed_apps" ("store_id", "app_slug");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_api_keys" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "label" varchar(120) NOT NULL,
  "key_prefix" varchar(24) NOT NULL,
  "key_hash" varchar(64) NOT NULL UNIQUE,
  "scopes" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "created_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "last_used_at" timestamp with time zone,
  "revoked_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_api_keys_store_idx" ON "store_api_keys" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_webhooks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "label" varchar(120) NOT NULL,
  "target_url" text NOT NULL,
  "signing_secret" varchar(96) NOT NULL,
  "events" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_webhooks_store_idx" ON "store_webhooks" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_webhook_deliveries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "webhook_id" uuid NOT NULL REFERENCES "store_webhooks"("id") ON DELETE CASCADE,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "event_name" varchar(80) NOT NULL,
  "http_status" integer NOT NULL DEFAULT 200,
  "signature_header" varchar(128) NOT NULL,
  "payload_preview" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "delivered_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_webhook_deliveries_store_idx" ON "store_webhook_deliveries" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "saas_global_announcements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" varchar(160) NOT NULL,
  "body" text NOT NULL,
  "severity" varchar(24) NOT NULL DEFAULT 'INFO',
  "target_audience" varchar(32) NOT NULL DEFAULT 'ALL_MERCHANTS',
  "is_active" boolean NOT NULL DEFAULT true,
  "created_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "saas_security_blocks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "ip_or_cidr" varchar(64) NOT NULL UNIQUE,
  "reason" varchar(240) NOT NULL,
  "severity" varchar(24) NOT NULL DEFAULT 'HIGH',
  "is_active" boolean NOT NULL DEFAULT true,
  "created_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
