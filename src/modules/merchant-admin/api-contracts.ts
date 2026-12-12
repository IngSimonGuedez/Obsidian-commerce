import { z } from "zod";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";

const supportedCurrencyCodes = Object.keys(CURRENCY_CATALOG) as [
  CurrencyCode,
  ...CurrencyCode[],
];

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres.`)
    .optional()
    .nullable();

/** `GET /api/stores/[storeSlug]/dashboard?range=` (`#028`). */
export const dashboardQuerySchema = z.object({
  range: z.enum(["today", "7d", "30d", "month"]).default("30d"),
});

/** `GET /api/stores/[storeSlug]/notifications?filter=` (`#029`). */
export const notificationsQuerySchema = z.object({
  filter: z
    .enum(["ALL", "UNREAD", "ORDERS", "INVENTORY", "ACCOUNT", "SYSTEM"])
    .default("ALL"),
});

/** `PATCH /api/stores/[storeSlug]/notifications` (`#029`). */
export const notificationsPatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("mark-read"),
    notificationId: z.string().uuid("Identificador de notificación inválido."),
  }),
  z.object({ action: z.literal("mark-all-read") }),
]);

/** `PUT /api/stores/[storeSlug]/settings/general` (`#063`). */
export const generalSettingsSchema = z.object({
  storeName: z.string().trim().min(2, "El nombre comercial debe tener al menos 2 caracteres.").max(160),
  legalName: optionalText(160),
  taxId: optionalText(64),
  contactEmail: z
    .string()
    .trim()
    .email("Ingresa un correo de contacto válido.")
    .optional()
    .nullable()
    .or(z.literal("")),
  contactPhone: optionalText(48),
  fiscalAddress: optionalText(400),
  city: optionalText(96),
  region: optionalText(96),
  countryCode: z.string().trim().length(2, "Selecciona un país válido."),
  defaultCurrencyCode: z.enum(supportedCurrencyCodes),
  timezone: z.string().trim().min(3, "Selecciona una zona horaria válida."),
});

/** `PUT /api/stores/[storeSlug]/settings/taxes` (`#067`). */
export const taxSettingsSchema = z.object({
  taxLabel: z.string().trim().min(2, "Indica la etiqueta del impuesto (ej. IVA).").max(32),
  taxRateBasisPoints: z
    .number()
    .int("La tasa debe expresarse en puntos básicos enteros.")
    .min(0, "La tasa no puede ser negativa.")
    .max(10000, "La tasa no puede superar el 100%."),
  taxInclusive: z.boolean(),
});

/** `GET /api/stores/[storeSlug]/support/tickets?status=` (`#090`). */
export const ticketListQuerySchema = z.object({
  status: z.enum(["ALL", "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).default("ALL"),
});

/** `POST /api/stores/[storeSlug]/support/tickets` (`#090`). */
export const createTicketSchema = z.object({
  category: z.enum(["BILLING", "TECHNICAL", "TAXES_PAYMENTS", "STOREFRONT"]),
  priority: z.enum(["NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
  subject: z.string().trim().min(4, "Describe el asunto en al menos 4 caracteres.").max(180),
  message: z.string().trim().min(10, "Detalla tu solicitud en al menos 10 caracteres.").max(5000),
});

/** `POST /api/stores/[storeSlug]/support/tickets/[ticketId]/messages` (`#090`). */
export const ticketReplySchema = z.object({
  message: z.string().trim().min(2, "Escribe un mensaje antes de enviarlo.").max(5000),
});

/** `PATCH /api/account/profile` (`#091`). */
export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Tu nombre debe tener al menos 2 caracteres.").max(160),
  phone: optionalText(40),
  preferredLocale: z.enum(["es-419", "es-ES", "pt-BR", "en-US"]),
});

/** `POST /api/account/password` (`#092`). */
export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Ingresa tu contraseña actual."),
    newPassword: z.string().min(8, "La nueva contraseña debe tener al menos 8 caracteres.").max(200),
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: "La nueva contraseña debe ser distinta de la actual.",
    path: ["newPassword"],
  });

/** `DELETE /api/account/sessions` (`#092`). */
export const sessionRevocationSchema = z.discriminatedUnion("scope", [
  z.object({
    scope: z.literal("single"),
    sessionId: z.string().uuid("Identificador de sesión inválido."),
  }),
  z.object({ scope: z.literal("others") }),
]);

/**
 * Converts `URLSearchParams` into a plain object for Zod query parsing.
 */
export function searchParamsToObject(url: string): Record<string, string> {
  return Object.fromEntries(new URL(url).searchParams.entries());
}
