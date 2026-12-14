import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CustomersService } from "@/modules/customers/customers.service";
import { MerchantCustomerDetailView } from "@/modules/customers/ui/merchant-customer-detail-view";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { DomainError } from "@/shared/domain/errors";

export const metadata: Metadata = {
  title: "Perfil del Cliente — OBSIDIAN Merchant",
  description:
    "Expediente individual del comprador, LTV e historial de pedidos aislado por tienda.",
};

export default async function StoreCustomerDetailPage({
  params,
}: {
  params: Promise<{ storeSlug: string; customerId: string }>;
}) {
  const { storeSlug, customerId } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);

  try {
    const initialData = await new CustomersService(
      ctx.db,
    ).getCustomerDetailForMerchant({
      actorUserId: ctx.session.user.id,
      storeSlug: ctx.store.slug,
      customerId,
    });

    return <MerchantCustomerDetailView initialData={initialData} />;
  } catch (err) {
    if (err instanceof DomainError && err.httpStatus === 404) {
      notFound();
    }
    throw err;
  }
}
