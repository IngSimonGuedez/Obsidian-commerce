CREATE TABLE IF NOT EXISTS "saas_subscriptions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "plan_tier" varchar(24) NOT NULL DEFAULT 'FREE',
  "billing_interval" varchar(16) NOT NULL DEFAULT 'MONTHLY',
  "status" varchar(24) NOT NULL DEFAULT 'ACTIVE',
  "billing_provider" varchar(36) NOT NULL DEFAULT 'STRIPE_BILLING',
  "price_usd_minor" integer NOT NULL DEFAULT 0,
  "trial_used" boolean NOT NULL DEFAULT false,
  "trial_ends_at" timestamp with time zone,
  "current_period_start" timestamp with time zone NOT NULL DEFAULT now(),
  "current_period_end" timestamp with time zone NOT NULL,
  "grace_period_ends_at" timestamp with time zone,
  "cancel_at_period_end" boolean NOT NULL DEFAULT false,
  "last_idempotency_key" varchar(96),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "saas_subscriptions_store_uq" ON "saas_subscriptions" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "saas_payment_methods" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "provider" varchar(36) NOT NULL DEFAULT 'STRIPE_BILLING',
  "brand" varchar(32) NOT NULL,
  "last4" varchar(4) NOT NULL,
  "exp_month" integer NOT NULL,
  "exp_year" integer NOT NULL,
  "holder_name" varchar(160) NOT NULL,
  "provider_token" varchar(160) NOT NULL,
  "is_default" boolean NOT NULL DEFAULT false,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "saas_payment_methods_store_idx" ON "saas_payment_methods" ("store_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "saas_billing_invoices" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "invoice_number" varchar(40) NOT NULL UNIQUE,
  "plan_tier" varchar(24) NOT NULL,
  "billing_interval" varchar(16) NOT NULL,
  "amount_minor" integer NOT NULL,
  "currency_code" varchar(3) NOT NULL DEFAULT 'USD',
  "status" varchar(20) NOT NULL DEFAULT 'PAID',
  "billing_provider" varchar(36) NOT NULL,
  "payment_method_label" varchar(96) NOT NULL,
  "description" varchar(220) NOT NULL,
  "period_start" timestamp with time zone NOT NULL,
  "period_end" timestamp with time zone NOT NULL,
  "paid_at" timestamp with time zone,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "saas_billing_invoices_store_created_idx" ON "saas_billing_invoices" ("store_id", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "saas_billing_webhook_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "provider" varchar(36) NOT NULL,
  "provider_event_id" varchar(128) NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "processed_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "saas_billing_webhooks_provider_event_uq" ON "saas_billing_webhook_events" ("provider", "provider_event_id");
