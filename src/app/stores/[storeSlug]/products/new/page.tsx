import type { Metadata } from "next";
import { CategoryService } from "@/modules/catalog/category.service";
import { ProductPieceStudio } from "@/modules/catalog/ui/product-piece-studio";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import type { CurrencyCode } from "@/shared/domain/money";

export const metadata: Metadata = {
  title: "Nueva Pieza de Catálogo — OBSIDIAN Merchant",
  description:
    "Estudio editorial para crear productos físicos o digitales con variantes combinatorias y galería híbrida.",
};

export default async function NewStoreProductPage({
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
    <ProductPieceStudio
      storeSlug={ctx.store.slug}
      currencyCode={ctx.store.defaultCurrencyCode as CurrencyCode}
      canEdit={canEdit}
      categories={categories}
      initialProduct={null}
    />
  );
}
