import { NextResponse } from "next/server";
import { buildOpenApi31Spec } from "@/modules/multichannel/multichannel-public-api.service";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const storeSlug = url.searchParams.get("store") ?? undefined;
  return NextResponse.json(buildOpenApi31Spec(storeSlug));
}
