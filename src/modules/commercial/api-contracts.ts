import { z } from "zod";

export const commercialContactSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Ingresa tu nombre y apellido (mínimo 2 caracteres).")
    .max(160, "El nombre no puede superar 160 caracteres."),
  workEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("Ingresa un correo electrónico válido."),
  companyName: z
    .string()
    .trim()
    .min(2, "Indica el nombre de tu marca, estudio o empresa.")
    .max(160, "El nombre comercial no puede superar 160 caracteres."),
  countryCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "Selecciona un país válido.")
    .default("CO"),
  monthlyVolumeBand: z
    .enum(["NEW_LAUNCH", "UP_TO_10K", "10K_TO_100K", "OVER_100K"])
    .default("NEW_LAUNCH"),
  topic: z
    .enum([
      "SALES_INQUIRY",
      "ENTERPRISE_MIGRATION",
      "PARTNERSHIPS",
      "COMPLIANCE_LEGAL",
    ])
    .default("SALES_INQUIRY"),
  message: z
    .string()
    .trim()
    .min(12, "Cuéntanos brevemente tu requerimiento (mínimo 12 caracteres).")
    .max(2400, "El mensaje no puede exceder 2400 caracteres."),
});

export type CommercialContactInput = z.infer<typeof commercialContactSchema>;
