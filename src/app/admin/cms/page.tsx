import type { Metadata } from "next";
import { PlatformCmsService } from "@/modules/commercial/cms.service";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminCmsView } from "@/modules/superadmin/ui/superadmin-analytics-cms-views";

export const metadata: Metadata = {
  title: "CMS Comercial de Plataforma — OBSIDIAN Superadmin",
};

export default async function AdminPlatformCmsPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const entries = await new PlatformCmsService(ctx.db).listAllCmsEntries(
    ctx.user.id,
  );
  return <SuperadminCmsView initialEntries={entries} />;
}
