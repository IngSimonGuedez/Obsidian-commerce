import { NextResponse } from "next/server";
import { saasBillingWebhookSchema } from "@/modules/billing/api-contracts";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function POST(request: Request) {
  try {
    const body = saasBillingWebhookSchema.parse(await request.json());
    const db = await getRuntimeDb();
    const result = await new BillingSaasService(db).processRecurringWebhook(
      body,
    );
    return NextResponse.json(result);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
