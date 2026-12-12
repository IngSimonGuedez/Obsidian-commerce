import type { Metadata } from "next";
import { AccountSecurityService } from "@/modules/identity/account.service";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { AccountSecurityView } from "@/modules/merchant-admin/ui/account-security-view";

export const metadata: Metadata = {
  title: "Seguridad y Sesiones — OBSIDIAN Merchant",
  description: "Rotación criptográfica de contraseña y control de sesiones activas por dispositivo.",
};

export default async function MerchantAccountSecurityPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const sessions = await new AccountSecurityService(ctx.db).listActiveSessions({
    actorUserId: ctx.session.user.id,
    currentSessionToken: ctx.rawSessionToken,
  });

  return (
    <AccountSecurityView
      storeTimezone={ctx.store.timezone}
      userEmail={ctx.session.user.email}
      initialSessions={sessions}
    />
  );
}
