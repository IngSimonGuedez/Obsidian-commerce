import type { Metadata } from "next";
import { GlobalThemesAndProvidersService } from "@/modules/superadmin/global-themes-providers.service";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminGlobalProvidersView } from "@/modules/superadmin/ui/superadmin-themes-providers-views";

export const metadata: Metadata = {
  title: "Pasarelas y Proveedores Globales — OBSIDIAN Superadmin",
};

export default async function AdminGlobalProvidersPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const providers = await new GlobalThemesAndProvidersService(
    ctx.db,
  ).listAllProvidersForSuperadmin(ctx.user.id);
  return <SuperadminGlobalProvidersView initialProviders={providers} />;
}
