import type { Metadata } from "next";
import { MerchantDashboardService } from "@/modules/analytics/merchant-dashboard.service";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { MerchantDashboardView } from "@/modules/merchant-admin/ui/merchant-dashboard-view";

export const metadata: Metadata = {
  title: "Panel Principal — OBSIDIAN Merchant",
  description: "Panorama ejecutivo de ventas, ingresos netos, pedidos pendientes y activación comercial.",
};

export default async function StoreScopedDashboardPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const snapshot = await new MerchantDashboardService(ctx.db).getDashboardSnapshot({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
    range: "30d",
  });

  return (
    <MerchantDashboardView
      store={{
        slug: ctx.store.slug,
        name: ctx.store.name,
        status: ctx.store.status,
        planTier: ctx.store.planTier,
        countryCode: ctx.store.countryCode,
        defaultCurrencyCode: ctx.store.defaultCurrencyCode,
        timezone: ctx.store.timezone,
      }}
      role={ctx.role}
      emailVerified={ctx.session.user.emailVerified}
      commercialCategory={ctx.onboardingProfile?.commercialCategory ?? null}
      initialSnapshot={snapshot}
    />
  );
}
