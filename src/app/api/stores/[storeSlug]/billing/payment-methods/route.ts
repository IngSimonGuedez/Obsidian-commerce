import { NextResponse } from "next/server";
import { addSaasPaymentMethodSchema } from "@/modules/billing/api-contracts";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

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

    const body = addSaasPaymentMethodSchema.parse(await request.json());
    const data = await new BillingSaasService(db).addPaymentMethod({
      actorUserId: session.user.id,
      storeSlug,
      provider: body.provider,
      holderName: body.holderName,
      brand: body.brand,
      last4: body.last4,
      expMonth: body.expMonth,
      expYear: body.expYear,
      setAsDefault: body.setAsDefault,
    });

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
