import { NextResponse } from "next/server";
import { saveProductPayloadSchema } from "@/modules/catalog/api-contracts";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import type { ProductKind, ProductStatus } from "@/shared/db/schema";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `#031` — Lists filtered store products alongside active plan quota metrics. */
export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const url = new URL(request.url);

    const status = (url.searchParams.get("status") ?? "ALL") as
      | ProductStatus
      | "ALL";
    const kind = (url.searchParams.get("kind") ?? "ALL") as ProductKind | "ALL";
    const categoryId = url.searchParams.get("categoryId") ?? "ALL";
    const query = url.searchParams.get("q") ?? "";

    const data = await new CatalogService(db).listProductsForStore({
      actorUserId: session.user.id,
      storeSlug,
      status,
      kind,
      categoryId,
      query,
    });
    return NextResponse.json(data);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#032` — Creates a physical or digital product with gallery images and variants. */
export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const body = saveProductPayloadSchema.parse(await request.json());

    const product = await new CatalogService(db).createProduct({
      actorUserId: session.user.id,
      storeSlug,
      ...body,
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
