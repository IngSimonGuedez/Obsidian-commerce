import { NextResponse } from "next/server";
import { CustomersService } from "@/modules/customers/customers.service";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

export async function GET(
  _request: Request,
  context: { params: Promise<{ storeSlug: string; customerId: string }> },
) {
  try {
    const { storeSlug, customerId } = await context.params;
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const data = await new CustomersService(db).getCustomerDetailForMerchant({
      actorUserId: session.user.id,
      storeSlug,
      customerId,
    });

    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
