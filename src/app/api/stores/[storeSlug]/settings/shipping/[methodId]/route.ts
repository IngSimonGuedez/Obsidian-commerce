import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ storeSlug: string; methodId: string }> },
) {
  try {
    const { storeSlug, methodId } = await context.params;
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const data = await new OrdersCheckoutService(db).deleteShippingMethod({
      actorUserId: session.user.id,
      storeSlug,
      methodId,
    });
    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
