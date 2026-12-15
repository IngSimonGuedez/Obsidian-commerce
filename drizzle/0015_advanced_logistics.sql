CREATE TABLE IF NOT EXISTS "logistics_carrier_connections" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "carrier_code" varchar(32) NOT NULL,
  "account_reference" varchar(80) NOT NULL DEFAULT '',
  "mode" varchar(16) NOT NULL DEFAULT 'SANDBOX',
  "base_rate_minor" integer NOT NULL DEFAULT 0,
  "per_500g_minor" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "logistics_carrier_connections_store_carrier_uq" ON "logistics_carrier_connections" ("store_id", "carrier_code");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "logistics_shipments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "order_id" uuid REFERENCES "store_orders"("id") ON DELETE SET NULL,
  "direction" varchar(16) NOT NULL DEFAULT 'OUTBOUND',
  "carrier_code" varchar(32) NOT NULL,
  "origin_branch_id" uuid REFERENCES "store_branches"("id") ON DELETE SET NULL,
  "tracking_number" varchar(40) NOT NULL UNIQUE,
  "status" varchar(24) NOT NULL DEFAULT 'LABEL_CREATED',
  "weight_grams" integer NOT NULL DEFAULT 0,
  "length_cm" integer NOT NULL DEFAULT 0,
  "width_cm" integer NOT NULL DEFAULT 0,
  "height_cm" integer NOT NULL DEFAULT 0,
  "billable_weight_grams" integer NOT NULL DEFAULT 0,
  "rate_minor" integer NOT NULL DEFAULT 0,
  "currency_code" varchar(3) NOT NULL REFERENCES "currencies"("code"),
  "recipient_name" varchar(160) NOT NULL DEFAULT '',
  "destination_json" jsonb,
  "return_reason" varchar(400),
  "events_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "logistics_shipments_store_idx" ON "logistics_shipments" ("store_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "logistics_shipments_order_idx" ON "logistics_shipments" ("order_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "logistics_stock_transfers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "from_branch_id" uuid NOT NULL REFERENCES "store_branches"("id") ON DELETE CASCADE,
  "to_branch_id" uuid NOT NULL REFERENCES "store_branches"("id") ON DELETE CASCADE,
  "variant_id" uuid NOT NULL REFERENCES "catalog_product_variants"("id") ON DELETE CASCADE,
  "quantity" integer NOT NULL,
  "created_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "logistics_stock_transfers_store_idx" ON "logistics_stock_transfers" ("store_id");
