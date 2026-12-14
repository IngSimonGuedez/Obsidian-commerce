import type { Metadata } from "next";
import { MarketingService } from "@/modules/marketing/marketing.service";
import { AbandonedCartsView } from "@/modules/marketing/ui/merchant-marketing-suite";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Carritos Abandonados — OBSIDIAN Merchant",
};

export default async function StoreAbandonedCartsPage({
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
  return <AbandonedCartsView initialData={initialData} />;
}
