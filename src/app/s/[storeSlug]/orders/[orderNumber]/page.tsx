import { notFound } from "next/navigation";
import { readBuyerSessionTokenFromCookies } from "@/modules/customers/buyer-auth";
import { CustomersService } from "@/modules/customers/customers.service";
import { OrdersCheckoutService } from "@/modules/orders-checkout/orders-checkout.service";
import { StorefrontOrderTrackingView } from "@/modules/orders-checkout/ui/storefront-order-tracking";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";
import { DomainError } from "@/shared/domain/errors";

/**
 * `#108` Public Order Details & Live Tracking Page (`/s/[storeSlug]/orders/[orderNumber]`).
 */
export default async function StorefrontOrderTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string; orderNumber: string }>;
  searchParams: Promise<{ token?: string; email?: string }>;
}) {
  const { storeSlug, orderNumber } = await params;
  const sp = await searchParams;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const rawBuyerToken = await readBuyerSessionTokenFromCookies(
    bootstrap.store.slug,
  );
  const buyer = await new CustomersService(db).resolveBuyerSession({
    storeSlug: bootstrap.store.slug,
    rawSessionToken: rawBuyerToken,
  });

  let initialOrder = null;
  try {
    initialOrder = await new OrdersCheckoutService(db).getPublicOrderTracking({
      storeSlug: bootstrap.store.slug,
      orderNumber: decodeURIComponent(orderNumber),
      lookupToken: sp.token ?? null,
      verifyEmail: sp.email ?? null,
      authenticatedCustomerId: buyer?.id ?? null,
    });
  } catch (err) {
    if (err instanceof DomainError && err.httpStatus === 404) {
      notFound();
    }
  }

  return (
    <StorefrontOrderTrackingView
      storeSlug={bootstrap.store.slug}
      orderNumber={decodeURIComponent(orderNumber)}
      mode="tracking"
      theme={bootstrap.theme}
      initialOrder={initialOrder}
    />
  );
}
