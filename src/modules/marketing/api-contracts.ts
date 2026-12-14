import { z } from "zod";

export const createStoreCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z0-9_-]{3,32}$/,
      "El código debe tener entre 3 y 32 caracteres alfanuméricos.",
    ),
  description: z.string().trim().max(220).optional().default(""),
  discountType: z.enum(["PERCENTAGE", "FIXED_AMOUNT"]),
  discountValue: z.number().int().min(1).max(100_000_000),
  minOrderMinor: z.number().int().min(0).default(0),
  maxUses: z.number().int().min(1).max(1_000_000).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

export const toggleActiveFlagSchema = z.object({
  isActive: z.boolean(),
});

export const createStorePromotionSchema = z.object({
  name: z.string().trim().min(3).max(140),
  ruleType: z.enum([
    "MIN_SUBTOTAL_PERCENT",
    "FREE_SHIPPING_THRESHOLD",
    "VOLUME_QUANTITY_PERCENT",
  ]),
  thresholdValue: z.number().int().min(0),
  rewardValue: z.number().int().min(0),
});

export const createCampaignSchema = z.object({
  name: z.string().trim().min(3).max(160),
  targetSegment: z.enum([
    "ALL_CUSTOMERS",
    "VIP",
    "REPEAT",
    "FIRST_TIME",
    "AT_RISK",
  ]),
  subject: z.string().trim().min(4).max(200),
  bodyPreview: z.string().trim().min(8).max(3000),
  sendNow: z.boolean().optional().default(true),
});

export const updateLoyaltyConfigSchema = z.object({
  isEnabled: z.boolean(),
  pointsPerUnit: z.number().int().min(1).max(100),
  unitAmountMinor: z.number().int().min(1).max(10_000_000),
  redemptionPointsStep: z.number().int().min(10).max(100_000),
  redemptionDiscountMinor: z.number().int().min(1).max(10_000_000),
});

export const moderateReviewSchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "HIDDEN"]),
  merchantReply: z.string().trim().max(1200).nullable().optional(),
});

export const createReturnRequestSchema = z.object({
  orderId: z.string().uuid(),
  reason: z.string().trim().min(6).max(280),
  refundAmountMinor: z.number().int().min(1),
  restockItems: z.boolean().default(true),
});

export const resolveReturnRequestSchema = z.object({
  decision: z.enum(["APPROVE_REFUND", "REJECT"]),
  resolutionNote: z.string().trim().min(4).max(400),
});

export const updateBuyerProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  phone: z.string().trim().max(48).nullable().optional(),
});

export const upsertBuyerAddressSchema = z.object({
  id: z.string().trim().max(64).optional(),
  label: z.string().trim().min(2).max(60),
  recipientName: z.string().trim().min(2).max(160),
  phone: z.string().trim().max(48).optional().default(""),
  addressLine1: z.string().trim().min(4).max(200),
  addressLine2: z.string().trim().max(160).optional().default(""),
  city: z.string().trim().min(2).max(96),
  region: z.string().trim().min(2).max(96),
  postalCode: z.string().trim().max(24).optional().default(""),
  countryCode: z.string().trim().toUpperCase().length(2),
  isDefault: z.boolean().optional().default(false),
});

export const createSaasPlatformCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,32}$/),
  description: z.string().trim().max(220).optional().default(""),
  discountType: z.enum(["PERCENTAGE", "FIXED_USD"]),
  discountValue: z.number().int().min(1).max(5_000_000),
  applicableTiers: z
    .array(z.enum(["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"]))
    .min(1),
  maxRedemptions: z.number().int().min(1).max(1_000_000).nullable().optional(),
});
