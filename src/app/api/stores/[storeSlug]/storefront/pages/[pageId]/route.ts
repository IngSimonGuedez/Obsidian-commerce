import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { StorefrontService } from "@/modules/storefront/storefront.service";

type RouteParams = { params: Promise<{ storeSlug: string; pageId: string }> };

/** `#059` Deletes a custom storefront page (system legal pages are protected). */
export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug, pageId } = await params;

    const result = await new StorefrontService(db).deletePage({
      actorUserId: session.user.id,
      storeSlug,
      pageId,
    });

    try {
      revalidatePath(`/s/${storeSlug}`, "layout");
    } catch {
      // Ignore outside Next cache context
    }

    return NextResponse.json(result);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
