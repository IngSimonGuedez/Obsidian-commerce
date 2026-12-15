import type { Metadata } from "next";
import { GlobalThemesAndProvidersService } from "@/modules/superadmin/global-themes-providers.service";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminGlobalThemesView } from "@/modules/superadmin/ui/superadmin-themes-providers-views";

export const metadata: Metadata = {
  title: "Plantillas Globales — OBSIDIAN Superadmin",
};

export default async function AdminGlobalThemesPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const themes = await new GlobalThemesAndProvidersService(
    ctx.db,
  ).listAllThemesForSuperadmin(ctx.user.id);
  return <SuperadminGlobalThemesView initialThemes={themes} />;
}
