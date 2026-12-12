import { NextResponse } from "next/server";
import { AuthService } from "@/modules/identity/auth.service";
import {
  clearSessionCookie,
  readSessionTokenFromCookies,
  toApiErrorResponse,
} from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";

export async function POST() {
  try {
    const token = await readSessionTokenFromCookies();
    if (token) {
      const db = await getRuntimeDb();
      const auth = new AuthService(db);
      await auth.logout(token);
    }

    const response = NextResponse.json({ loggedOut: true });
    return clearSessionCookie(response);
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
