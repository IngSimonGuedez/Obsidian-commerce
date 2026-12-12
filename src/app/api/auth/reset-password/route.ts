import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import {
  clearSessionCookie,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

const resetSchema = z.object({
  token: z.string().trim().min(10, "El enlace de recuperación no es válido."),
  newPassword: z
    .string()
    .min(8, "La nueva contraseña debe tener al menos 8 caracteres.")
    .max(128, "La contraseña no puede superar 128 caracteres."),
});

export async function POST(request: Request) {
  try {
    const body = resetSchema.parse(await request.json());
    const db = await getRuntimeDb();
    const auth = new AuthService(db);

    await auth.resetPassword({
      rawResetToken: body.token,
      newPassword: body.newPassword,
    });

    const response = NextResponse.json({ reset: true });
    return clearSessionCookie(response);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
