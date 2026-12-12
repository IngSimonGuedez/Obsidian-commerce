import { NextResponse } from "next/server";
import { InventoryService } from "@/modules/catalog/inventory.service";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";

type RouteParams = {
  params: Promise<{ storeSlug: string; variantId: string }>;
};

/** `#037` — Lists the immutable Kardex movement ledger for a single variant. */
export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug, variantId } = await params;
    const movements = await new InventoryService(db).listMovementsForVariant({
      actorUserId: session.user.id,
      storeSlug,
      variantId,
    });
    return NextResponse.json({ movements });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
