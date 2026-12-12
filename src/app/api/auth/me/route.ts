import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";
import { UnauthorizedSessionError } from "@/shared/domain/errors";

export async function GET() {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const auth = new AuthService(db);
    const session = await auth.resolveSession(token);

    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      user: session.user,
      stores: session.stores,
      freeStoresOwnedCount: session.freeStoresOwnedCount,
    });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}

/**
 * Re-issues an email verification link for the currently authenticated merchant.
 */
export async function POST() {
  try {
    const token = await readSessionTokenFromCookies();
    const db = await getRuntimeDb();
    const auth = new AuthService(db);
    const session = await auth.resolveSession(token);

    if (!session) {
      throw new UnauthorizedSessionError();
    }

    const verifyToken = await auth.issueEmailVerificationToken(session.user.id);
    const isDev = process.env.NODE_ENV !== "production";

    return NextResponse.json({
      sent: true,
      ...(isDev
        ? {
            devVerificationUrl: `/auth/verify-email?token=${encodeURIComponent(
              verifyToken,
            )}`,
          }
        : {}),
    });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
