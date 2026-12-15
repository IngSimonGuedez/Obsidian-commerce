import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { StoreInternationalizationService } from "@/modules/tenants/internationalization.service";
import { StoreLanguagesSettingsView } from "@/modules/tenants/ui/merchant-internationalization-suite";

export const metadata: Metadata = {
  title: "Idiomas y Traducciones — OBSIDIAN Merchant",
};

export default async function StoreLanguagesSettingsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const initialData = await new StoreInternationalizationService(
    ctx.db,
  ).getInternationalizationWorkspace({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });
  return <StoreLanguagesSettingsView initialData={initialData} />;
}
