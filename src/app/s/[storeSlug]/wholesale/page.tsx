import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { B2bWholesaleService } from "@/modules/b2b/b2b-wholesale.service";
import { StorefrontWholesalePortalView } from "@/modules/b2b/ui/storefront-wholesale-portal-view";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";

export const metadata: Metadata = {
  title: "Portal Mayorista B2B — Solicitud Corporativa y RFQ",
};

export const dynamic = "force-dynamic";

export default async function StorefrontWholesalePage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const portal = await new B2bWholesaleService(db).getPublicWholesalePortal(
    bootstrap.store.slug,
  );

  return (
    <StorefrontWholesalePortalView
      storeName={portal.storeName}
      storeSlug={portal.storeSlug}
      currencyCode={portal.currencyCode}
      variants={portal.variants}
    />
  );
}
