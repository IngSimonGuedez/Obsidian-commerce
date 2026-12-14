import type { Metadata } from "next";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
import { BillingOverviewView } from "@/modules/billing/ui/billing-overview-view";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Mi Plan y Suscripción — OBSIDIAN Merchant",
  description:
    "Estado de suscripción SaaS, consumo en vivo de cuotas de catálogo, equipo y tiendas.",
};

export default async function StoreBillingOverviewPage({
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

  return <BillingOverviewView initialData={initialData} />;
}
