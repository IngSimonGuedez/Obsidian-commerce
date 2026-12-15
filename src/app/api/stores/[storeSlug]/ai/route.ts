import { NextResponse } from "next/server";
import { z } from "zod";
import { CommerceAiService } from "@/modules/ai/commerce-ai.service";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("GENERATE_CONTENT"),
    productId: z.string().uuid().nullable().optional(),
    productTitle: z.string().trim().max(180).optional(),
    categoryHint: z.string().trim().max(120).optional(),
    kind: z.enum(["PRODUCT_COPY", "VISUAL_BRIEF", "SEO_META"]),
    tone: z.enum(["EDITORIAL", "CONVERSATIONAL", "TECHNICAL", "LUXURY"]),
    locale: z.enum(["es-419", "es-ES", "pt-BR", "en-US"]),
  }),
  z.object({
    action: z.literal("APPLY_GENERATION"),
    generationId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("UPSERT_RECOMMENDATION"),
    sourceProductId: z.string().uuid(),
    targetProductId: z.string().uuid(),
    strategy: z.enum(["CROSS_SELL", "UPSELL", "COMPLEMENTARY"]),
    priority: z.coerce.number().int().min(1).max(100).optional(),
  }),
  z.object({
    action: z.literal("DELETE_RECOMMENDATION"),
    ruleId: z.string().uuid(),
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

    const workspace = await new CommerceAiService(db).getWorkspace(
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
    const svc = new CommerceAiService(db);
    let extra: Record<string, unknown> = {};

    switch (body.action) {
      case "GENERATE_CONTENT": {
        const generation = await svc.generateProductContent(
          session.user.id,
          storeSlug,
          body,
        );
        extra = { generation };
        break;
      }
      case "APPLY_GENERATION":
        await svc.applyGenerationToProduct(
          session.user.id,
          storeSlug,
          body.generationId,
        );
        break;
      case "UPSERT_RECOMMENDATION":
        await svc.upsertRecommendationRule(session.user.id, storeSlug, body);
        break;
      case "DELETE_RECOMMENDATION":
        await svc.deleteRecommendationRule(
          session.user.id,
          storeSlug,
          body.ruleId,
        );
        break;
    }

    const workspace = await svc.getWorkspace(session.user.id, storeSlug);
    return NextResponse.json({ workspace, ...extra });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
