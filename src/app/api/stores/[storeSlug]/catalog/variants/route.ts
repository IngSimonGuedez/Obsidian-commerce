import { NextResponse } from "next/server";
import { quickVariantPatchSchema } from "@/modules/catalog/api-contracts";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `#036` — Lists every variant and SKU across the store's catalog. */
export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const query = new URL(request.url).searchParams.get("q") ?? "";

    const data = await new CatalogService(db).listAllVariantsForStore({
      actorUserId: session.user.id,
      storeSlug,
      query,
    });
    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#036` — Inline edits SKU, price, compare-at price, low-stock threshold, or weight. */
export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const body = quickVariantPatchSchema.parse(await request.json());

    const variant = await new CatalogService(db).updateVariantInline({
      actorUserId: session.user.id,
      storeSlug,
      ...body,
    });
    return NextResponse.json({ variant });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
