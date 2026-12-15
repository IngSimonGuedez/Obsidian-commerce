import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { AuthService } from "@/modules/identity/auth.service";
import { readSessionTokenFromCookies } from "@/modules/identity/session-cookie";
import { AuthTeamInviteView } from "@/modules/identity/ui/auth-security-collaboration-views";
import { getRuntimeDb } from "@/shared/db/runtime";
import { storeMemberships, stores } from "@/shared/db/schema";

export const metadata: Metadata = {
  title: "Invitar Colaboradores — OBSIDIAN",
};

export const dynamic = "force-dynamic";

export default async function AuthTeamInvitePage() {
  const token = await readSessionTokenFromCookies();
  const db = await getRuntimeDb();
  const session = await new AuthService(db).resolveSession(token);
  if (!session) {
    redirect("/auth/login");
  }

  const myStores = await db
    .select({ slug: stores.slug, name: stores.name })
    .from(storeMemberships)
    .innerJoin(stores, eq(storeMemberships.storeId, stores.id))
    .where(eq(storeMemberships.userId, session.user.id));

  return <AuthTeamInviteView stores={myStores} />;
}
