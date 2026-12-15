import { notFound } from "next/navigation";
import { StorefrontForgotPasswordView } from "@/modules/customers/ui/storefront-forgot-password-view";
import { loadPublicStorefrontContext } from "@/modules/storefront/server-loader";

export default async function StorefrontBuyerForgotPasswordPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const { bootstrap } = await loadPublicStorefrontContext({ storeSlug });
  if (!bootstrap) notFound();

  return (
    <StorefrontForgotPasswordView
      storeSlug={bootstrap.store.slug}
      storeName={bootstrap.store.name}
    />
  );
}
