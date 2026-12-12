import type { Metadata } from "next";
import { AccountSecurityService } from "@/modules/identity/account.service";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { AccountProfileView } from "@/modules/merchant-admin/ui/account-profile-view";

export const metadata: Metadata = {
  title: "Perfil de Usuario — OBSIDIAN Merchant",
  description: "Nombre de operador, estado de verificación de correo e idioma regional del panel.",
};

export default async function MerchantAccountProfilePage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const profile = await new AccountSecurityService(ctx.db).getProfile(
    ctx.session.user.id,
  );

  return (
    <AccountProfileView
      initialProfile={profile}
      activeStoreName={ctx.store.name}
      memberRole={ctx.role}
    />
  );
}
