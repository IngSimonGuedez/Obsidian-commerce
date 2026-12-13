import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { publishStorefrontActionSchema } from "@/modules/storefront/api-contracts";
import { StorefrontService } from "@/modules/storefront/storefront.service";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `RF-01` Publishes `draft_config` -> `published_config` or discards draft changes. */
export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const body = publishStorefrontActionSchema.parse(
      await request.json().catch(() => ({})),
    );

    const themeState = await new StorefrontService(db).publishOrDiscardDraft({
      actorUserId: session.user.id,
      storeSlug,
      action: body.action,
    });

    try {
      revalidatePath(`/s/${storeSlug}`, "layout");
    } catch {
      // Ignore outside Next request cache context (e.g. unit tests)
    }

    return NextResponse.json({ themeState });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
