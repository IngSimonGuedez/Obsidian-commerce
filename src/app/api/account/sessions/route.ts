import { NextResponse } from "next/server";
import { AccountSecurityService } from "@/modules/identity/account.service";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { sessionRevocationSchema } from "@/modules/merchant-admin/api-contracts";

/** `#092` — Lists active sessions (hashes never leave the server). */
export async function GET() {
  try {
    const { db, session, rawSessionToken } = await requireApiSession();
    const sessions = await new AccountSecurityService(db).listActiveSessions({
      actorUserId: session.user.id,
      currentSessionToken: rawSessionToken,
    });
    return NextResponse.json({ sessions });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#092` — Revokes one remote session or all remote sessions (`CB-02`). */
export async function DELETE(request: Request) {
  try {
    const { db, session, rawSessionToken } = await requireApiSession();
    const body = sessionRevocationSchema.parse(await request.json());
    const service = new AccountSecurityService(db);

    if (body.scope === "single") {
      await service.revokeSession({
        actorUserId: session.user.id,
        sessionId: body.sessionId,
        currentSessionToken: rawSessionToken,
      });
      return NextResponse.json({ revokedCount: 1 });
    }

    const result = await service.revokeAllOtherSessions({
      actorUserId: session.user.id,
      currentSessionToken: rawSessionToken,
    });
    return NextResponse.json(result);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
