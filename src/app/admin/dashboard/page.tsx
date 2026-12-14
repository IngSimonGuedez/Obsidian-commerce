import type { Metadata } from "next";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { SuperadminDashboardView } from "@/modules/superadmin/ui/superadmin-dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard Global SaaS — OBSIDIAN Superadmin",
  description:
    "Centro ejecutivo de métricas MRR, ARR, comercios activos, tickets y auditoría global.",
};

export default async function AdminGlobalDashboardPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const data = await new SuperadminService(ctx.db).getGlobalDashboard(
    ctx.user.id,
  );
  return <SuperadminDashboardView data={data} />;
}
