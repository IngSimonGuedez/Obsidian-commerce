import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { TeamRbacService } from "@/modules/tenants/team-rbac.service";
import { StoreRolesPermissionsView } from "@/modules/tenants/ui/merchant-apps-team-suite";

export const metadata: Metadata = {
  title: "Roles y Permisos RBAC — OBSIDIAN Merchant",
};

export default async function StoreRolesPermissionsPage({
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
  return <StoreRolesPermissionsView initialData={initialData} />;
}
