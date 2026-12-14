CREATE TABLE IF NOT EXISTS "store_payment_configs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "provider" varchar(32) NOT NULL,
  "is_enabled" boolean NOT NULL DEFAULT false,
  "mode" varchar(16) NOT NULL DEFAULT 'SANDBOX',
  "display_name" varchar(120) NOT NULL,
  "public_key" varchar(255),
  "instructions" text NOT NULL DEFAULT '',
  "sort_order" integer NOT NULL DEFAULT 0,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_payment_configs_store_provider_uq" ON "store_payment_configs" ("store_id", "provider");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_payment_configs_store_idx" ON "store_payment_configs" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_shipping_methods" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "code" varchar(48) NOT NULL,
  "name" varchar(120) NOT NULL,
  "description" varchar(240) NOT NULL DEFAULT '',
  "method_type" varchar(24) NOT NULL DEFAULT 'STANDARD',
  "flat_rate_minor" integer NOT NULL DEFAULT 0,
  "free_over_minor" integer,
  "estimated_min_days" integer NOT NULL DEFAULT 2,
  "estimated_max_days" integer NOT NULL DEFAULT 5,
  "is_active" boolean NOT NULL DEFAULT true,
  "sort_order" integer NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_shipping_methods_store_code_uq" ON "store_shipping_methods" ("store_id", "code");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_shipping_methods_store_sort_idx" ON "store_shipping_methods" ("store_id", "sort_order");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_customers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "email" varchar(255) NOT NULL,
  "full_name" varchar(160) NOT NULL,
  "phone" varchar(48),
  "password_hash" text,
  "default_shipping_address" jsonb,
  "orders_count" integer NOT NULL DEFAULT 0,
  "total_spent_minor" integer NOT NULL DEFAULT 0,
  "last_order_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_customers_store_email_uq" ON "store_customers" ("store_id", "email");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_customers_store_spent_idx" ON "store_customers" ("store_id", "total_spent_minor");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_customer_sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "customer_id" uuid NOT NULL REFERENCES "store_customers"("id") ON DELETE CASCADE,
  "token_hash" varchar(64) NOT NULL UNIQUE,
  "expires_at" timestamp with time zone NOT NULL,
  "revoked_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_customer_sessions_customer_idx" ON "store_customer_sessions" ("customer_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_customer_sessions_store_idx" ON "store_customer_sessions" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_orders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "customer_id" uuid NOT NULL REFERENCES "store_customers"("id") ON DELETE RESTRICT,
  "order_number" varchar(32) NOT NULL,
  "lookup_token" varchar(64) NOT NULL,
  "idempotency_key" varchar(96) NOT NULL,
  "status" varchar(24) NOT NULL DEFAULT 'AWAITING_PAYMENT',
  "payment_status" varchar(24) NOT NULL DEFAULT 'PENDING',
  "fulfillment_status" varchar(24) NOT NULL DEFAULT 'UNFULFILLED',
  "currency_code" varchar(3) NOT NULL REFERENCES "currencies"("code"),
  "subtotal_minor" integer NOT NULL,
  "net_minor" integer NOT NULL,
  "tax_minor" integer NOT NULL DEFAULT 0,
  "tax_rate_bps" integer NOT NULL DEFAULT 0,
  "tax_label" varchar(32) NOT NULL DEFAULT 'IVA',
  "tax_inclusive" boolean NOT NULL DEFAULT true,
  "shipping_minor" integer NOT NULL DEFAULT 0,
  "platform_fee_minor" integer NOT NULL DEFAULT 0,
  "total_minor" integer NOT NULL,
  "requires_shipping" boolean NOT NULL DEFAULT true,
  "shipping_method_code" varchar(48),
  "shipping_method_name" varchar(120),
  "shipping_address" jsonb,
  "buyer_email" varchar(255) NOT NULL,
  "buyer_name" varchar(160) NOT NULL,
  "buyer_phone" varchar(48),
  "buyer_notes" varchar(400),
  "payment_provider" varchar(32) NOT NULL,
  "payment_reference" varchar(120),
  "payment_instructions" text,
  "tracking_company" varchar(80),
  "tracking_number" varchar(120),
  "stock_deducted" boolean NOT NULL DEFAULT true,
  "stock_restored" boolean NOT NULL DEFAULT false,
  "paid_at" timestamp with time zone,
  "shipped_at" timestamp with time zone,
  "delivered_at" timestamp with time zone,
  "cancelled_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_orders_store_number_uq" ON "store_orders" ("store_id", "order_number");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_orders_store_idempotency_uq" ON "store_orders" ("store_id", "idempotency_key");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_orders_store_status_created_idx" ON "store_orders" ("store_id", "status", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_orders_customer_created_idx" ON "store_orders" ("customer_id", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_order_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "order_id" uuid NOT NULL REFERENCES "store_orders"("id") ON DELETE CASCADE,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "product_id" uuid REFERENCES "catalog_products"("id") ON DELETE SET NULL,
  "variant_id" uuid REFERENCES "catalog_product_variants"("id") ON DELETE SET NULL,
  "product_title" varchar(180) NOT NULL,
  "variant_title" varchar(180) NOT NULL,
  "sku" varchar(80) NOT NULL,
  "product_kind" varchar(16) NOT NULL DEFAULT 'PHYSICAL',
  "image_url" text,
  "digital_delivery_url" text,
  "unit_price_minor" integer NOT NULL,
  "quantity" integer NOT NULL,
  "line_total_minor" integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_order_items_order_idx" ON "store_order_items" ("order_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_order_items_store_idx" ON "store_order_items" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_order_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "order_id" uuid NOT NULL REFERENCES "store_orders"("id") ON DELETE CASCADE,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "actor_type" varchar(24) NOT NULL,
  "title" varchar(160) NOT NULL,
  "detail" text NOT NULL DEFAULT '',
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_order_events_order_created_idx" ON "store_order_events" ("order_id", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "store_payment_webhook_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "provider" varchar(32) NOT NULL,
  "provider_event_id" varchar(128) NOT NULL,
  "order_id" uuid REFERENCES "store_orders"("id") ON DELETE SET NULL,
  "processed_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "store_payment_webhooks_provider_event_uq" ON "store_payment_webhook_events" ("store_id", "provider", "provider_event_id");
