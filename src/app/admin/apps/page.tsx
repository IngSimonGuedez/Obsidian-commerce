import type { Metadata } from "next";
import { PlatformSecurityOpsService } from "@/modules/superadmin/platform-security-ops.service";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminAppsView } from "@/modules/superadmin/ui/superadmin-platform-ops-views";

export const metadata: Metadata = {
  title: "Aplicaciones Globales — OBSIDIAN Superadmin",
};

export default async function AdminAppsPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const data = await new PlatformSecurityOpsService(ctx.db).getWorkspace(
    ctx.user.id,
  );
  return <SuperadminAppsView initialData={data} />;
}
