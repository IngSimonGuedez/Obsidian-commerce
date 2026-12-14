import type { Metadata } from "next";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { SuperadminSupportView } from "@/modules/superadmin/ui/superadmin-support-view";

export const metadata: Metadata = {
  title: "Tickets de Soporte Global — OBSIDIAN Superadmin",
  description:
    "Bandeja centralizada de atención técnica y comercial para propietarios de tiendas.",
};

export default async function AdminSupportPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const tickets = await new SuperadminService(ctx.db).listGlobalSupportTickets(
    ctx.user.id,
  );
  return <SuperadminSupportView initialTickets={tickets} />;
}
