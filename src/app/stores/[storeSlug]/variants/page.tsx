import type { Metadata } from "next";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { VariantsMatrixView } from "@/modules/catalog/ui/variants-matrix-view";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Variantes y SKUs — OBSIDIAN Merchant",
  description:
    "Explorador global y edición rápida de SKUs, precios por variante y umbrales de reposición.",
};

export default async function StoreVariantsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const canEdit = ctx.role === "OWNER" || ctx.role === "ADMIN";

  const data = await new CatalogService(ctx.db).listAllVariantsForStore({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });

  return (
    <VariantsMatrixView
      storeSlug={ctx.store.slug}
      currencyCode={data.currencyCode}
      canEdit={canEdit}
      initialVariants={data.variants}
    />
  );
}
