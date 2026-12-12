import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { GeneralSettingsView } from "@/modules/merchant-admin/ui/general-settings-view";
import { StoreSettingsService } from "@/modules/tenants/store-settings.service";

export const metadata: Metadata = {
  title: "Configuración General y Fiscal — OBSIDIAN Merchant",
  description: "Identidad legal, NIT/RFC/RUC/RUT, moneda base ISO 4217 y zona horaria del comercio.",
};

export default async function StoreGeneralSettingsPage({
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

  return <GeneralSettingsView initialData={settingsData} />;
}
