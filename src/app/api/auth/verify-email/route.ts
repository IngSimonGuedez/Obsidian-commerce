import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/modules/identity/auth.service";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

const verifySchema = z.object({
  token: z.string().trim().min(10, "El código de verificación no es válido."),
});

export async function POST(request: Request) {
  try {
    const body = verifySchema.parse(await request.json());
    const db = await getRuntimeDb();
    const auth = new AuthService(db);
    const user = await auth.verifyEmail(body.token);

    return NextResponse.json({ verified: true, user });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
