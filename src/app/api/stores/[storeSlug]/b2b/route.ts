import { NextResponse } from "next/server";
import { z } from "zod";
import { B2bWholesaleService } from "@/modules/b2b/b2b-wholesale.service";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_PRICE_LIST"),
    name: z.string().trim().min(2).max(120),
    code: z.string().trim().min(2).max(48),
    discountBasisPoints: z.coerce.number().int().min(0).max(9000),
    minOrderAmountMinor: z.coerce.number().int().min(0),
    paymentTerms: z.enum(["PREPAID", "NET_15", "NET_30", "NET_60"]),
  }),
  z.object({
    action: z.literal("CREATE_VOLUME_TIER"),
    priceListId: z.string().uuid(),
    variantId: z.string().uuid().nullable().optional(),
    minQuantity: z.coerce.number().int().min(2).max(1_000_000),
    unitPriceMinor: z.coerce.number().int().min(0).nullable().optional(),
    discountBasisPoints: z.coerce.number().int().min(0).max(9500).optional(),
  }),
  z.object({
    action: z.literal("UPSERT_COMPANY"),
    companyId: z.string().uuid().optional(),
    companyName: z.string().trim().min(2).max(180).optional(),
    taxId: z.string().trim().min(3).max(64).optional(),
    contactName: z.string().trim().min(2).max(160).optional(),
    contactEmail: z.string().trim().email().optional(),
    priceListId: z.string().uuid().nullable().optional(),
    creditLimitMinor: z.coerce.number().int().min(0),
    approvalStatus: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]),
    requiresOrderApproval: z.boolean().optional(),
    orderApprovalThresholdMinor: z.coerce.number().int().min(0).optional(),
  }),
  z.object({
    action: z.literal("QUOTE_RFQ"),
    quoteId: z.string().uuid(),
    wholesaleTotalMinor: z.coerce.number().int().min(0),
    notes: z.string().trim().max(1000).optional(),
  }),
  z.object({
    action: z.literal("DECIDE_RFQ"),
    quoteId: z.string().uuid(),
    decision: z.enum(["APPROVE", "REJECT"]),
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

    const workspace = await new B2bWholesaleService(db).getMerchantWorkspace(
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
    const svc = new B2bWholesaleService(db);

    switch (body.action) {
      case "CREATE_PRICE_LIST":
        await svc.createPriceList(session.user.id, storeSlug, body);
        break;
      case "CREATE_VOLUME_TIER":
        await svc.createVolumeTier(session.user.id, storeSlug, body);
        break;
      case "UPSERT_COMPANY":
        await svc.upsertCompanyByMerchant(session.user.id, storeSlug, body);
        break;
      case "QUOTE_RFQ":
        await svc.quoteCustomWholesaleTotal(
          session.user.id,
          storeSlug,
          body.quoteId,
          body.wholesaleTotalMinor,
          body.notes,
        );
        break;
      case "DECIDE_RFQ":
        await svc.decideRfqApproval(
          session.user.id,
          storeSlug,
          body.quoteId,
          body.decision,
        );
        break;
    }

    const workspace = await svc.getMerchantWorkspace(session.user.id, storeSlug);
    return NextResponse.json({ workspace });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
