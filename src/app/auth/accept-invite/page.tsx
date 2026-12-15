import type { Metadata } from "next";
import { AuthService } from "@/modules/identity/auth.service";
import { readSessionTokenFromCookies } from "@/modules/identity/session-cookie";
import { AuthAcceptInviteView } from "@/modules/identity/ui/auth-security-collaboration-views";
import { getRuntimeDb } from "@/shared/db/runtime";

export const metadata: Metadata = {
  title: "Aceptar Invitación de Tienda — OBSIDIAN",
};

export const dynamic = "force-dynamic";

export default async function AuthAcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token: inviteToken = "" } = await searchParams;
  const sessionToken = await readSessionTokenFromCookies();
  const db = await getRuntimeDb();
  const session = await new AuthService(db).resolveSession(sessionToken);

  return (
    <AuthAcceptInviteView
      initialToken={inviteToken}
      isAuthenticated={Boolean(session)}
      userEmail={session?.user.email ?? null}
    />
  );
}
