import { NextResponse } from "next/server";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { paymentWebhookPayloadSchema } from "@/modules/orders-checkout/api-contracts";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function POST(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const body = paymentWebhookPayloadSchema.parse(await request.json());
    const db = await getRuntimeDb();
    const result = await new OrdersCheckoutService(db).processPaymentWebhook({
      storeSlug,
      provider: body.provider,
      providerEventId: body.providerEventId,
      orderNumber: body.orderNumber,
      eventType: body.eventType,
      paymentReference: body.paymentReference,
    });
    return NextResponse.json(result);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
