import { NextResponse } from "next/server";
import { CommerceAiService } from "@/modules/ai/commerce-ai.service";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function GET(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const url = new URL(request.url);
    const productSlug = url.searchParams.get("productSlug");
    const db = await getRuntimeDb();
    const recommendations = await new CommerceAiService(
      db,
    ).getPublicRecommendations(storeSlug, productSlug);
    return NextResponse.json({ recommendations });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
