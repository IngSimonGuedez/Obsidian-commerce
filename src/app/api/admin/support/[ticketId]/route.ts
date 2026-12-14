import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { superadminTicketUpdateSchema } from "@/modules/superadmin/api-contracts";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

export async function POST(
  request: Request,
  context: { params: Promise<{ ticketId: string }> },
) {
  try {
    const { ticketId } = await context.params;
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = superadminTicketUpdateSchema.parse(await request.json());
    const tickets = await new SuperadminService(db).replyAndUpdateSupportTicket(
      {
        actorUserId: session.user.id,
        ticketId,
        replyBody: body.replyBody,
        nextStatus: body.nextStatus,
        nextPriority: body.nextPriority,
      },
    );

    return NextResponse.json({ tickets });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
