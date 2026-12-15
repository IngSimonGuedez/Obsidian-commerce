import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { MultichannelPublicApiService } from "@/modules/multichannel/multichannel-public-api.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";

const channelCodes = [
  "INSTAGRAM_SHOP",
  "FACEBOOK_COMMERCE",
  "GOOGLE_SHOPPING",
  "MERCADO_LIBRE",
  "AMAZON_SELLER",
  "TIKTOK_SHOP",
] as const;

const currencyCodes = Object.keys(CURRENCY_CATALOG) as [
  CurrencyCode,
  ...CurrencyCode[],
];

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CONNECT_CHANNEL"),
    channelCode: z.enum(channelCodes),
    accountHandle: z.string().trim().min(2).max(120),
    status: z.enum(["CONNECTED", "PAUSED", "ERROR"]).optional(),
    syncIntervalMinutes: z.coerce.number().int().min(15).max(1440).optional(),
  }),
  z.object({
    action: z.literal("SYNC_CHANNEL"),
    channelCode: z.enum(channelCodes),
  }),
  z.object({
    action: z.literal("CREATE_STOREFRONT"),
    name: z.string().trim().min(2).max(120),
    handle: z.string().trim().min(2).max(64),
    localeCode: z.enum(["es-419", "es-ES", "pt-BR", "en-US"]),
    currencyCode: z.enum(currencyCodes),
    themeTemplateId: z.string().trim().max(48).optional(),
    customHostname: z.string().trim().max(190).nullable().optional(),
  }),
  z.object({
    action: z.literal("TOGGLE_STOREFRONT"),
    storefrontId: z.string().uuid(),
    isActive: z.boolean(),
  }),
]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const workspace = await new MultichannelPublicApiService(db).getWorkspace(
      session.user.id,
      storeSlug,
    );
    return NextResponse.json({ workspace });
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
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = actionSchema.parse(await request.json());
    const svc = new MultichannelPublicApiService(db);
    let extra: Record<string, unknown> = {};

    switch (body.action) {
      case "CONNECT_CHANNEL":
        await svc.connectChannel(session.user.id, storeSlug, body);
        break;
      case "SYNC_CHANNEL":
        extra = await svc.triggerChannelSync(
          session.user.id,
          storeSlug,
          body.channelCode,
        );
        break;
      case "CREATE_STOREFRONT":
        await svc.createMultiStorefront(session.user.id, storeSlug, body);
        break;
      case "TOGGLE_STOREFRONT":
        await svc.toggleMultiStorefront(
          session.user.id,
          storeSlug,
          body.storefrontId,
          body.isActive,
        );
        break;
    }

    const workspace = await svc.getWorkspace(session.user.id, storeSlug);
    return NextResponse.json({ workspace, ...extra });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
