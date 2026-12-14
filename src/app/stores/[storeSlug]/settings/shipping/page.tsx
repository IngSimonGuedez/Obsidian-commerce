import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { ShippingSettingsView } from "@/modules/orders-checkout/ui/shipping-settings-view";

export const metadata: Metadata = {
  title: "Métodos de Envío — OBSIDIAN Merchant",
  description:
    "Tarifas planas, retiro en tienda, umbrales de envío gratis y exención automática digital.",
};

export default async function StoreShippingSettingsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new OrdersCheckoutService(
    ctx.db,
  ).getMerchantShippingSettings({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });

  return <ShippingSettingsView initialData={initialData} />;
}
