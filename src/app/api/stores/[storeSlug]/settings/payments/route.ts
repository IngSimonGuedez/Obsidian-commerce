import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { updatePaymentConfigsSchema } from "@/modules/orders-checkout/api-contracts";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

async function requireUser() {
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
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const { db, userId } = await requireUser();
    const data = await new OrdersCheckoutService(db).getMerchantPaymentSettings({
      actorUserId: userId,
      storeSlug,
    });
    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const { db, userId } = await requireUser();
    const body = updatePaymentConfigsSchema.parse(await request.json());
    const data =
      await new OrdersCheckoutService(db).updateMerchantPaymentSettings({
        actorUserId: userId,
        storeSlug,
        configs: body.configs,
      });
    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
