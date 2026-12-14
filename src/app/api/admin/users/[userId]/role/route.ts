import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { updateUserPlatformRoleSchema } from "@/modules/superadmin/api-contracts";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ userId: string }> },
) {
  try {
    const { userId } = await context.params;
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = updateUserPlatformRoleSchema.parse(await request.json());
    const users = await new SuperadminService(db).updateUserPlatformRole({
      actorUserId: session.user.id,
      targetUserId: userId,
      nextRole: body.nextRole,
      reason: body.reason,
    });

    return NextResponse.json({ users });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
