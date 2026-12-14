import type { Metadata } from "next";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
import { BillingInvoicesView } from "@/modules/billing/ui/billing-invoices-view";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Historial de Facturación SaaS — OBSIDIAN Merchant",
  description:
    "Libro de facturas, estados de liquidación y recibos fiscales imprimibles de tu suscripción.",
};

export default async function StoreBillingInvoicesPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);

  const initialData = await new BillingSaasService(
    ctx.db,
  ).getSubscriptionWorkspace({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });

  return <BillingInvoicesView initialData={initialData} />;
}
