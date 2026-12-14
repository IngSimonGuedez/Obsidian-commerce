import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { commercialContactSchema } from "@/modules/commercial/api-contracts";
import { CommercialService } from "@/modules/commercial/commercial.service";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function POST(request: Request) {
  try {
    const rawBody = await request.json();
    const parsed = commercialContactSchema.parse(rawBody);

    const forwardedFor = request.headers
      .get("x-forwarded-for")
      ?.split(",")[0]
      ?.trim();
    const realIp = request.headers.get("x-real-ip")?.trim();
    const requesterFingerprint =
      forwardedFor || realIp || `email:${parsed.workEmail}`;

    const db = await getRuntimeDb();
    const lead = await new CommercialService(db).submitContactLead({
      ...parsed,
      requesterFingerprint,
    });

    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message:
              error.issues[0]?.message ??
              "Revisa los campos marcados en el formulario.",
            fieldErrors,
          },
        },
        { status: 400 },
      );
    }

    return toApiErrorResponse(error);
  }
}
