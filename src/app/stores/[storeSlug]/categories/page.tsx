import type { Metadata } from "next";
import { CategoryService } from "@/modules/catalog/category.service";
import { CategoriesHierarchyView } from "@/modules/catalog/ui/categories-hierarchy-view";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Categorías Jerárquicas — OBSIDIAN Merchant",
  description:
    "Estructura padre-hijo del catálogo con protección anticiclos y slugs SEO únicos.",
};

export default async function StoreCategoriesPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const canEdit = ctx.role === "OWNER" || ctx.role === "ADMIN";

  const categories = await new CategoryService(ctx.db).listForStore({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });

  return (
    <CategoriesHierarchyView
      storeSlug={ctx.store.slug}
      canEdit={canEdit}
      initialCategories={categories}
    />
  );
}
