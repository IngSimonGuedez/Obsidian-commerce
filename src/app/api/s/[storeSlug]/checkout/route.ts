import { NextResponse } from "next/server";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { placeCheckoutOrderSchema } from "@/modules/orders-checkout/api-contracts";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function POST(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const body = placeCheckoutOrderSchema.parse(await request.json());
    const db = await getRuntimeDb();
    const order = await new OrdersCheckoutService(db).placePublicOrder({
      storeSlug,
      idempotencyKey: body.idempotencyKey,
      items: body.items,
      buyerEmail: body.buyerEmail,
      buyerName: body.buyerName,
      buyerPhone: body.buyerPhone,
      buyerNotes: body.buyerNotes,
      shippingMethodCode: body.shippingMethodCode,
      shippingAddress: body.shippingAddress ?? null,
      paymentProvider: body.paymentProvider,
      sandboxOutcome: body.sandboxOutcome,
      expectedTotalMinor: body.expectedTotalMinor,
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
