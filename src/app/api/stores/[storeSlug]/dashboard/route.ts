import { NextResponse } from "next/server";
import { MerchantDashboardService } from "@/modules/analytics/merchant-dashboard.service";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import {
  dashboardQuerySchema,
  searchParamsToObject,
} from "@/modules/merchant-admin/api-contracts";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `#028` — Comparative KPIs for the authorized store. */
export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const { range } = dashboardQuerySchema.parse(searchParamsToObject(request.url));

    const snapshot = await new MerchantDashboardService(db).getDashboardSnapshot({
      actorUserId: session.user.id,
      storeSlug,
      range,
    });

    return NextResponse.json(snapshot);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
