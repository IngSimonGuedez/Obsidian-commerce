import { notFound } from "next/navigation";
import { StorefrontCartView } from "@/modules/orders-checkout/ui/storefront-cart-view";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";

/**
 * `#100` Public Buyer Shopping Cart Page (`/s/[storeSlug]/cart`).
 */
export default async function StorefrontCartPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  return (
    <StorefrontCartView
      storeSlug={bootstrap.store.slug}
      theme={bootstrap.theme}
    />
  );
}
