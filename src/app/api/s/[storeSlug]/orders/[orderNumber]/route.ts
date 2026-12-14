import { NextResponse } from "next/server";
import { readBuyerSessionTokenFromCookies } from "@/modules/customers/buyer-auth";
import { CustomersService } from "@/modules/customers/customers.service";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function GET(
  request: Request,
  context: { params: Promise<{ storeSlug: string; orderNumber: string }> },
) {
  try {
    const { storeSlug, orderNumber } = await context.params;
    const url = new URL(request.url);
    const lookupToken = url.searchParams.get("token");
    const verifyEmail = url.searchParams.get("email");

    const db = await getRuntimeDb();
    const rawBuyerToken = await readBuyerSessionTokenFromCookies(storeSlug);
    const buyer = await new CustomersService(db).resolveBuyerSession({
      storeSlug,
      rawSessionToken: rawBuyerToken,
    });

    const order = await new OrdersCheckoutService(db).getPublicOrderTracking({
      storeSlug,
      orderNumber,
      lookupToken,
      verifyEmail,
      authenticatedCustomerId: buyer?.id ?? null,
    });

    return NextResponse.json({ order });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
