import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { TeamRbacService } from "@/modules/tenants/team-rbac.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const acceptInviteSchema = z.object({
  action: z.literal("ACCEPT_INVITE"),
  token: z.string().trim().min(10).max(200),
});

export async function POST(request: Request) {
  try {
    const sessionToken = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(sessionToken);
    if (!session) {
      throw new DomainError(
        "UNAUTHORIZED",
        "Inicia sesión con tu cuenta antes de aceptar una invitación.",
        401,
      );
    }

    const body = acceptInviteSchema.parse(await request.json());
    const result = await new TeamRbacService(db).acceptInvitation(
      session.user.id,
      body.token,
    );
    return NextResponse.json({ result });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
