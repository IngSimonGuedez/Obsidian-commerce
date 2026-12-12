import { NextResponse } from "next/server";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { generalSettingsSchema } from "@/modules/merchant-admin/api-contracts";
import { StoreSettingsService } from "@/modules/tenants/store-settings.service";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `#063` — Reads commercial and fiscal settings. */
export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const view = await new StoreSettingsService(db).getSettings({
      actorUserId: session.user.id,
      storeSlug,
    });
    return NextResponse.json(view);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/** `#063` — Updates commercial/fiscal identity (`409` on locked currency, `403` for STAFF). */
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const body = generalSettingsSchema.parse(await request.json());

    const view = await new StoreSettingsService(db).updateGeneralSettings({
      actorUserId: session.user.id,
      storeSlug,
      input: { ...body, contactEmail: body.contactEmail || null },
    });
    return NextResponse.json(view);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
