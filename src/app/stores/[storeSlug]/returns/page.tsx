import type { Metadata } from "next";
import { MarketingService } from "@/modules/marketing/marketing.service";
import { StoreReturnsView } from "@/modules/marketing/ui/merchant-post-sale-views";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Devoluciones y Reembolsos — OBSIDIAN Merchant",
};

export default async function StoreReturnsPage({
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
  return <StoreReturnsView initialData={initialData} />;
}
