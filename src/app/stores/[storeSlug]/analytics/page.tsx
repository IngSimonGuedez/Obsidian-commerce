import { redirect } from "next/navigation";

export default async function StoreAnalyticsRootRedirectPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  redirect(`/stores/${storeSlug}/analytics/sales`);
}
