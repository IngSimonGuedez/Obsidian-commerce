import { NextResponse } from "next/server";
import { z } from "zod";
import { saveProductPayloadSchema } from "@/modules/catalog/api-contracts";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";

const patchStatusSchema = z.object({
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]),
});

type RouteParams = {
  params: Promise<{ storeSlug: string; productId: string }>;
};

/** `#033` — Loads full product detail including images and variants. */
export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug, productId } = await params;
    const product = await new CatalogService(db).getProductDetail({
      actorUserId: session.user.id,
      storeSlug,
      productId,
    });
    return NextResponse.json({ product });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#033` — Transactionally updates product fields, images, and variant combinations. */
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug, productId } = await params;
    const body = saveProductPayloadSchema.parse(await request.json());

    const product = await new CatalogService(db).updateProduct({
      actorUserId: session.user.id,
      storeSlug,
      productId,
      ...body,
    });
    return NextResponse.json({ product });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#031` — Fast status switch (`ACTIVE` <-> `DRAFT` / `ARCHIVED`) directly from the catalog ledger. */
export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug, productId } = await params;
    const { status } = patchStatusSchema.parse(await request.json());

    const result = await new CatalogService(db).updateProductStatus({
      actorUserId: session.user.id,
      storeSlug,
      productId,
      status,
    });
    return NextResponse.json(result);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#031`/`#033` — Deletes product or archives when historical orders exist (`CB-01`). */
export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug, productId } = await params;
    const result = await new CatalogService(db).deleteOrArchiveProduct({
      actorUserId: session.user.id,
      storeSlug,
      productId,
    });
    return NextResponse.json(result);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
