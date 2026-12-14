import type { Metadata } from "next";
import { SaasFinanceReportsService } from "@/modules/superadmin/saas-finance.service";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminFinanceReportsView } from "@/modules/superadmin/ui/superadmin-analytics-cms-views";

export const metadata: Metadata = {
  title: "Informes Financieros SaaS — OBSIDIAN Superadmin",
};

export default async function AdminFinanceReportsPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const data = await new SaasFinanceReportsService(
    ctx.db,
  ).getFinanceReportsWorkspace(ctx.user.id);
  return <SuperadminFinanceReportsView data={data} />;
}
