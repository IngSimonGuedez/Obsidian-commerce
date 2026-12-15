import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { PosBranchesService } from "@/modules/pos/pos-branches.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_BRANCH"),
    name: z.string().trim().min(2).max(120),
    code: z.string().trim().min(2).max(32),
    address: z.string().trim().max(240).optional(),
    city: z.string().trim().max(96).optional(),
    countryCode: z.string().trim().length(2).optional(),
    isDefault: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("SYNC_BRANCH_STOCK"),
    branchId: z.string().uuid(),
    variantId: z.string().uuid(),
    stockOnHand: z.coerce.number().int().min(0).max(1_000_000),
  }),
  z.object({
    action: z.literal("OPEN_REGISTER"),
    branchId: z.string().uuid(),
    openingFloatMinor: z.coerce.number().int().min(0),
    notes: z.string().trim().max(400).optional(),
  }),
  z.object({
    action: z.literal("RECORD_SALE"),
    branchId: z.string().uuid(),
    paymentMethod: z.enum(["CASH", "CARD_TERMINAL", "TRANSFER_QR"]),
    tenderedMinor: z.coerce.number().int().min(0),
    lines: z
      .array(
        z.object({
          variantId: z.string().uuid(),
          quantity: z.coerce.number().int().min(1).max(10000),
        }),
      )
      .min(1),
  }),
  z.object({
    action: z.literal("CLOSE_REGISTER"),
    registerId: z.string().uuid(),
    countedCashMinor: z.coerce.number().int().min(0),
    notes: z.string().trim().max(400).optional(),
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

    const workspace = await new PosBranchesService(db).getWorkspace(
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
    const svc = new PosBranchesService(db);
    let extra: Record<string, unknown> = {};

    switch (body.action) {
      case "CREATE_BRANCH":
        extra = await svc.createBranch(session.user.id, storeSlug, body);
        break;
      case "SYNC_BRANCH_STOCK":
        await svc.setBranchVariantStock(session.user.id, storeSlug, body);
        break;
      case "OPEN_REGISTER":
        extra = await svc.openCashRegister(session.user.id, storeSlug, body);
        break;
      case "RECORD_SALE":
        extra = await svc.recordPosSale(session.user.id, storeSlug, body);
        break;
      case "CLOSE_REGISTER":
        extra = await svc.closeCashRegister(session.user.id, storeSlug, body);
        break;
    }

    const workspace = await svc.getWorkspace(session.user.id, storeSlug);
    return NextResponse.json({ workspace, ...extra });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
