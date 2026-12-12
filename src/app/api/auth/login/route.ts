import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import { loginRateLimiter } from "@/modules/identity/rate-limiter";
import {
  attachSessionCookie,
  extractClientIp,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

const loginSchema = z.object({
  email: z.string().trim().email("Ingresa un correo electrónico válido."),
  password: z.string().min(1, "Ingresa tu contraseña."),
});

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await request.json());
    const ip = extractClientIp(request);
    const rateKey = `${ip}:${body.email.toLowerCase()}`;

    loginRateLimiter.consume(rateKey);

    const db = await getRuntimeDb();
    const auth = new AuthService(db);
    const result = await auth.login({
      email: body.email,
      password: body.password,
      ipAddress: ip,
      userAgent: request.headers.get("user-agent") ?? undefined,
    });

    loginRateLimiter.reset(rateKey);

    const response = NextResponse.json({
      user: result.user,
      stores: result.stores,
      nextPath: result.nextPath,
    });

    return attachSessionCookie(response, result.sessionToken);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
