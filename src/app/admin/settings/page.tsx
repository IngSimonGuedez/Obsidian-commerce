import type { Metadata } from "next";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { SuperadminSettingsView } from "@/modules/superadmin/ui/superadmin-settings-view";

export const metadata: Metadata = {
  title: "Configuración Global — OBSIDIAN Superadmin",
  description:
    "Parámetros maestros de plataforma, períodos de prueba, mantenimiento y registros.",
};

export default async function AdminSettingsPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const settings = await new SuperadminService(ctx.db).getGlobalSettings(
    ctx.user.id,
  );
  return <SuperadminSettingsView initialSettings={settings} />;
}
