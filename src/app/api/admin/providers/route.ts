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

const updateGlobalProviderSchema = z.object({
  providerCode: z.string().trim().min(2).max(48),
  mode: z.enum(["SANDBOX", "LIVE"]),
  status: z.enum(["OPERATIONAL", "DEGRADED", "DISABLED"]),
});

export async function PATCH(request: Request) {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = updateGlobalProviderSchema.parse(await request.json());
    const providers = await new GlobalThemesAndProvidersService(
      db,
    ).updateGlobalProvider({
      actorUserId: session.user.id,
      ...body,
    });
    return NextResponse.json({ providers });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
