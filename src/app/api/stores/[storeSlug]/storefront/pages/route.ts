import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { upsertStorefrontPageSchema } from "@/modules/storefront/api-contracts";
import { StorefrontService } from "@/modules/storefront/storefront.service";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `#059` Lists all storefront informational & legal pages for the merchant. */
export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const workspace = await new StorefrontService(db).getMerchantEditorWorkspace({
      actorUserId: session.user.id,
      storeSlug,
    });
    return NextResponse.json({ pages: workspace.pages });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#059` Creates or updates an informational/legal page for this store. */
export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const body = upsertStorefrontPageSchema.parse(await request.json());

    const page = await new StorefrontService(db).upsertPage({
      actorUserId: session.user.id,
      storeSlug,
      ...body,
    });

    try {
      revalidatePath(`/s/${storeSlug}/pages/${page.slug}`);
    } catch {
      // Ignore outside Next cache context
    }

    return NextResponse.json({ page }, { status: body.id ? 200 : 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
