import { NextResponse } from "next/server";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { taxSettingsSchema } from "@/modules/merchant-admin/api-contracts";
import { StoreSettingsService } from "@/modules/tenants/store-settings.service";

type RouteParams = { params: Promise<{ storeSlug: string }> };

/** `#067` — Reads jurisdictional tax configuration. */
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

/** `#067` — Updates tax label, basis points, and inclusion mode. */
export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const body = taxSettingsSchema.parse(await request.json());

    const view = await new StoreSettingsService(db).updateTaxSettings({
      actorUserId: session.user.id,
      storeSlug,
      input: body,
    });
    return NextResponse.json(view);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
