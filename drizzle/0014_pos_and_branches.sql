CREATE TABLE IF NOT EXISTS "store_branches" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "name" varchar(120) NOT NULL,
  "code" varchar(32) NOT NULL,
  "address" text NOT NULL DEFAULT '',
  "city" varchar(96) NOT NULL DEFAULT '',
  "country_code" varchar(2) NOT NULL DEFAULT 'CO',
  "is_default" boolean NOT NULL DEFAULT false,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_branches_store_code_uq" ON "store_branches" ("store_id", "code");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_branches_store_idx" ON "store_branches" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "branch_variant_stock" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "branch_id" uuid NOT NULL REFERENCES "store_branches"("id") ON DELETE CASCADE,
  "variant_id" uuid NOT NULL REFERENCES "catalog_product_variants"("id") ON DELETE CASCADE,
  "stock_on_hand" integer NOT NULL DEFAULT 0,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "branch_variant_stock_branch_variant_uq" ON "branch_variant_stock" ("branch_id", "variant_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "branch_variant_stock_store_idx" ON "branch_variant_stock" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "pos_cash_registers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "branch_id" uuid NOT NULL REFERENCES "store_branches"("id") ON DELETE CASCADE,
  "opened_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "closed_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "status" varchar(16) NOT NULL DEFAULT 'OPEN',
  "opening_float_minor" integer NOT NULL DEFAULT 0,
  "expected_cash_minor" integer NOT NULL DEFAULT 0,
  "counted_cash_minor" integer,
  "discrepancy_minor" integer,
  "notes" text NOT NULL DEFAULT '',
  "opened_at" timestamp with time zone NOT NULL DEFAULT now(),
  "closed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pos_cash_registers_store_branch_idx" ON "pos_cash_registers" ("store_id", "branch_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "pos_sales" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "branch_id" uuid NOT NULL REFERENCES "store_branches"("id") ON DELETE CASCADE,
  "register_id" uuid NOT NULL REFERENCES "pos_cash_registers"("id") ON DELETE CASCADE,
  "receipt_number" varchar(32) NOT NULL,
  "cashier_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "payment_method" varchar(24) NOT NULL DEFAULT 'CASH',
  "currency_code" varchar(3) NOT NULL REFERENCES "currencies"("code"),
  "items_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "subtotal_minor" integer NOT NULL DEFAULT 0,
  "total_minor" integer NOT NULL DEFAULT 0,
  "tendered_minor" integer NOT NULL DEFAULT 0,
  "change_minor" integer NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "pos_sales_store_receipt_uq" ON "pos_sales" ("store_id", "receipt_number");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pos_sales_store_idx" ON "pos_sales" ("store_id");
