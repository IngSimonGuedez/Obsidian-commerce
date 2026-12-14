import { notFound, redirect } from "next/navigation";
import { readBuyerSessionTokenFromCookies } from "@/modules/customers/buyer-auth";
import { MarketingService } from "@/modules/marketing/marketing.service";
import { StorefrontBuyerAddressesView } from "@/modules/marketing/ui/storefront-retention-views";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";
import { DomainError } from "@/shared/domain/errors";

export default async function StorefrontBuyerAddressesPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { db, bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  const rawSessionToken = await readBuyerSessionTokenFromCookies(
    bootstrap.store.slug,
  );

  try {
    const portal = await new MarketingService(db).getAuthenticatedBuyerPortal({
      storeSlug: bootstrap.store.slug,
      rawSessionToken,
    });

    return (
      <StorefrontBuyerAddressesView
        initialPortal={portal}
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
