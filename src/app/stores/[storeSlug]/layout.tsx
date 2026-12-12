import React from "react";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { MerchantWorkspaceShell } from "@/modules/merchant-admin/ui/merchant-workspace-shell";
import { MerchantNotificationService } from "@/modules/platform-ops/notifications.service";

export const dynamic = "force-dynamic";

export default async function StoreWorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const unreadNotificationsCount = await new MerchantNotificationService(
    ctx.db,
  ).countUnreadForStoreId(ctx.store.id);

  return (
    <MerchantWorkspaceShell
      activeStore={{
        id: ctx.store.id,
        slug: ctx.store.slug,
        name: ctx.store.name,
        status: ctx.store.status,
        planTier: ctx.store.planTier,
        defaultCurrencyCode: ctx.store.defaultCurrencyCode,
        countryCode: ctx.store.countryCode,
      }}
      memberRole={ctx.role}
      user={{
        fullName: ctx.session.user.fullName,
        email: ctx.session.user.email,
      }}
      allStores={ctx.session.stores}
      unreadNotificationsCount={unreadNotificationsCount}
    >
      {children}
    </MerchantWorkspaceShell>
  );
}
