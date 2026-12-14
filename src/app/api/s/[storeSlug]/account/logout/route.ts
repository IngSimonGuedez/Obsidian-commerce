import { NextResponse } from "next/server";
import {
  clearBuyerSessionCookie,
  readBuyerSessionTokenFromCookies,
} from "@/modules/customers/buyer-auth";
import { CustomersService } from "@/modules/customers/customers.service";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function POST(
  _request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const rawSessionToken = await readBuyerSessionTokenFromCookies(storeSlug);
    const db = await getRuntimeDb();
    await new CustomersService(db).logoutBuyer({
      storeSlug,
      rawSessionToken,
    });

    const response = NextResponse.json({ ok: true });
    return clearBuyerSessionCookie(response, storeSlug);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
