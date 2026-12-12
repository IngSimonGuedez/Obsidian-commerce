import { NextResponse } from "next/server";
import { adjustInventoryPayloadSchema } from "@/modules/catalog/api-contracts";
import {
  InventoryService,
  type InventoryStockFilter,
} from "@/modules/catalog/inventory.service";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `#037` — Returns current SKU stock levels, alert summary, and recent Kardex log. */
export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const url = new URL(request.url);
    const filter = (url.searchParams.get("filter") ?? "ALL") as InventoryStockFilter;
    const query = url.searchParams.get("q") ?? "";

    const data = await new InventoryService(db).listInventoryForStore({
      actorUserId: session.user.id,
      storeSlug,
      filter,
      query,
    });
    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#037` — Executes a transactional stock adjustment and appends an immutable Kardex entry. */
export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const body = adjustInventoryPayloadSchema.parse(await request.json());

    const movement = await new InventoryService(db).adjustStock({
      actorUserId: session.user.id,
      storeSlug,
      ...body,
    });
    return NextResponse.json({ movement }, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
