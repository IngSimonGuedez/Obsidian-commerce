import type { Metadata } from "next";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { SuperadminStoresView } from "@/modules/superadmin/ui/superadmin-stores-view";

export const metadata: Metadata = {
  title: "Comercios y Tiendas — OBSIDIAN Superadmin",
  description:
    "Inventario global de tiendas creadas, planes comerciales activos y estado operativo.",
};

export default async function AdminStoresPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const stores = await new SuperadminService(ctx.db).listStores(ctx.user.id);
  return <SuperadminStoresView stores={stores} />;
}
