import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { StoreInternationalizationService } from "@/modules/tenants/internationalization.service";
import { StoreSeoRedirectsView } from "@/modules/tenants/ui/merchant-internationalization-suite";

export const metadata: Metadata = {
  title: "Redirecciones 301/302 y Sitemap — OBSIDIAN Merchant",
};

export default async function StoreSeoRedirectsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new StoreInternationalizationService(
    ctx.db,
  ).getInternationalizationWorkspace({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });
  return <StoreSeoRedirectsView initialData={initialData} />;
}
