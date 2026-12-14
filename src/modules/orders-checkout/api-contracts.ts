import { z } from "zod";

export const cartLineItemSchema = z.object({
  variantId: z.string().uuid("Selecciona una variante válida."),
  quantity: z
    .number()
    .int("La cantidad debe ser entera.")
    .min(1, "Mínimo 1 unidad.")
    .max(99, "Máximo 99 unidades por línea."),
});

export const shippingAddressSchema = z.object({
  addressLine1: z
    .string()
    .trim()
    .min(4, "Ingresa la calle y número de entrega.")
    .max(180),
  addressLine2: z.string().trim().max(120).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Ingresa la ciudad.").max(96),
  region: z.string().trim().min(2, "Ingresa estado, departamento o región.").max(96),
  postalCode: z.string().trim().max(24).optional().or(z.literal("")),
  countryCode: z
    .string()
    .trim()
    .length(2, "Selecciona un código de país ISO de 2 letras.")
    .transform((v) => v.toUpperCase()),
});

export const checkoutQuoteRequestSchema = z.object({
  items: z.array(cartLineItemSchema).min(1, "Tu carrito está vacío.").max(40),
  shippingMethodCode: z.string().trim().max(48).optional().nullable(),
});

export const placeCheckoutOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(96),
  items: z.array(cartLineItemSchema).min(1, "Tu carrito está vacío.").max(40),
  buyerEmail: z
    .string()
    .trim()
    .email("Ingresa un correo electrónico válido.")
    .max(255)
    .transform((v) => v.toLowerCase()),
  buyerName: z
    .string()
    .trim()
    .min(2, "Ingresa tu nombre completo.")
    .max(160),
  buyerPhone: z.string().trim().max(48).optional().or(z.literal("")),
  buyerNotes: z.string().trim().max(400).optional().or(z.literal("")),
  shippingMethodCode: z.string().trim().max(48).optional().nullable(),
  shippingAddress: shippingAddressSchema.optional().nullable(),
  paymentProvider: z.enum(["STRIPE", "MERCADO_PAGO", "MANUAL_TRANSFER"]),
  sandboxOutcome: z
    .enum(["INSTANT_APPROVED", "ASYNC_PENDING", "DECLINED"])
    .optional()
    .default("INSTANT_APPROVED"),
  expectedTotalMinor: z.number().int().min(0).optional(),
});

export const updatePaymentConfigsSchema = z.object({
  configs: z
    .array(
      z.object({
        provider: z.enum(["STRIPE", "MERCADO_PAGO", "MANUAL_TRANSFER"]),
        isEnabled: z.boolean(),
        mode: z.enum(["SANDBOX", "LIVE"]),
        displayName: z.string().trim().min(2).max(120),
        publicKey: z.string().trim().max(255).optional().or(z.literal("")),
        instructions: z.string().trim().max(1000).default(""),
      }),
    )
    .min(1)
    .max(3),
});

export const upsertShippingMethodSchema = z.object({
  id: z.string().uuid().optional(),
  code: z
    .string()
    .trim()
    .min(2)
    .max(48)
    .regex(/^[a-z0-9-]+$/, "El código solo admite minúsculas, números y guiones."),
  name: z.string().trim().min(2, "Ingresa el nombre del método de envío.").max(120),
  description: z.string().trim().max(240).default(""),
  methodType: z.enum(["STANDARD", "EXPRESS", "PICKUP"]),
  flatRateMinor: z.number().int().min(0),
  freeOverMinor: z.number().int().min(0).nullable().optional(),
  estimatedMinDays: z.number().int().min(0).max(60),
  estimatedMaxDays: z.number().int().min(0).max(90),
  isActive: z.boolean().default(true),
});

export const merchantOrderTransitionSchema = z.object({
  action: z.enum([
    "MARK_PAID",
    "START_PROCESSING",
    "MARK_SHIPPED",
    "MARK_DELIVERED",
    "CANCEL_ORDER",
    "REFUND_ORDER",
  ]),
  trackingCompany: z.string().trim().max(80).optional().or(z.literal("")),
  trackingNumber: z.string().trim().max(120).optional().or(z.literal("")),
  restoreStock: z.boolean().optional().default(true),
  note: z.string().trim().max(280).optional().or(z.literal("")),
});

export const paymentWebhookPayloadSchema = z.object({
  provider: z.enum(["STRIPE", "MERCADO_PAGO", "MANUAL_TRANSFER"]),
  providerEventId: z.string().trim().min(4).max(128),
  orderNumber: z.string().trim().min(4).max(32),
  eventType: z.enum(["PAYMENT_SUCCEEDED", "PAYMENT_REFUNDED"]),
  paymentReference: z.string().trim().max(120).optional(),
});

export const buyerRegisterSchema = z.object({
  fullName: z.string().trim().min(2, "Ingresa tu nombre y apellido.").max(160),
  email: z
    .string()
    .trim()
    .email("Ingresa un correo electrónico válido.")
    .max(255)
    .transform((v) => v.toLowerCase()),
  phone: z.string().trim().max(48).optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(128),
});

export const buyerLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Ingresa un correo electrónico válido.")
    .max(255)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Ingresa tu contraseña.").max(128),
});
