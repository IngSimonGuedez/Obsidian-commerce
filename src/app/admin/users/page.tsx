import type { Metadata } from "next";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { SuperadminUsersView } from "@/modules/superadmin/ui/superadmin-users-view";

export const metadata: Metadata = {
  title: "Usuarios Registrados — OBSIDIAN Superadmin",
  description:
    "Directorio global de cuentas registradas, sesiones activas y permisos de plataforma.",
};

export default async function AdminUsersPage() {
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  const users = await new SuperadminService(ctx.db).listUsers(ctx.user.id);
  return <SuperadminUsersView initialUsers={users} />;
}
