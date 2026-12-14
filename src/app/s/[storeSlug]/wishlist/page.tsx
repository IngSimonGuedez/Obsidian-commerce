import { notFound } from "next/navigation";
import { StorefrontWishlistView } from "@/modules/marketing/ui/storefront-retention-views";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";

export default async function StorefrontWishlistPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  return (
    <StorefrontWishlistView
      storeSlug={bootstrap.store.slug}
      storeName={bootstrap.store.name}
      theme={bootstrap.theme}
    />
  );
}
