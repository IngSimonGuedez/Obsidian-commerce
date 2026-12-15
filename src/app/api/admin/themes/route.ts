import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { GlobalThemesAndProvidersService } from "@/modules/superadmin/global-themes-providers.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const updateGlobalThemeSchema = z.object({
  templateId: z.string().trim().min(2).max(48),
  minPlanTier: z.enum(["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"]),
  isActive: z.boolean(),
  isFeatured: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = updateGlobalThemeSchema.parse(await request.json());
    const themes = await new GlobalThemesAndProvidersService(
      db,
    ).updateGlobalTheme({
      actorUserId: session.user.id,
      ...body,
    });
    return NextResponse.json({ themes });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
