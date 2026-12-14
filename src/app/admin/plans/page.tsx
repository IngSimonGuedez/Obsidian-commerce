import type { Metadata } from "next";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { SuperadminPlansView } from "@/modules/superadmin/ui/superadmin-plans-view";

export const metadata: Metadata = {
  title: "Planes Comerciales — OBSIDIAN Superadmin",
  description:
    "Administración maestra de niveles Free, Starter, Professional y Enterprise en USD.",
};

export default async function AdminPlansPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const plans = await new SuperadminService(ctx.db).listCommercialPlans(
    ctx.user.id,
  );
  return <SuperadminPlansView initialPlans={plans} />;
}
