import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { createSaasPlatformCouponSchema } from "@/modules/marketing/api-contracts";
import { MarketingService } from "@/modules/marketing/marketing.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const toggleSaasCouponSchema = z.object({
  couponId: z.string().uuid(),
  isActive: z.boolean(),
});

export async function POST(request: Request) {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = createSaasPlatformCouponSchema.parse(await request.json());
    const coupons = await new MarketingService(db).createSaasPlatformCoupon({
      actorUserId: session.user.id,
      ...body,
    });
    return NextResponse.json({ coupons }, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = toggleSaasCouponSchema.parse(await request.json());
    const coupons = await new MarketingService(db).toggleSaasPlatformCoupon({
      actorUserId: session.user.id,
      couponId: body.couponId,
      isActive: body.isActive,
    });
    return NextResponse.json({ coupons });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
