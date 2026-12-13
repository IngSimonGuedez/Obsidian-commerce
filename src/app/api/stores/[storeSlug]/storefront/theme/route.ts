import { NextResponse } from "next/server";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { storefrontThemeConfigSchema } from "@/modules/storefront/api-contracts";
import { StorefrontService } from "@/modules/storefront/storefront.service";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `#056`–`#062` Returns draft + published theme configuration and storefront pages. */
export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const workspace = await new StorefrontService(db).getMerchantEditorWorkspace({
      actorUserId: session.user.id,
      storeSlug,
    });
    return NextResponse.json(workspace);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `RF-01` Saves edits strictly into `draft_config` without modifying live storefront. */
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const config = storefrontThemeConfigSchema.parse(await request.json());

    const themeState = await new StorefrontService(db).saveThemeDraft({
      actorUserId: session.user.id,
      storeSlug,
      config,
    });
    return NextResponse.json({ themeState });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
