import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { MerchantHelpCenterView } from "@/modules/merchant-admin/ui/merchant-help-center-view";

export const metadata: Metadata = {
  title: "Centro de Ayuda — OBSIDIAN Merchant",
};

export default async function StoreHelpCenterPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  return (
    <MerchantHelpCenterView
      storeSlug={ctx.store.slug}
      storeName={ctx.store.name}
    />
  );
}
