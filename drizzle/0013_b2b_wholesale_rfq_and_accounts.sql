CREATE TABLE IF NOT EXISTS "b2b_price_lists" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "name" varchar(120) NOT NULL,
  "code" varchar(48) NOT NULL,
  "discount_basis_points" integer NOT NULL DEFAULT 1500,
  "min_order_amount_minor" integer NOT NULL DEFAULT 0,
  "payment_terms" varchar(24) NOT NULL DEFAULT 'PREPAID',
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "b2b_price_lists_store_code_uq" ON "b2b_price_lists" ("store_id", "code");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "b2b_price_lists_store_idx" ON "b2b_price_lists" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "b2b_volume_tiers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "price_list_id" uuid NOT NULL REFERENCES "b2b_price_lists"("id") ON DELETE CASCADE,
  "variant_id" uuid REFERENCES "catalog_product_variants"("id") ON DELETE CASCADE,
  "min_quantity" integer NOT NULL,
  "unit_price_minor" integer,
  "discount_basis_points" integer NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "b2b_volume_tiers_store_list_idx" ON "b2b_volume_tiers" ("store_id", "price_list_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "b2b_company_accounts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "company_name" varchar(180) NOT NULL,
  "tax_id" varchar(64) NOT NULL,
  "contact_name" varchar(160) NOT NULL,
  "contact_email" varchar(255) NOT NULL,
  "contact_phone" varchar(48),
  "price_list_id" uuid REFERENCES "b2b_price_lists"("id") ON DELETE SET NULL,
  "credit_limit_minor" integer NOT NULL DEFAULT 0,
  "credit_used_minor" integer NOT NULL DEFAULT 0,
  "approval_status" varchar(24) NOT NULL DEFAULT 'PENDING',
  "requires_order_approval" boolean NOT NULL DEFAULT true,
  "order_approval_threshold_minor" integer NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "b2b_company_accounts_store_email_uq" ON "b2b_company_accounts" ("store_id", "contact_email");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "b2b_company_accounts_store_tax_uq" ON "b2b_company_accounts" ("store_id", "tax_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "b2b_rfq_quotes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "quote_number" varchar(32) NOT NULL,
  "company_account_id" uuid REFERENCES "b2b_company_accounts"("id") ON DELETE SET NULL,
  "company_name" varchar(180) NOT NULL,
  "requester_name" varchar(160) NOT NULL,
  "requester_email" varchar(255) NOT NULL,
  "currency_code" varchar(3) NOT NULL REFERENCES "currencies"("code"),
  "status" varchar(24) NOT NULL DEFAULT 'SUBMITTED',
  "payment_terms" varchar(24) NOT NULL DEFAULT 'PREPAID',
  "items_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "retail_subtotal_minor" integer NOT NULL DEFAULT 0,
  "wholesale_total_minor" integer NOT NULL DEFAULT 0,
  "notes" text NOT NULL DEFAULT '',
  "valid_until" timestamp with time zone,
  "approved_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "b2b_rfq_quotes_store_num_uq" ON "b2b_rfq_quotes" ("store_id", "quote_number");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "b2b_rfq_quotes_store_idx" ON "b2b_rfq_quotes" ("store_id");
