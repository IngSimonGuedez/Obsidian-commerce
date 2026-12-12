import { NextResponse } from "next/server";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import {
  createTicketSchema,
  searchParamsToObject,
  ticketListQuerySchema,
} from "@/modules/merchant-admin/api-contracts";
import { SupportTicketService } from "@/modules/platform-ops/support-tickets.service";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `#090` — Lists the store's support tickets. */
export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const { status } = ticketListQuerySchema.parse(searchParamsToObject(request.url));

    const tickets = await new SupportTicketService(db).listTickets({
      actorUserId: session.user.id,
      storeSlug,
      status,
    });
    return NextResponse.json({ tickets });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#090` — Opens a new `OPEN` ticket with its initial message. */
export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const body = createTicketSchema.parse(await request.json());

    const thread = await new SupportTicketService(db).createTicket({
      actorUserId: session.user.id,
      storeSlug,
      ...body,
    });
    return NextResponse.json(thread, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
