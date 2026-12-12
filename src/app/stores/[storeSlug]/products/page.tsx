import type { Metadata } from "next";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { CategoryService } from "@/modules/catalog/category.service";
import { ProductsCatalogView } from "@/modules/catalog/ui/products-catalog-view";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Productos y Catálogo — OBSIDIAN Merchant",
  description:
    "Listado curado de productos físicos y digitales con control de cupos por plan y precios ISO 4217.",
};

export default async function StoreProductsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const canEdit = ctx.role === "OWNER" || ctx.role === "ADMIN";

  const [catalogData, categories] = await Promise.all([
    new CatalogService(ctx.db).listProductsForStore({
      actorUserId: ctx.session.user.id,
      storeSlug: ctx.store.slug,
    }),
    new CategoryService(ctx.db).listForStore({
      actorUserId: ctx.session.user.id,
      storeSlug: ctx.store.slug,
    }),
  ]);

  return (
    <ProductsCatalogView
      storeSlug={ctx.store.slug}
      canEdit={canEdit}
      initialProducts={catalogData.products}
      initialPlanUsage={catalogData.planUsage}
      categories={categories}
    />
  );
}
