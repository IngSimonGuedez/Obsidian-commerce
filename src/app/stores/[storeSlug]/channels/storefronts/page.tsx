import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { MultichannelPublicApiService } from "@/modules/multichannel/multichannel-public-api.service";
import { StoreMultiStorefrontsView } from "@/modules/multichannel/ui/merchant-multichannel-suite";

export const metadata: Metadata = {
  title: "Multi-Storefront — OBSIDIAN Merchant",
};

export default async function StoreMultiStorefrontsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new MultichannelPublicApiService(
    ctx.db,
  ).getWorkspace(ctx.session.user.id, ctx.store.slug);
  return <StoreMultiStorefrontsView initialData={initialData} />;
}
