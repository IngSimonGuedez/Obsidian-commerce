import { NextResponse } from "next/server";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { MultichannelPublicApiService } from "@/modules/multichannel/multichannel-public-api.service";
import { getRuntimeDb } from "@/shared/db/runtime";

function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("bearer ")) return null;
  return header.slice(7).trim();
}

export async function GET(request: Request) {
  try {
    const db = await getRuntimeDb();
    const data = await new MultichannelPublicApiService(
      db,
    ).listPublicApiCatalog(extractBearerToken(request));
    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
