import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  DomainError,
  RateLimitExceededError,
} from "@/shared/domain/errors";

export const SESSION_COOKIE_NAME = "obsidian_session";
const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

/**
 * Attaches an `HttpOnly`, `SameSite=Lax` session cookie onto a NextResponse.
 */
export function attachSessionCookie(
  response: NextResponse,
  rawSessionToken: string,
): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, rawSessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS_SECONDS,
  });
  return response;
}

/**
 * Clears the active session cookie from the client browser.
 */
export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

/**
 * Reads the incoming `obsidian_session` cookie inside Server Components or Route Handlers.
 */
export async function readSessionTokenFromCookies(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value ?? null;
}

/**
 * Extracts client IP safely from standard proxy headers for rate limiting and audit logging.
 */
export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "127.0.0.1";
  }
  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

/**
 * Maps domain and validation errors into sanitized JSON responses without leaking stack traces.
 */
export function toApiErrorResponse(error: unknown): NextResponse {
  if (error instanceof RateLimitExceededError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
        },
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(error.retryAfterSeconds),
        },
      },
    );
  }

  if (error instanceof DomainError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
        },
      },
      { status: error.httpStatus },
    );
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: firstIssue?.message ?? "Los datos enviados no son válidos.",
        },
      },
      { status: 400 },
    );
  }

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Ocurrió un problema inesperado al procesar tu solicitud.",
      },
    },
    { status: 500 },
  );
}
