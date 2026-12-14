import { NextResponse } from "next/server";
import {
  MerchantAnalyticsService,
  type AnalyticsWindowRange,
} from "@/modules/analytics/merchant-analytics.service";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const VALID_RANGES = new Set<AnalyticsWindowRange>([
  "7d",
  "30d",
  "90d",
  "month",
]);

export async function GET(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const url = new URL(request.url);
    const rawRange = (url.searchParams.get("range") ?? "30d") as AnalyticsWindowRange;
    const range: AnalyticsWindowRange = VALID_RANGES.has(rawRange)
      ? rawRange
      : "30d";

    const exported = await new MerchantAnalyticsService(db).exportSalesReportCsv({
      actorUserId: session.user.id,
      storeSlug,
      range,
    });

    return new NextResponse(exported.csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${exported.filename}"`,
      },
    });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
