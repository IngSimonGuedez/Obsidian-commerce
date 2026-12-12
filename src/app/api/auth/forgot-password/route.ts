import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import { passwordRecoveryRateLimiter } from "@/modules/identity/rate-limiter";
import {
  extractClientIp,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

const forgotSchema = z.object({
  email: z.string().trim().email("Ingresa un correo electrónico válido."),
});

export async function POST(request: Request) {
  try {
    const body = forgotSchema.parse(await request.json());
    const ip = extractClientIp(request);
    passwordRecoveryRateLimiter.consume(`${ip}:${body.email.toLowerCase()}`);

    const db = await getRuntimeDb();
    const auth = new AuthService(db);
    const result = await auth.requestPasswordReset(body.email);
    const isDev = process.env.NODE_ENV !== "production";

    return NextResponse.json({
      accepted: true,
      message:
        "Si el correo coincide con una cuenta activa, enviaremos un enlace de restablecimiento válido por 60 minutos.",
      ...(isDev && result.resetToken
        ? {
            devResetUrl: `/auth/reset-password?token=${encodeURIComponent(
              result.resetToken,
            )}`,
          }
        : {}),
    });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
