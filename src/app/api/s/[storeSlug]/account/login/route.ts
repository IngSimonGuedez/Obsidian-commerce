import { NextResponse } from "next/server";
import { attachBuyerSessionCookie } from "@/modules/customers/buyer-auth";
import { CustomersService } from "@/modules/customers/customers.service";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { buyerLoginSchema } from "@/modules/orders-checkout/api-contracts";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function POST(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const body = buyerLoginSchema.parse(await request.json());
    const db = await getRuntimeDb();
    const { buyer, rawSessionToken } = await new CustomersService(
      db,
    ).loginBuyer({
      storeSlug,
      email: body.email,
      password: body.password,
    });

    const response = NextResponse.json({ buyer });
    return attachBuyerSessionCookie(response, storeSlug, rawSessionToken);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
