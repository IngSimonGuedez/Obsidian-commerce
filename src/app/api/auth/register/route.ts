import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  attachSessionCookie,
  extractClientIp,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Ingresa tu nombre completo."),
  email: z.string().trim().email("Ingresa un correo electrónico válido."),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(128, "La contraseña no puede superar 128 caracteres."),
});

export async function POST(request: Request) {
  try {
    const body = registerSchema.parse(await request.json());
    const db = await getRuntimeDb();
    const auth = new AuthService(db);

    const result = await auth.register({
      fullName: body.fullName,
      email: body.email,
      password: body.password,
      ipAddress: extractClientIp(request),
      userAgent: request.headers.get("user-agent") ?? undefined,
    });

    const isDev = process.env.NODE_ENV !== "production";
    const response = NextResponse.json(
      {
        user: result.user,
        nextPath: result.nextPath,
        ...(isDev
          ? {
              devVerificationUrl: `/auth/verify-email?token=${encodeURIComponent(
                result.verificationToken,
              )}`,
            }
          : {}),
      },
      { status: 201 },
    );

    return attachSessionCookie(response, result.sessionToken);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
