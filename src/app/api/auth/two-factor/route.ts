import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { TwoFactorService } from "@/modules/identity/two-factor.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { DomainError } from "@/shared/domain/errors";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("BEGIN_SETUP") }),
  z.object({
    action: z.literal("CONFIRM_ENABLE"),
    code: z.string().trim().min(6).max(20),
  }),
  z.object({
    action: z.literal("VERIFY"),
    code: z.string().trim().min(6).max(20),
  }),
  z.object({
    action: z.literal("DISABLE"),
    code: z.string().trim().min(6).max(20),
  }),
]);

export async function GET() {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const status = await new TwoFactorService(db).getStatus(session.user.id);
    return NextResponse.json({ status });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      throw new DomainError("UNAUTHORIZED", "Inicia sesión para continuar.", 401);
    }

    const body = actionSchema.parse(await request.json());
    const svc = new TwoFactorService(db);

    switch (body.action) {
      case "BEGIN_SETUP": {
        const setup = await svc.beginSetup(session.user.id);
        return NextResponse.json({ setup });
      }
      case "CONFIRM_ENABLE": {
        const status = await svc.confirmEnable(session.user.id, body.code);
        return NextResponse.json({ status });
      }
      case "VERIFY": {
        const result = await svc.verifyCode(session.user.id, body.code);
        return NextResponse.json({ result });
      }
      case "DISABLE": {
        const status = await svc.disable(session.user.id, body.code);
        return NextResponse.json({ status });
      }
    }
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
