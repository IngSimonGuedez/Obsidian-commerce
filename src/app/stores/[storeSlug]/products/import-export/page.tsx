import type { Metadata } from "next";
import { CatalogCsvService } from "@/modules/catalog/catalog-csv.service";
import { CatalogImportExportView } from "@/modules/catalog/ui/catalog-import-export-view";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Importar y Exportar CSV — OBSIDIAN Merchant",
};

export default async function StoreCatalogImportExportPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialWorkspace = await new CatalogCsvService(
    ctx.db,
  ).getImportExportWorkspace({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });
  return <CatalogImportExportView initialWorkspace={initialWorkspace} />;
}
