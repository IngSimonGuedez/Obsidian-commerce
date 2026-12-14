import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { merchantOrderTransitionSchema } from "@/modules/orders-checkout/api-contracts";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

async function requireAuthenticatedUserId() {
  const token = await readSessionTokenFromCookies();
  const db = await getRuntimeDb();
  const session = await new AuthService(db).resolveSession(token);
  if (!session) {
    throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
  }
  return { db, userId: session.user.id };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ storeSlug: string; orderId: string }> },
) {
  try {
    const { storeSlug, orderId } = await context.params;
    const { db, userId } = await requireAuthenticatedUserId();
    const detail = await new OrdersCheckoutService(db).getMerchantOrderDetail({
      actorUserId: userId,
      storeSlug,
      orderId,
    });
    return NextResponse.json(detail);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ storeSlug: string; orderId: string }> },
) {
  try {
    const { storeSlug, orderId } = await context.params;
    const { db, userId } = await requireAuthenticatedUserId();
    const body = merchantOrderTransitionSchema.parse(await request.json());

    const updated = await new OrdersCheckoutService(db).transitionMerchantOrder({
      actorUserId: userId,
      storeSlug,
      orderId,
      action: body.action,
      trackingCompany: body.trackingCompany,
      trackingNumber: body.trackingNumber,
      restoreStock: body.restoreStock,
      note: body.note,
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
