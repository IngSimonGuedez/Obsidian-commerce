import { NextResponse } from "next/server";
import { readBuyerSessionTokenFromCookies } from "@/modules/customers/buyer-auth";
import { CustomersService } from "@/modules/customers/customers.service";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function GET(
  _request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const rawSessionToken = await readBuyerSessionTokenFromCookies(storeSlug);
    const db = await getRuntimeDb();
    const buyer = await new CustomersService(db).resolveBuyerSession({
      storeSlug,
      rawSessionToken,
    });
    return NextResponse.json({ buyer });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
