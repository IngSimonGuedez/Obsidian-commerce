import { NextResponse } from "next/server";
import { z } from "zod";
import { B2bWholesaleService } from "@/modules/b2b/b2b-wholesale.service";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

const publicActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("APPLY_COMPANY"),
    companyName: z.string().trim().min(2).max(180),
    taxId: z.string().trim().min(3).max(64),
    contactName: z.string().trim().min(2).max(160),
    contactEmail: z.string().trim().email(),
    contactPhone: z.string().trim().max(48).optional(),
  }),
  z.object({
    action: z.literal("SUBMIT_RFQ"),
    companyName: z.string().trim().min(2).max(180),
    requesterName: z.string().trim().min(2).max(160),
    requesterEmail: z.string().trim().email(),
    notes: z.string().trim().max(1000).optional(),
    lines: z
      .array(
        z.object({
          variantId: z.string().uuid(),
          quantity: z.coerce.number().int().min(1).max(100_000),
        }),
      )
      .min(1),
  }),
]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const db = await getRuntimeDb();
    const portal = await new B2bWholesaleService(db).getPublicWholesalePortal(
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
    const body = publicActionSchema.parse(await request.json());
    const svc = new B2bWholesaleService(db);

    if (body.action === "APPLY_COMPANY") {
      const result = await svc.registerPublicCompanyApplication(storeSlug, body);
      return NextResponse.json({ result });
    }

    const quote = await svc.submitRfqQuote(storeSlug, body);
    return NextResponse.json({ quote });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
