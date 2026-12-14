import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import {
  MerchantOrdersView,
  type OrdersFilterTab,
} from "@/modules/orders-checkout/ui/merchant-orders-view";

export const metadata: Metadata = {
  title: "Pedidos y Comprobantes — OBSIDIAN Merchant",
  description:
    "Libro transaccional de pedidos, estados de despacho y comprobantes fiscales.",
};

export default async function StoreOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ filter?: string }>;
}) {
  const { storeSlug } = await params;
  const sp = await searchParams;
  const ctx = await resolveMerchantPageContext(storeSlug);

  const rawFilter = sp.filter ?? "all";
  const initialFilter: OrdersFilterTab = [
    "all",
    "pending",
    "shipped",
    "cancelled",
    "receipts",
  ].includes(rawFilter)
    ? (rawFilter as OrdersFilterTab)
    : "all";

  const initialData = await new OrdersCheckoutService(
    ctx.db,
  ).listOrdersForMerchant({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
    filter: "all",
  });

  return (
    <MerchantOrdersView
      initialFilter={initialFilter}
      initialData={initialData}
    />
  );
}
