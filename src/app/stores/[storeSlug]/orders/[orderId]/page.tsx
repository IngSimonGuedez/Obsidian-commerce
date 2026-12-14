import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { MerchantOrderDetailView } from "@/modules/orders-checkout/ui/merchant-order-detail-view";
import { DomainError } from "@/shared/domain/errors";

export const metadata: Metadata = {
  title: "Expediente de Pedido y Comprobante — OBSIDIAN Merchant",
  description:
    "Detalle operativo de pedido, trazabilidad de despacho, restitución Kardex y factura imprimible.",
};

export default async function StoreOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string; orderId: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { storeSlug, orderId } = await params;
  const sp = await searchParams;
  const ctx = await resolveMerchantPageContext(storeSlug);

  try {
    const initialData = await new OrdersCheckoutService(
      ctx.db,
    ).getMerchantOrderDetail({
      actorUserId: ctx.session.user.id,
      storeSlug: ctx.store.slug,
      orderId,
    });

    return (
      <MerchantOrderDetailView
        initialViewMode={sp.view === "receipt" ? "receipt" : "dossier"}
        initialData={initialData}
      />
    );
  } catch (err) {
    if (err instanceof DomainError && err.httpStatus === 404) {
      notFound();
    }
    throw err;
  }
}
