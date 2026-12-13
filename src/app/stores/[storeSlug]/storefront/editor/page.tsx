import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { StorefrontService } from "@/modules/storefront/storefront.service";
import { ThemeEditorStudio } from "@/modules/storefront/ui/theme-editor-studio";

export const metadata: Metadata = {
  title: "Editor de Storefront y SEO — OBSIDIAN Merchant",
  description:
    "Personaliza plantillas, colores WCAG, tipografía, portada, menús, páginas legales y SEO de tu tienda pública.",
};

export default async function StorefrontEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { storeSlug } = await params;
  const sp = await searchParams;
  const ctx = await resolveMerchantPageContext(storeSlug);

  const workspace = await new StorefrontService(ctx.db).getMerchantEditorWorkspace({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });

  return (
    <ThemeEditorStudio
      initialThemeState={workspace.themeState}
      initialPages={workspace.pages}
      previewProducts={workspace.previewProducts}
      categories={workspace.categories}
      initialTab={sp.tab}
    />
  );
}
