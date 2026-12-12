import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogService } from "@/modules/catalog/catalog.service";
import { CategoryService } from "@/modules/catalog/category.service";
import { ProductPieceStudio } from "@/modules/catalog/ui/product-piece-studio";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { ResourceNotFoundError } from "@/shared/domain/errors";
import type { CurrencyCode } from "@/shared/domain/money";

export const metadata: Metadata = {
  title: "Editar Pieza — OBSIDIAN Merchant",
  description:
    "Edición completa de producto, galería multimedia, entregables digitales y matriz de variantes.",
};

export default async function EditStoreProductPage({
  params,
}: {
  params: Promise<{ storeSlug: string; productId: string }>;
}) {
  const { storeSlug, productId } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const canEdit = ctx.role === "OWNER" || ctx.role === "ADMIN";

  let product;
  try {
    product = await new CatalogService(ctx.db).getProductDetail({
      actorUserId: ctx.session.user.id,
      storeSlug: ctx.store.slug,
      productId,
    });
  } catch (error) {
    if (error instanceof ResourceNotFoundError) {
      notFound();
    }
    throw error;
  }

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
      initialProduct={product}
    />
  );
}
