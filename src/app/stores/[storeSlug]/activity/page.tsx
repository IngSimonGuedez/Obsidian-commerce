import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { TeamRbacService } from "@/modules/tenants/team-rbac.service";
import { StoreActivityView } from "@/modules/tenants/ui/merchant-apps-team-suite";

export const metadata: Metadata = {
  title: "Actividad Reciente — OBSIDIAN Merchant",
};

export default async function StoreActivityPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new TeamRbacService(ctx.db).getWorkspace(
    ctx.session.user.id,
    ctx.store.slug,
  );
  return <StoreActivityView initialData={initialData} />;
}
