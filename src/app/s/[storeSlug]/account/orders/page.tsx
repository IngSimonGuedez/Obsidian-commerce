import { notFound, redirect } from "next/navigation";
import { readBuyerSessionTokenFromCookies } from "@/modules/customers/buyer-auth";
import { CustomersService } from "@/modules/customers/customers.service";
import { StorefrontBuyerOrdersPortal } from "@/modules/customers/ui/storefront-buyer-portal";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";
import { DomainError } from "@/shared/domain/errors";

/**
 * `#107` Public Storefront Buyer Orders History Page (`/s/[storeSlug]/account/orders`).
 */
export default async function StorefrontBuyerOrdersPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const rawToken = await readBuyerSessionTokenFromCookies(bootstrap.store.slug);

  try {
    const { buyer, orders } = await new CustomersService(
      db,
    ).listOrdersForAuthenticatedBuyer({
      storeSlug: bootstrap.store.slug,
      rawSessionToken: rawToken,
    });

    return (
      <StorefrontBuyerOrdersPortal
        storeSlug={bootstrap.store.slug}
        buyer={buyer}
        orders={orders}
        theme={bootstrap.theme}
      />
    );
  } catch (err) {
    if (err instanceof DomainError && err.httpStatus === 401) {
      redirect(`/s/${bootstrap.store.slug}/account/login`);
    }
    throw err;
  }
}
