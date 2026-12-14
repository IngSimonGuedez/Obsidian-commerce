import { NextResponse } from "next/server";
import { z } from "zod";
import { CatalogCsvService } from "@/modules/catalog/catalog-csv.service";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const importCatalogCsvSchema = z.object({
  filename: z.string().trim().min(1).max(180).optional(),
  csvContent: z.string().min(5),
  duplicateStrategy: z
    .enum(["REJECT_DUPLICATES", "SKIP_EXISTING"])
    .default("REJECT_DUPLICATES"),
});

export async function GET(
  _request: Request,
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

    const exported = await new CatalogCsvService(db).exportStoreCatalogCsv({
      actorUserId: session.user.id,
      storeSlug,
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

export async function POST(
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

    const body = importCatalogCsvSchema.parse(await request.json());
    const svc = new CatalogCsvService(db);
    const result = await svc.importStoreCatalogCsv({
      actorUserId: session.user.id,
      storeSlug,
      filename: body.filename,
      csvContent: body.csvContent,
      duplicateStrategy: body.duplicateStrategy,
    });
    const workspace = await svc.getImportExportWorkspace({
      actorUserId: session.user.id,
      storeSlug,
    });

    return NextResponse.json({ ...result, workspace }, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
