import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { AppsAndWebhooksService } from "@/modules/tenants/apps-webhooks.service";
import { StoreAppsMarketplaceView } from "@/modules/tenants/ui/merchant-apps-team-suite";

export const metadata: Metadata = {
  title: "Marketplace de Aplicaciones — OBSIDIAN Merchant",
};

export default async function StoreAppsMarketplacePage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new AppsAndWebhooksService(ctx.db).getWorkspace(
    ctx.session.user.id,
    ctx.store.slug,
  );
  return <StoreAppsMarketplaceView initialData={initialData} />;
}
