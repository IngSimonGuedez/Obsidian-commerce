CREATE TABLE IF NOT EXISTS "commercial_leads" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "reference_code" varchar(32) NOT NULL UNIQUE,
  "full_name" varchar(160) NOT NULL,
  "work_email" varchar(255) NOT NULL,
  "company_name" varchar(160) NOT NULL,
  "country_code" varchar(2) NOT NULL DEFAULT 'CO',
  "monthly_volume_band" varchar(48) NOT NULL DEFAULT 'NEW_LAUNCH',
  "topic" varchar(36) NOT NULL DEFAULT 'SALES_INQUIRY',
  "message" text NOT NULL,
  "requester_fingerprint" varchar(128) NOT NULL,
  "status" varchar(24) NOT NULL DEFAULT 'NEW',
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "commercial_leads_fingerprint_created_idx" ON "commercial_leads" ("requester_fingerprint", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "commercial_leads_email_created_idx" ON "commercial_leads" ("work_email", "created_at");
