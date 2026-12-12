import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { MerchantNotificationsView } from "@/modules/merchant-admin/ui/merchant-notifications-view";
import { MerchantNotificationService } from "@/modules/platform-ops/notifications.service";

export const metadata: Metadata = {
  title: "Notificaciones — OBSIDIAN Merchant",
  description: "Bandeja cronológica de señales operativas de pedidos, inventario y cuenta.",
};

export default async function StoreNotificationsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const feed = await new MerchantNotificationService(ctx.db).listForStore({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });

  return (
    <MerchantNotificationsView
      storeSlug={ctx.store.slug}
      storeTimezone={ctx.store.timezone}
      initialItems={feed.items}
      initialUnreadCount={feed.unreadCount}
    />
  );
}
