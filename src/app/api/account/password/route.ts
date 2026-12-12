import { NextResponse } from "next/server";
import { AccountSecurityService } from "@/modules/identity/account.service";
import { requireApiSession } from "@/modules/identity/request-context";
import { passwordRotationRateLimiter } from "@/modules/identity/rate-limiter";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { passwordChangeSchema } from "@/modules/merchant-admin/api-contracts";

/** `#092` — Rotates the password and revokes every remote session except the current one. */
export async function POST(request: Request) {
  try {
    const { db, session, rawSessionToken } = await requireApiSession();
    const rateKey = `password-rotation:${session.user.id}`;
    passwordRotationRateLimiter.consume(rateKey);

    const body = passwordChangeSchema.parse(await request.json());
    const result = await new AccountSecurityService(db).changePassword({
      actorUserId: session.user.id,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
      currentSessionToken: rawSessionToken,
    });

    passwordRotationRateLimiter.reset(rateKey);
    return NextResponse.json(result);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
