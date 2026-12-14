import type { Metadata } from "next";
import { MarketingService } from "@/modules/marketing/marketing.service";
import { StoreCouponsView } from "@/modules/marketing/ui/merchant-marketing-suite";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Cupones de Descuento — OBSIDIAN Merchant",
};

export default async function StoreCouponsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new MarketingService(ctx.db).getMarketingWorkspace({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });
  return <StoreCouponsView initialData={initialData} />;
}
