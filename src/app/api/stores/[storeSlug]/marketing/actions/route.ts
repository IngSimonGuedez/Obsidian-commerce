import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import {
  createCampaignSchema,
  createReturnRequestSchema,
  createStoreCouponSchema,
  createStorePromotionSchema,
  moderateReviewSchema,
  resolveReturnRequestSchema,
  toggleActiveFlagSchema,
  updateLoyaltyConfigSchema,
} from "@/modules/marketing/api-contracts";
import { MarketingService } from "@/modules/marketing/marketing.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const marketingActionEnvelopeSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_COUPON"),
    payload: createStoreCouponSchema,
  }),
  z.object({
    action: z.literal("TOGGLE_COUPON"),
    couponId: z.string().uuid(),
    payload: toggleActiveFlagSchema,
  }),
  z.object({
    action: z.literal("CREATE_PROMOTION"),
    payload: createStorePromotionSchema,
  }),
  z.object({
    action: z.literal("TOGGLE_PROMOTION"),
    promotionId: z.string().uuid(),
    payload: toggleActiveFlagSchema,
  }),
  z.object({
    action: z.literal("SEND_CART_REMINDER"),
    cartId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("CREATE_CAMPAIGN"),
    payload: createCampaignSchema,
  }),
  z.object({
    action: z.literal("UPDATE_LOYALTY"),
    payload: updateLoyaltyConfigSchema,
  }),
  z.object({
    action: z.literal("MODERATE_REVIEW"),
    reviewId: z.string().uuid(),
    payload: moderateReviewSchema,
  }),
  z.object({
    action: z.literal("CREATE_RETURN"),
    payload: createReturnRequestSchema,
  }),
  z.object({
    action: z.literal("RESOLVE_RETURN"),
    returnId: z.string().uuid(),
    payload: resolveReturnRequestSchema,
  }),
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const svc = new MarketingService(db);
    const actorUserId = session.user.id;
    const envelope = marketingActionEnvelopeSchema.parse(await request.json());

    switch (envelope.action) {
      case "CREATE_COUPON":
        return NextResponse.json(
          await svc.createStoreCoupon({
            actorUserId,
            storeSlug,
            ...envelope.payload,
          }),
        );
      case "TOGGLE_COUPON":
        return NextResponse.json(
          await svc.toggleStoreCoupon({
            actorUserId,
            storeSlug,
            couponId: envelope.couponId,
            isActive: envelope.payload.isActive,
          }),
        );
      case "CREATE_PROMOTION":
        return NextResponse.json(
          await svc.createStorePromotion({
            actorUserId,
            storeSlug,
            ...envelope.payload,
          }),
        );
      case "TOGGLE_PROMOTION":
        return NextResponse.json(
          await svc.toggleStorePromotion({
            actorUserId,
            storeSlug,
            promotionId: envelope.promotionId,
            isActive: envelope.payload.isActive,
          }),
        );
      case "SEND_CART_REMINDER":
        return NextResponse.json(
          await svc.sendAbandonedCartReminder({
            actorUserId,
            storeSlug,
            cartId: envelope.cartId,
          }),
        );
      case "CREATE_CAMPAIGN":
        return NextResponse.json(
          await svc.createCampaign({
            actorUserId,
            storeSlug,
            ...envelope.payload,
          }),
        );
      case "UPDATE_LOYALTY":
        return NextResponse.json(
          await svc.updateLoyaltyConfig({
            actorUserId,
            storeSlug,
            ...envelope.payload,
          }),
        );
      case "MODERATE_REVIEW":
        return NextResponse.json(
          await svc.moderateProductReview({
            actorUserId,
            storeSlug,
            reviewId: envelope.reviewId,
            status: envelope.payload.status,
            merchantReply: envelope.payload.merchantReply,
          }),
        );
      case "CREATE_RETURN":
        return NextResponse.json(
          await svc.createReturnRequest({
            actorUserId,
            storeSlug,
            ...envelope.payload,
          }),
        );
      case "RESOLVE_RETURN":
        return NextResponse.json(
          await svc.resolveReturnRequest({
            actorUserId,
            storeSlug,
            returnId: envelope.returnId,
            decision: envelope.payload.decision,
            resolutionNote: envelope.payload.resolutionNote,
          }),
        );
    }
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
