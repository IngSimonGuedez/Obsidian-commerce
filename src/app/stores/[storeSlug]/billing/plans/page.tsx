import type { Metadata } from "next";
import { BillingSaasService } from "@/modules/billing/billing-saas.service";
import { ChangePlanView } from "@/modules/billing/ui/change-plan-view";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Cambiar de Plan — OBSIDIAN Merchant",
  description:
    "Matriz de planes SaaS en USD, ahorro anual del 20% y prueba gratuita de 14 días sin tarjeta.",
};

export default async function StoreChangePlanPage({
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

  return <ChangePlanView initialData={initialData} />;
}
