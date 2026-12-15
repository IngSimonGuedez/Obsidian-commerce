import type { Metadata } from "next";
import { CommerceAiService } from "@/modules/ai/commerce-ai.service";
import { StoreAiAssistantView } from "@/modules/ai/ui/merchant-ai-suite";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";

export const metadata: Metadata = {
  title: "Asistente Inteligente IA — OBSIDIAN Merchant",
};

export default async function StoreAiAssistantPage({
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
  return <StoreAiAssistantView initialData={initialData} />;
}
