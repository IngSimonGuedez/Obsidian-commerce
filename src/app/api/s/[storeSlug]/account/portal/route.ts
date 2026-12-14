import { NextResponse } from "next/server";
import { readBuyerSessionTokenFromCookies } from "@/modules/customers/buyer-auth";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import {
  updateBuyerProfileSchema,
  upsertBuyerAddressSchema,
} from "@/modules/marketing/api-contracts";
import { MarketingService } from "@/modules/marketing/marketing.service";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const rawSessionToken = await readBuyerSessionTokenFromCookies(storeSlug);
    const body = updateBuyerProfileSchema.parse(await request.json());
    const db = await getRuntimeDb();

    const portal = await new MarketingService(db).updateBuyerProfile({
      storeSlug,
      rawSessionToken,
      fullName: body.fullName,
      phone: body.phone,
    });
    return NextResponse.json(portal);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const rawSessionToken = await readBuyerSessionTokenFromCookies(storeSlug);
    const address = upsertBuyerAddressSchema.parse(await request.json());
    const db = await getRuntimeDb();

    const portal = await new MarketingService(db).upsertBuyerSavedAddress({
      storeSlug,
      rawSessionToken,
      address: {
        ...address,
        isDefault: Boolean(address.isDefault),
      },
    });
    return NextResponse.json(portal);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const rawSessionToken = await readBuyerSessionTokenFromCookies(storeSlug);
    const { searchParams } = new URL(request.url);
    const addressId = searchParams.get("addressId") ?? "";
    const db = await getRuntimeDb();

    const portal = await new MarketingService(db).removeBuyerSavedAddress({
      storeSlug,
      rawSessionToken,
      addressId,
    });
    return NextResponse.json(portal);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
