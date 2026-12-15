import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdvancedLogisticsService } from "@/modules/logistics/advanced-logistics.service";
import { StorefrontReturnsPortalView } from "@/modules/logistics/ui/storefront-returns-portal-view";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";

export const metadata: Metadata = {
  title: "Portal de Devoluciones — Logística Inversa",
};

export const dynamic = "force-dynamic";

export default async function StorefrontReturnsPortalPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const portal = await new AdvancedLogisticsService(db).getPublicReturnsPortal(
    bootstrap.store.slug,
  );

  return (
    <StorefrontReturnsPortalView
      storeName={portal.storeName}
      storeSlug={portal.storeSlug}
      returnWindowDays={portal.returnWindowDays}
    />
  );
}
