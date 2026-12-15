import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { PosBranchesService } from "@/modules/pos/pos-branches.service";
import { StorePosTerminalView } from "@/modules/pos/ui/merchant-pos-suite";

export const metadata: Metadata = {
  title: "Terminal POS Presencial — OBSIDIAN Merchant",
};

export default async function StorePosTerminalPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new PosBranchesService(ctx.db).getWorkspace(
    ctx.session.user.id,
    ctx.store.slug,
  );
  return <StorePosTerminalView initialData={initialData} />;
}
