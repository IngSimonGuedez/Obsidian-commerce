import type { Metadata } from "next";
import { CommerceAiService } from "@/modules/ai/commerce-ai.service";
import { StoreAiCopywriterView } from "@/modules/ai/ui/merchant-ai-suite";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Generador IA de Contenido — OBSIDIAN Merchant",
};

export default async function StoreAiCopywriterPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new CommerceAiService(ctx.db).getWorkspace(
    ctx.session.user.id,
    ctx.store.slug,
  );
  return <StoreAiCopywriterView initialData={initialData} />;
}
