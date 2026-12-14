import { NextResponse } from "next/server";
import { attachBuyerSessionCookie } from "@/modules/customers/buyer-auth";
import { CustomersService } from "@/modules/customers/customers.service";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { buyerRegisterSchema } from "@/modules/orders-checkout/api-contracts";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function POST(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const body = buyerRegisterSchema.parse(await request.json());
    const db = await getRuntimeDb();
    const { buyer, rawSessionToken } = await new CustomersService(
      db,
    ).registerBuyer({
      storeSlug,
      fullName: body.fullName,
      email: body.email,
      phone: body.phone,
      password: body.password,
    });

    const response = NextResponse.json({ buyer }, { status: 201 });
    return attachBuyerSessionCookie(response, storeSlug, rawSessionToken);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
