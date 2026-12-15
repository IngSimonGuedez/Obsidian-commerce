import { NextResponse } from "next/server";
import { z } from "zod";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { AdvancedLogisticsService } from "@/modules/logistics/advanced-logistics.service";
import { getRuntimeDb } from "@/shared/db/runtime";

const requestReturnSchema = z.object({
  orderNumber: z.string().trim().min(3).max(32),
  buyerEmail: z.string().trim().email(),
  reason: z.string().trim().min(5).max(400),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const db = await getRuntimeDb();
    const portal = await new AdvancedLogisticsService(db).getPublicReturnsPortal(
      storeSlug,
    );
    return NextResponse.json({ portal });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const db = await getRuntimeDb();
    const body = requestReturnSchema.parse(await request.json());
    const result = await new AdvancedLogisticsService(db).requestPublicReturn(
      storeSlug,
      body,
    );
    return NextResponse.json({ result });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
