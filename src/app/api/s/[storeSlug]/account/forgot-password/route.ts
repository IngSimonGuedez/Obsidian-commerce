import { NextResponse } from "next/server";
import { z } from "zod";
import { BuyerPasswordRecoveryService } from "@/modules/customers/buyer-password-recovery.service";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

const buyerRecoverySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("REQUEST"),
    email: z.string().trim().email(),
  }),
  z.object({
    action: z.literal("CONFIRM"),
    token: z.string().trim().min(8),
    newPassword: z.string().min(8).max(128),
  }),
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const { storeSlug } = await context.params;
    const db = await getRuntimeDb();
    const svc = new BuyerPasswordRecoveryService(db);
    const body = buyerRecoverySchema.parse(await request.json());

    if (body.action === "REQUEST") {
      const res = await svc.requestBuyerPasswordReset({
        storeSlug,
        email: body.email,
      });
      return NextResponse.json({
        message: res.neutralMessage,
        devToken:
          process.env.NODE_ENV !== "production" ? res.issuedToken : null,
      });
    }

    await svc.confirmBuyerPasswordReset({
      storeSlug,
      rawToken: body.token,
      newPassword: body.newPassword,
    });
    return NextResponse.json({
      message: "Tu contraseña ha sido actualizada. Ya puedes iniciar sesión.",
    });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
