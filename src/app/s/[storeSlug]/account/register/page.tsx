import { notFound, redirect } from "next/navigation";
import { readBuyerSessionTokenFromCookies } from "@/modules/customers/buyer-auth";
import { CustomersService } from "@/modules/customers/customers.service";
import { StorefrontBuyerAuthForm } from "@/modules/customers/ui/storefront-buyer-portal";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";

/**
 * `#103` Public Storefront Buyer Registration Page (`/s/[storeSlug]/account/register`).
 */
export default async function StorefrontBuyerRegisterPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const rawToken = await readBuyerSessionTokenFromCookies(bootstrap.store.slug);
  const existing = await new CustomersService(db).resolveBuyerSession({
    storeSlug: bootstrap.store.slug,
    rawSessionToken: rawToken,
  });

  if (existing) {
    redirect(`/s/${bootstrap.store.slug}/account/orders`);
  }

  return (
    <StorefrontBuyerAuthForm
      storeSlug={bootstrap.store.slug}
      storeName={bootstrap.store.name}
      mode="register"
      theme={bootstrap.theme}
    />
  );
}
