import type { Metadata } from "next";
import { resolveMerchantPageContext } from "@/modules/merchant-admin/server-context";
import { SupportTicketsView } from "@/modules/merchant-admin/ui/support-tickets-view";
import { SupportTicketService } from "@/modules/platform-ops/support-tickets.service";

export const metadata: Metadata = {
  title: "Solicitudes de Soporte — OBSIDIAN Merchant",
  description: "Mesa privada de tickets y seguimiento directo con el equipo de la plataforma.",
};

export default async function StoreSupportTicketsPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const ctx = await resolveMerchantPageContext(storeSlug);
  const ticketService = new SupportTicketService(ctx.db);
  const tickets = await ticketService.listTickets({
    actorUserId: ctx.session.user.id,
    storeSlug: ctx.store.slug,
  });

  const firstThread =
    tickets.length > 0
      ? await ticketService.getTicketThread({
          actorUserId: ctx.session.user.id,
          storeSlug: ctx.store.slug,
          ticketId: tickets[0].id,
        })
      : null;

  return (
    <SupportTicketsView
      storeSlug={ctx.store.slug}
      storeTimezone={ctx.store.timezone}
      initialTickets={tickets}
      initialThread={firstThread}
    />
  );
}
