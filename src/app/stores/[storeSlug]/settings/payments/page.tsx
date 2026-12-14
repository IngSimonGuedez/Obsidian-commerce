import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { PaymentSettingsView } from "@/modules/orders-checkout/ui/payment-settings-view";

export const metadata: Metadata = {
  title: "Métodos de Pago — OBSIDIAN Merchant",
  description:
    "Configuración de Stripe, Mercado Pago y Transferencia Manual bajo PaymentProviderAdapter.",
};

export default async function StorePaymentSettingsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new OrdersCheckoutService(
    ctx.db,
  ).getMerchantPaymentSettings({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });

  return <PaymentSettingsView initialData={initialData} />;
}
