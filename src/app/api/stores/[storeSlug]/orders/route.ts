import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

async function requireAuthenticatedUserId() {
  const token = await readSessionTokenFromCookies();
  const db = await getRuntimeDb();
  const session = await new AuthService(db).resolveSession(token);
  if (!session) {
    throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
  }
  return { db, userId: session.user.id };
}

export async function GET(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const { db, userId } = await requireAuthenticatedUserId();
    const url = new URL(request.url);
    const rawFilter = url.searchParams.get("filter") ?? "all";
    const filter = (
      ["all", "pending", "shipped", "cancelled", "receipts"].includes(rawFilter)
        ? rawFilter
        : "all"
    ) as "all" | "pending" | "shipped" | "cancelled" | "receipts";
    const search = url.searchParams.get("q") ?? "";

    const data = await new OrdersCheckoutService(db).listOrdersForMerchant({
      actorUserId: userId,
      storeSlug,
      filter,
      search,
    });

    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const { db, userId } = await requireAuthenticatedUserId();
    const result = await new OrdersCheckoutService(db).seedDemoOrdersForStore({
      actorUserId: userId,
      storeSlug,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
