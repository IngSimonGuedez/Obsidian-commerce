import { NextResponse } from "next/server";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { checkoutQuoteRequestSchema } from "@/modules/orders-checkout/api-contracts";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function POST(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const body = checkoutQuoteRequestSchema.parse(await request.json());
    const db = await getRuntimeDb();
    const quote = await new OrdersCheckoutService(db).quotePublicCart({
      storeSlug,
      items: body.items,
      shippingMethodCode: body.shippingMethodCode,
    });
    return NextResponse.json(quote);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
