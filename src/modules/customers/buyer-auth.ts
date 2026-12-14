import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

export function getBuyerCookieName(storeSlug: string): string {
  const safeSlug = storeSlug.toLowerCase().replace(/[^a-z0-9-]/g, "_");
  return `obsidian_buyer_${safeSlug}`;
}

/**
 * Attaches an isolated per-store `HttpOnly` buyer session cookie (`RF-03`).
 * Never collides with `obsidian_session` (merchant session) or other stores.
 */
export function attachBuyerSessionCookie(
  response: NextResponse,
  storeSlug: string,
  rawToken: string,
): NextResponse {
  response.cookies.set(getBuyerCookieName(storeSlug), rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS_SECONDS,
  });
  return response;
}

export function clearBuyerSessionCookie(
  response: NextResponse,
  storeSlug: string,
): NextResponse {
  response.cookies.set(getBuyerCookieName(storeSlug), "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function readBuyerSessionTokenFromCookies(
  storeSlug: string,
): Promise<string | null> {
  const jar = await cookies();
  return jar.get(getBuyerCookieName(storeSlug))?.value ?? null;
}
