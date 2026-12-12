import { NextResponse } from "next/server";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { ticketReplySchema } from "@/modules/merchant-admin/api-contracts";
import { SupportTicketService } from "@/modules/platform-ops/support-tickets.service";

type RouteParams = { params: Promise<{ storeSlug: string; ticketId: string }> };

/** `#090` — Reads a ticket thread owned by the store. */
export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug, ticketId } = await params;
    const thread = await new SupportTicketService(db).getTicketThread({
      actorUserId: session.user.id,
      storeSlug,
      ticketId,
    });
    return NextResponse.json(thread);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#090` — Appends a merchant reply to the ticket thread. */
export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug, ticketId } = await params;
    const { message } = ticketReplySchema.parse(await request.json());

    const thread = await new SupportTicketService(db).replyToTicket({
      actorUserId: session.user.id,
      storeSlug,
      ticketId,
      message,
    });
    return NextResponse.json(thread, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
