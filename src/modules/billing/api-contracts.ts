import { z } from "zod";

export const changePlanSchema = z.object({
  idempotencyKey: z.string().trim().min(6).max(96),
  targetTier: z.enum(["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"]),
  billingInterval: z.enum(["MONTHLY", "YEARLY"]).default("MONTHLY"),
  billingProvider: z
    .enum(["STRIPE_BILLING", "MERCADO_PAGO_SUBSCRIPTIONS"])
    .default("STRIPE_BILLING"),
  startTrial: z.boolean().optional().default(false),
});

export const toggleCancelSubscriptionSchema = z.object({
  cancelAtPeriodEnd: z.boolean(),
});

export const addSaasPaymentMethodSchema = z.object({
  provider: z
    .enum(["STRIPE_BILLING", "MERCADO_PAGO_SUBSCRIPTIONS"])
    .default("STRIPE_BILLING"),
  holderName: z.string().trim().min(2, "Ingresa el titular.").max(160),
  brand: z
    .enum(["Visa", "Mastercard", "Amex", "Mercado Pago"])
    .default("Visa"),
  last4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Ingresa únicamente los últimos 4 dígitos."),
  expMonth: z.number().int().min(1).max(12),
  expYear: z.number().int().min(2026).max(2045),
  setAsDefault: z.boolean().optional().default(true),
});

export const saasBillingWebhookSchema = z.object({
  provider: z.enum(["STRIPE_BILLING", "MERCADO_PAGO_SUBSCRIPTIONS"]),
  providerEventId: z.string().trim().min(4).max(128),
  storeSlug: z.string().trim().min(2).max(63),
  eventType: z.enum([
    "INVOICE_PAYMENT_FAILED",
    "INVOICE_PAYMENT_SUCCEEDED",
    "SUBSCRIPTION_CANCELED",
  ]),
});
