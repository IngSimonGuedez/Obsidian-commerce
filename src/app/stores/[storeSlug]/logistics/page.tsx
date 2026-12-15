import type { Metadata } from "next";
import { AdvancedLogisticsService } from "@/modules/logistics/advanced-logistics.service";
import { StoreLogisticsShipmentsView } from "@/modules/logistics/ui/merchant-logistics-suite";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Etiquetas Automáticas y Rastreo — OBSIDIAN Merchant",
};

export default async function StoreLogisticsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new AdvancedLogisticsService(ctx.db).getWorkspace(
    ctx.session.user.id,
    ctx.store.slug,
  );
  return <StoreLogisticsShipmentsView initialData={initialData} />;
}
