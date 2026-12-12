import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { OnboardingService } from "@/modules/tenants/onboarding.service";
import { getRuntimeDb } from "@/shared/db/runtime";
import { UnauthorizedSessionError } from "@/shared/domain/errors";

export async function POST(
  _request: Request,
  context: { params: Promise<{ storeSlug: string }> },
) {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const auth = new AuthService(db);
    const session = await auth.resolveSession(token);

    if (!session) {
      throw new UnauthorizedSessionError();
    }

    const { storeSlug } = await context.params;
    const onboarding = new OnboardingService(db);
    const published = await onboarding.publishStore({
      actorUserId: session.user.id,
      storeSlug,
    });

    return NextResponse.json({ store: published });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
