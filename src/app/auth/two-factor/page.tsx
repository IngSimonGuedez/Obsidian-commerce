import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthService } from "@/modules/identity/auth.service";
import { readSessionTokenFromCookies } from "@/modules/identity/session-cookie";
import { TwoFactorService } from "@/modules/identity/two-factor.service";
import { AuthTwoFactorView } from "@/modules/identity/ui/auth-security-collaboration-views";
import { getRuntimeDb } from "@/shared/db/runtime";

export const metadata: Metadata = {
  title: "Verificación en Dos Pasos (2FA) — OBSIDIAN",
};

export const dynamic = "force-dynamic";

export default async function AuthTwoFactorPage() {
  const token = await readSessionTokenFromCookies();
  const db = await getRuntimeDb();
  const session = await new AuthService(db).resolveSession(token);
  if (!session) {
    redirect("/auth/login");
  }

  const status = await new TwoFactorService(db).getStatus(session.user.id);
  return (
    <AuthTwoFactorView
      initialStatus={status}
      userEmail={session.user.email}
    />
  );
}
