import type { Metadata } from "next";
import { SaasFinanceReportsService } from "@/modules/superadmin/saas-finance.service";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminTransactionsView } from "@/modules/superadmin/ui/superadmin-analytics-cms-views";

export const metadata: Metadata = {
  title: "Transacciones SaaS y Webhooks — OBSIDIAN Superadmin",
};

export default async function AdminSaasTransactionsPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const data = await new SaasFinanceReportsService(
    ctx.db,
  ).getTransactionsWorkspace(ctx.user.id);
  return <SuperadminTransactionsView data={data} />;
}
