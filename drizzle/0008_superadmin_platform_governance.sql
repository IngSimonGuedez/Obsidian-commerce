ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "suspension_reason" text;
--> statement-breakpoint
ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "suspended_at" timestamp with time zone;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "saas_platform_plans" (
  "tier" varchar(24) PRIMARY KEY NOT NULL,
  "code" varchar(8) NOT NULL,
  "name" varchar(80) NOT NULL,
  "tagline" varchar(220) NOT NULL,
  "monthly_usd_minor" integer NOT NULL DEFAULT 0,
  "yearly_monthly_equivalent_usd_minor" integer NOT NULL DEFAULT 0,
  "yearly_total_usd_minor" integer NOT NULL DEFAULT 0,
  "trial_days" integer NOT NULL DEFAULT 14,
  "max_products" integer,
  "max_team_members" integer NOT NULL DEFAULT 1,
  "max_stores_owned" integer NOT NULL DEFAULT 2,
  "custom_domain_allowed" boolean NOT NULL DEFAULT false,
  "is_publicly_listed" boolean NOT NULL DEFAULT true,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "platform_global_settings" (
  "id" varchar(24) PRIMARY KEY DEFAULT 'global' NOT NULL,
  "platform_name" varchar(120) NOT NULL DEFAULT 'OBSIDIAN Commerce',
  "support_email" varchar(255) NOT NULL DEFAULT 'soporte@obsidian.commerce',
  "sales_email" varchar(255) NOT NULL DEFAULT 'ventas@obsidian.commerce',
  "maintenance_mode" boolean NOT NULL DEFAULT false,
  "allow_new_registrations" boolean NOT NULL DEFAULT true,
  "default_trial_days" integer NOT NULL DEFAULT 14,
  "past_due_grace_days" integer NOT NULL DEFAULT 7,
  "max_free_stores_per_owner" integer NOT NULL DEFAULT 2,
  "platform_announcement" varchar(280),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
