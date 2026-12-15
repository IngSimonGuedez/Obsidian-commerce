import type { Metadata } from "next";
import { B2bWholesaleService } from "@/modules/b2b/b2b-wholesale.service";
import { StoreB2bApprovalsView } from "@/modules/b2b/ui/merchant-b2b-suite";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Flujos de Aprobación B2B — OBSIDIAN Merchant",
};

export default async function StoreB2bApprovalsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new B2bWholesaleService(
    ctx.db,
  ).getMerchantWorkspace(ctx.session.user.id, ctx.store.slug);
  return <StoreB2bApprovalsView initialData={initialData} />;
}
