import { NextResponse } from "next/server";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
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

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ storeSlug: string; methodId: string }> },
) {
  try {
    const { storeSlug, methodId } = await context.params;
    const { db, userId } = await requireUser();
    const data = await new BillingSaasService(db).setDefaultPaymentMethod({
      actorUserId: userId,
      storeSlug,
      methodId,
    });
    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ storeSlug: string; methodId: string }> },
) {
  try {
    const { storeSlug, methodId } = await context.params;
    const { db, userId } = await requireUser();
    const data = await new BillingSaasService(db).removePaymentMethod({
      actorUserId: userId,
      storeSlug,
      methodId,
    });
    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
