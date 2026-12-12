import { NextResponse } from "next/server";
import { AccountSecurityService } from "@/modules/identity/account.service";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { profileUpdateSchema } from "@/modules/merchant-admin/api-contracts";

/** `#091` — Reads the caller's personal profile. */
export async function GET() {
  try {
    const { db, session } = await requireApiSession();
    const profile = await new AccountSecurityService(db).getProfile(session.user.id);
    return NextResponse.json({ profile });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#091` — Updates name, phone, and preferred panel locale. */
export async function PATCH(request: Request) {
  try {
    const { db, session } = await requireApiSession();
    const body = profileUpdateSchema.parse(await request.json());
    const profile = await new AccountSecurityService(db).updateProfile(session.user.id, body);
    return NextResponse.json({ profile });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
