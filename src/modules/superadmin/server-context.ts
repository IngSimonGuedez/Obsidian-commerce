import { redirect } from "next/navigation";
import { AuthService } from "@/modules/identity/auth.service";
import { readSessionTokenFromCookies } from "@/modules/identity/session-cookie";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import type { DatabaseClient } from "@/shared/db/client";
import { getRuntimeDb } from "@/shared/db/runtime";

export interface SuperadminPageContext {
  readonly db: DatabaseClient;
  readonly authorized: boolean;
  readonly canClaimInitialLocal: boolean;
  readonly user: {
    readonly id: string;
    readonly fullName: string;
    readonly email: string;
    readonly platformRole: "USER" | "PLATFORM_SUPERADMIN";
  };
}

export async function resolveSuperadminPageContext(): Promise<SuperadminPageContext> {
  const token = await readSessionTokenFromCookies();
  if (!token) {
    redirect("/auth/login");
  }

  const db = await getRuntimeDb();
  const session = await new AuthService(db).resolveSession(token);
  if (!session) {
    redirect("/auth/login");
  }

  if (session.user.platformRole === "PLATFORM_SUPERADMIN") {
    return {
      db,
      authorized: true,
      canClaimInitialLocal: false,
      user: session.user,
    };
  }

  const totalSuperadmins = await new SuperadminService(db).countSuperadmins();
  const canClaimInitialLocal =
    process.env.NODE_ENV !== "production" && totalSuperadmins === 0;

  return {
    db,
    authorized: false,
    canClaimInitialLocal,
    user: session.user,
  };
}
