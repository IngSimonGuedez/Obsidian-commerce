import { notFound } from "next/navigation";
import { readBuyerSessionTokenFromCookies } from "@/modules/customers/buyer-auth";
import { CustomersService } from "@/modules/customers/customers.service";
import { StorefrontCheckoutView } from "@/modules/orders-checkout/ui/storefront-checkout-view";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";

/**
 * `#101` Public Buyer Checkout Page (`/s/[storeSlug]/checkout`).
 */
export default async function StorefrontCheckoutPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const rawBuyerToken = await readBuyerSessionTokenFromCookies(
    bootstrap.store.slug,
  );
  const buyer = await new CustomersService(db).resolveBuyerSession({
    storeSlug: bootstrap.store.slug,
    rawSessionToken: rawBuyerToken,
  });

  return (
    <StorefrontCheckoutView
      storeSlug={bootstrap.store.slug}
      defaultCountryCode={bootstrap.store.countryCode}
      theme={bootstrap.theme}
      initialBuyer={buyer}
    />
  );
}
