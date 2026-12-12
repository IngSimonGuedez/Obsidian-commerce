import { NextResponse } from "next/server";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import {
  notificationsPatchSchema,
  notificationsQuerySchema,
  searchParamsToObject,
} from "@/modules/merchant-admin/api-contracts";
import { MerchantNotificationService } from "@/modules/platform-ops/notifications.service";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `#029` — Lists store-scoped notifications by filter. */
export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const { filter } = notificationsQuerySchema.parse(searchParamsToObject(request.url));

    const feed = await new MerchantNotificationService(db).listForStore({
      actorUserId: session.user.id,
      storeSlug,
      filter,
    });

    return NextResponse.json(feed);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#029` — Marks one or all notifications as read within the store. */
export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const body = notificationsPatchSchema.parse(await request.json());
    const service = new MerchantNotificationService(db);

    if (body.action === "mark-read") {
      const item = await service.markRead({
        actorUserId: session.user.id,
        storeSlug,
        notificationId: body.notificationId,
      });
      return NextResponse.json({ item });
    }

    const result = await service.markAllRead({
      actorUserId: session.user.id,
      storeSlug,
    });
    return NextResponse.json(result);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
