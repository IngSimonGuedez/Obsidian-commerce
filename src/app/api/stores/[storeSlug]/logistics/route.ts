import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { AdvancedLogisticsService } from "@/modules/logistics/advanced-logistics.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const carrierCodes = [
  "SERVIENTREGA",
  "COORDINADORA",
  "CHILEXPRESS",
  "ESTAFETA",
  "OLVA",
  "CORREIOS",
  "DHL_EXPRESS",
  "FEDEX",
] as const;

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CONNECT_CARRIER"),
    carrierCode: z.enum(carrierCodes),
    accountReference: z.string().trim().min(2).max(80),
    mode: z.enum(["SANDBOX", "LIVE"]),
    baseRateMinor: z.coerce.number().int().min(0),
    per500gMinor: z.coerce.number().int().min(0),
    isActive: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("CREATE_LABEL"),
    orderId: z.string().uuid(),
    carrierCode: z.enum(carrierCodes),
    originBranchId: z.string().uuid().nullable().optional(),
    weightGrams: z.coerce.number().int().min(1).max(500_000),
    lengthCm: z.coerce.number().int().min(0).max(500),
    widthCm: z.coerce.number().int().min(0).max(500),
    heightCm: z.coerce.number().int().min(0).max(500),
  }),
  z.object({
    action: z.literal("ADVANCE_TRACKING"),
    shipmentId: z.string().uuid(),
    nextStatus: z.enum([
      "LABEL_CREATED",
      "IN_TRANSIT",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "EXCEPTION",
    ]),
    note: z.string().trim().max(240).optional(),
  }),
  z.object({
    action: z.literal("TRANSFER_STOCK"),
    fromBranchId: z.string().uuid(),
    toBranchId: z.string().uuid(),
    variantId: z.string().uuid(),
    quantity: z.coerce.number().int().min(1).max(1_000_000),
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

    const workspace = await new AdvancedLogisticsService(db).getWorkspace(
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
    const svc = new AdvancedLogisticsService(db);
    let extra: Record<string, unknown> = {};

    switch (body.action) {
      case "CONNECT_CARRIER":
        await svc.connectCarrier(session.user.id, storeSlug, body);
        break;
      case "CREATE_LABEL":
        extra = await svc.createShipmentLabel(session.user.id, storeSlug, body);
        break;
      case "ADVANCE_TRACKING":
        await svc.advanceTracking(session.user.id, storeSlug, body);
        break;
      case "TRANSFER_STOCK":
        await svc.transferWarehouseStock(session.user.id, storeSlug, body);
        break;
    }

    const workspace = await svc.getWorkspace(session.user.id, storeSlug);
    return NextResponse.json({ workspace, ...extra });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
