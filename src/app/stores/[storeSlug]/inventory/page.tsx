import type { Metadata } from "next";
import { InventoryService } from "@/modules/catalog/inventory.service";
import { InventoryKardexView } from "@/modules/catalog/ui/inventory-kardex-view";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Inventario y Kardex — OBSIDIAN Merchant",
  description:
    "Control transaccional de existencias por SKU con bitácora inmutable de movimientos.",
};

export default async function StoreInventoryPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);

  const inventory = await new InventoryService(ctx.db).listInventoryForStore({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });

  return (
    <InventoryKardexView
      storeSlug={ctx.store.slug}
      storeTimezone={ctx.store.timezone}
      initialItems={inventory.items}
      initialRecentMovements={inventory.recentMovements}
      initialSummary={inventory.summary}
    />
  );
}
