import type { Metadata } from "next";
import { CustomersService } from "@/modules/customers/customers.service";
import { MerchantCustomersView } from "@/modules/customers/ui/merchant-customers-view";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Directorio de Clientes — OBSIDIAN Merchant",
  description:
    "Directorio multi-tenant de compradores, valor de vida acumulado (LTV) y tasa de recompra.",
};

export default async function StoreCustomersPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new CustomersService(
    ctx.db,
  ).listCustomersForMerchant({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });

  return <MerchantCustomersView initialData={initialData} />;
}
