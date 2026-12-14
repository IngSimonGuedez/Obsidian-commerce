import { NextResponse } from "next/server";
import { CustomersService } from "@/modules/customers/customers.service";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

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
    const rawSegment = url.searchParams.get("segment") ?? "all";
    const segment = (
      ["all", "registered", "guest", "repeat"].includes(rawSegment)
        ? rawSegment
        : "all"
    ) as "all" | "registered" | "guest" | "repeat";
    const search = url.searchParams.get("q") ?? "";

    const data = await new CustomersService(db).listCustomersForMerchant({
      actorUserId: session.user.id,
      storeSlug,
      segment,
      search,
    });

    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
