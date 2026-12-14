import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { SaasFinanceReportsService } from "@/modules/superadmin/saas-finance.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

export async function GET() {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const exported = await new SaasFinanceReportsService(
      db,
    ).exportFinanceReportCsv(session.user.id);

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
