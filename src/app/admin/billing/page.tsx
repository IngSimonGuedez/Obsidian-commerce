import type { Metadata } from "next";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { SuperadminBillingView } from "@/modules/superadmin/ui/superadmin-billing-view";

export const metadata: Metadata = {
  title: "Facturación Global — OBSIDIAN Superadmin",
  description:
    "Ingresos recurrentes consolidados en USD y libro mayor de facturas emitidas.",
};

export default async function AdminBillingPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const data = await new SuperadminService(
    ctx.db,
  ).getGlobalSubscriptionsAndBilling(ctx.user.id);

  return (
    <SuperadminBillingView invoices={data.invoices} summary={data.summary} />
  );
}
