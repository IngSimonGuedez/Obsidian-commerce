import type { Metadata } from "next";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { SuperadminSubscriptionsView } from "@/modules/superadmin/ui/superadmin-subscriptions-view";

export const metadata: Metadata = {
  title: "Suscripciones SaaS — OBSIDIAN Superadmin",
  description:
    "Seguimiento global de suscripciones activas, pruebas gratuitas y ventanas de gracia.",
};

export default async function AdminSubscriptionsPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const data = await new SuperadminService(
    ctx.db,
  ).getGlobalSubscriptionsAndBilling(ctx.user.id);

  return (
    <SuperadminSubscriptionsView
      subscriptions={data.subscriptions}
      summary={data.summary}
    />
  );
}
