import type { Metadata } from "next";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
import { BillingPaymentMethodsView } from "@/modules/billing/ui/billing-payment-methods-view";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Métodos de Pago de la Suscripción — OBSIDIAN Merchant",
  description:
    "Bóveda PCI-segura de tarjetas y cuentas tokenizadas para Stripe Billing y Mercado Pago.",
};

export default async function StoreBillingPaymentMethodsPage({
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

  return <BillingPaymentMethodsView initialData={initialData} />;
}
