import { z } from "zod";

export const updateUserPlatformRoleSchema = z.object({
  nextRole: z.enum(["USER", "PLATFORM_SUPERADMIN"]),
  reason: z
    .string()
    .trim()
    .min(6, "Indica el motivo administrativo (mínimo 6 caracteres).")
    .max(240),
});

export const storeSuspensionActionSchema = z.object({
  action: z.enum(["SUSPEND", "REACTIVATE"]),
  reason: z
    .string()
    .trim()
    .min(8, "Ingresa un motivo verificable de al menos 8 caracteres.")
    .max(360),
});

export const updatePlatformPlanSchema = z.object({
  name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(4).max(220),
  monthlyUsdMinor: z.number().int().min(0).max(5_000_000),
  yearlyMonthlyEquivalentUsdMinor: z.number().int().min(0).max(5_000_000),
  yearlyTotalUsdMinor: z.number().int().min(0).max(60_000_000),
  trialDays: z.number().int().min(0).max(90),
  maxProducts: z.number().int().min(1).max(1_000_000).nullable(),
  maxTeamMembers: z.number().int().min(1).max(500),
  maxStoresOwned: z.number().int().min(1).max(500),
  customDomainAllowed: z.boolean(),
  isPubliclyListed: z.boolean(),
});

export const superadminTicketUpdateSchema = z.object({
  replyBody: z.string().trim().max(3000).optional().default(""),
  nextStatus: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]),
  nextPriority: z.enum(["NORMAL", "HIGH", "URGENT"]).optional(),
});

export const updateGlobalSettingsSchema = z.object({
  platformName: z.string().trim().min(2).max(120),
  supportEmail: z.string().trim().email(),
  salesEmail: z.string().trim().email(),
  maintenanceMode: z.boolean(),
  allowNewRegistrations: z.boolean(),
  defaultTrialDays: z.number().int().min(0).max(60),
  pastDueGraceDays: z.number().int().min(1).max(30),
  maxFreeStoresPerOwner: z.number().int().min(1).max(20),
  platformAnnouncement: z.string().trim().max(280).nullable().optional(),
});
