ALTER TABLE "store_customers" ADD COLUMN IF NOT EXISTS "loyalty_points_balance" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "store_customers" ADD COLUMN IF NOT EXISTS "saved_addresses" jsonb NOT NULL DEFAULT '[]'::jsonb;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_coupons" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "code" varchar(40) NOT NULL,
  "description" varchar(220) NOT NULL DEFAULT '',
  "discount_type" varchar(20) NOT NULL DEFAULT 'PERCENTAGE',
  "discount_value" integer NOT NULL,
  "min_order_minor" integer NOT NULL DEFAULT 0,
  "max_uses" integer,
  "used_count" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "expires_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_coupons_store_code_uq" ON "store_coupons" ("store_id", "code");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_promotions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "name" varchar(140) NOT NULL,
  "rule_type" varchar(36) NOT NULL DEFAULT 'MIN_SUBTOTAL_PERCENT',
  "threshold_value" integer NOT NULL DEFAULT 0,
  "reward_value" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_promotions_store_idx" ON "store_promotions" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_abandoned_carts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "buyer_email" varchar(255) NOT NULL,
  "buyer_name" varchar(160) NOT NULL,
  "items_count" integer NOT NULL DEFAULT 1,
  "cart_value_minor" integer NOT NULL DEFAULT 0,
  "recovery_status" varchar(24) NOT NULL DEFAULT 'OPEN',
  "reminder_sent_at" timestamp with time zone,
  "last_activity_at" timestamp with time zone NOT NULL DEFAULT now(),
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_abandoned_carts_store_idx" ON "store_abandoned_carts" ("store_id", "last_activity_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_campaigns" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "name" varchar(160) NOT NULL,
  "target_segment" varchar(32) NOT NULL DEFAULT 'ALL_CUSTOMERS',
  "subject" varchar(200) NOT NULL,
  "body_preview" text NOT NULL DEFAULT '',
  "status" varchar(20) NOT NULL DEFAULT 'DRAFT',
  "recipients_count" integer NOT NULL DEFAULT 0,
  "sent_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_campaigns_store_idx" ON "store_campaigns" ("store_id", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_loyalty_configs" (
  "store_id" uuid PRIMARY KEY REFERENCES "stores"("id") ON DELETE CASCADE NOT NULL,
  "is_enabled" boolean NOT NULL DEFAULT true,
  "points_per_unit" integer NOT NULL DEFAULT 1,
  "unit_amount_minor" integer NOT NULL DEFAULT 100,
  "redemption_points_step" integer NOT NULL DEFAULT 100,
  "redemption_discount_minor" integer NOT NULL DEFAULT 500,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_product_reviews" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "catalog_products"("id") ON DELETE CASCADE,
  "customer_name" varchar(160) NOT NULL,
  "customer_email" varchar(255) NOT NULL,
  "rating" smallint NOT NULL,
  "title" varchar(160) NOT NULL,
  "body" text NOT NULL,
  "verified_purchase" boolean NOT NULL DEFAULT false,
  "status" varchar(20) NOT NULL DEFAULT 'PENDING',
  "merchant_reply" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_product_reviews_store_status_idx" ON "store_product_reviews" ("store_id", "status", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_return_requests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "order_id" uuid NOT NULL REFERENCES "store_orders"("id") ON DELETE CASCADE,
  "return_number" varchar(32) NOT NULL,
  "buyer_email" varchar(255) NOT NULL,
  "reason" varchar(280) NOT NULL,
  "refund_amount_minor" integer NOT NULL,
  "restock_items" boolean NOT NULL DEFAULT true,
  "status" varchar(28) NOT NULL DEFAULT 'REQUESTED',
  "resolution_note" text,
  "resolved_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_return_requests_store_number_uq" ON "store_return_requests" ("store_id", "return_number");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "saas_platform_coupons" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "code" varchar(40) NOT NULL UNIQUE,
  "description" varchar(220) NOT NULL DEFAULT '',
  "discount_type" varchar(20) NOT NULL DEFAULT 'PERCENTAGE',
  "discount_value" integer NOT NULL,
  "applicable_tiers" jsonb NOT NULL DEFAULT '["STARTER","PROFESSIONAL","ENTERPRISE"]'::jsonb,
  "max_redemptions" integer,
  "redeemed_count" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "expires_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
