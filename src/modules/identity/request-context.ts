import { AuthService, type SessionResolution } from "@/modules/identity/auth.service";
import { readSessionTokenFromCookies } from "@/modules/identity/session-cookie";
import type { DatabaseClient } from "@/shared/db/client";
import { getRuntimeDb } from "@/shared/db/runtime";
import { UnauthorizedSessionError } from "@/shared/domain/errors";

export interface AuthenticatedRequestContext {
  readonly db: DatabaseClient;
  readonly session: SessionResolution;
  readonly rawSessionToken: string;
}

/**
 * Resolves the `HttpOnly` session cookie for Route Handlers, throwing
 * `UnauthorizedSessionError` (`401`) when it is missing, revoked, or expired.
 */
export async function requireApiSession(): Promise<AuthenticatedRequestContext> {
  const rawSessionToken = await readSessionTokenFromCookies();
  const db = await getRuntimeDb();
  const session = await new AuthService(db).resolveSession(rawSessionToken);

  if (!session || !rawSessionToken) {
    throw new UnauthorizedSessionError();
  }

  return { db, session, rawSessionToken };
}
