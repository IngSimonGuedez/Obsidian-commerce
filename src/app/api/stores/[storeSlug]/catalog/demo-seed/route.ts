import { NextResponse } from "next/server";
import { seedDemoCatalogForStore } from "@/modules/catalog/catalog-demo-seeder";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/**
 * `#031` — Populates 20 realistic curated physical + digital catalog products,
 * hierarchical categories, variants, and studio PNG images for live exploration.
 */
export async function POST(_request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;

    const result = await seedDemoCatalogForStore({
      db,
      actorUserId: session.user.id,
      storeSlug,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
