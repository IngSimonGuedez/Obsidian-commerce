import { NextResponse } from "next/server";
import { categoryPayloadSchema } from "@/modules/catalog/api-contracts";
import { CategoryService } from "@/modules/catalog/category.service";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";

type RouteParams = {
  params: Promise<{ storeSlug: string; categoryId: string }>;
};

/** `#034` — Updates category hierarchy or metadata preventing ancestor cycles. */
export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug, categoryId } = await params;
    const body = categoryPayloadSchema.parse(await request.json());

    const category = await new CategoryService(db).updateCategory({
      actorUserId: session.user.id,
      storeSlug,
      categoryId,
      ...body,
    });
    return NextResponse.json({ category });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#034` — Deletes category and unlinks child products safely. */
export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug, categoryId } = await params;
    const result = await new CategoryService(db).deleteCategory({
      actorUserId: session.user.id,
      storeSlug,
      categoryId,
    });
    return NextResponse.json(result);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
