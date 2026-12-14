import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { updatePlatformPlanSchema } from "@/modules/superadmin/api-contracts";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import type { SaasPlanTier } from "@/shared/db/schema";
import { DomainError } from "@/shared/domain/errors";

const VALID_TIERS = new Set(["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"]);

function parseTier(raw: string): SaasPlanTier {
  const upper = raw.toUpperCase();
  if (!VALID_TIERS.has(upper)) {
    throw new DomainError("INVALID_PLAN_TIER", "Nivel de plan inválido.", 400);
  }
  return upper as SaasPlanTier;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ tier: string }> },
) {
  try {
    const { tier } = await context.params;
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = updatePlatformPlanSchema.parse(await request.json());
    const plans = await new SuperadminService(db).updateCommercialPlan({
      actorUserId: session.user.id,
      tier: parseTier(tier),
      ...body,
    });

    return NextResponse.json({ plans });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ tier: string }> },
) {
  try {
    const { tier } = await context.params;
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const svc = new SuperadminService(db);
    await svc.deleteOrRetireCommercialPlan({
      actorUserId: session.user.id,
      tier: parseTier(tier),
    });
    const plans = await svc.listCommercialPlans(session.user.id);
    return NextResponse.json({ plans });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
