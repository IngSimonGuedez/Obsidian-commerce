import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { TaxSettingsView } from "@/modules/merchant-admin/ui/tax-settings-view";
import { StoreSettingsService } from "@/modules/tenants/store-settings.service";

export const metadata: Metadata = {
  title: "Impuestos Jurisdiccionales — OBSIDIAN Merchant",
  description: "Configuración de IVA, IGV, ITBMS e inclusión tributaria con simulador contable exacto.",
};

export default async function StoreTaxSettingsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const settingsData = await new StoreSettingsService(ctx.db).getSettings({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });

  return <TaxSettingsView initialData={settingsData} />;
}
