import { NextResponse } from "next/server";
import { categoryPayloadSchema } from "@/modules/catalog/api-contracts";
import { CategoryService } from "@/modules/catalog/category.service";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `#034` — Lists hierarchical product categories for the authorized store. */
export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const categories = await new CategoryService(db).listForStore({
      actorUserId: session.user.id,
      storeSlug,
    });
    return NextResponse.json({ categories });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#034` — Creates a new category inside the authorized store. */
export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const body = categoryPayloadSchema.parse(await request.json());

    const category = await new CategoryService(db).createCategory({
      actorUserId: session.user.id,
      storeSlug,
      ...body,
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
