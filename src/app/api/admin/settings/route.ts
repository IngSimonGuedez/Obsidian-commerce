import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { updateGlobalSettingsSchema } from "@/modules/superadmin/api-contracts";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

export async function PATCH(request: Request) {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = updateGlobalSettingsSchema.parse(await request.json());
    const settings = await new SuperadminService(db).updateGlobalSettings({
      actorUserId: session.user.id,
      ...body,
    });

    return NextResponse.json({ settings });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
