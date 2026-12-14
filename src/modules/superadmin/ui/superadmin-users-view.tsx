"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { SuperadminUserDirectoryItem } from "@/modules/superadmin/superadmin.service";
import type { PlatformRole } from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

interface SuperadminUsersViewProps {
  initialUsers: ReadonlyArray<SuperadminUserDirectoryItem>;
}

export function SuperadminUsersView({
  initialUsers,
}: SuperadminUsersViewProps) {
  const router = useRouter();
  const [users, setUsers] =
    useState<ReadonlyArray<SuperadminUserDirectoryItem>>(initialUsers);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | PlatformRole>("ALL");
  const [selectedUser, setSelectedUser] =
    useState<SuperadminUserDirectoryItem | null>(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.platformRole !== roleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter]);

  async function handleRoleChange(
    target: SuperadminUserDirectoryItem,
    nextRole: PlatformRole,
  ) {
    if (submitting) return;
    if (reason.trim().length < 6) {
      toast.error("Indica un motivo administrativo de al menos 6 caracteres.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${target.id}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nextRole, reason: reason.trim() }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo actualizar el rol global.",
        );
      }
      setUsers(payload.users);
      setSelectedUser(null);
      setReason("");
      toast.success(`Rol de ${target.fullName} actualizado a ${nextRole}`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al actualizar rol.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Directorio global de usuarios ({users.length})
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Supervisa cuentas registradas, estado de verificación de correo, comercios bajo titularidad y roles globales con bloqueo anti-lockout.
            </p>
          </div>

          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[var(--text-header-muted)]" />
            <input
              type="search"
              aria-label="Buscar usuario por nombre o correo"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar cuenta..."
              className="h-10 w-full rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] pl-10 pr-4 text-[13px] text-white placeholder:text-[var(--text-header-muted)] focus:border-[#7FE0F5] focus:outline-none"
            />
          </div>
        </div>
      }
      overlapContent={
        <div className="split-card-floating px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "ALL", label: "Todas las cuentas" },
                { id: "PLATFORM_SUPERADMIN", label: "Superadministradores" },
                { id: "USER", label: "Comerciantes / Staff" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={cn(
                  "obsidian-pressable rounded-full px-3.5 py-1.5 text-[12.5px] cursor-pointer transition-colors",
                  roleFilter === tab.id
                    ? "bg-[var(--accent-teal)] text-white font-semibold"
                    : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
            Mostrando {filtered.length} cuentas
          </span>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          className={cn(
            "split-card overflow-hidden",
            selectedUser ? "lg:col-span-8" : "lg:col-span-12",
          )}
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                  <th className="px-6 py-3.5">Usuario</th>
                  <th className="px-4 py-3.5">Rol global</th>
                  <th className="px-4 py-3.5">Verificación</th>
                  <th className="px-4 py-3.5">Tiendas / Sesiones</th>
                  <th className="px-6 py-3.5 text-right">Gobierno</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {filtered.map((u) => (
                  <tr
                    key={u.id}
                    className="hover:bg-[var(--bg-subtle)]/60 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {u.fullName}
                      </p>
                      <p className="text-[12px] text-[var(--text-secondary)]">
                        {u.email}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {u.platformRole === "PLATFORM_SUPERADMIN" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-teal-text)]">
                          <ShieldCheck className="size-3" />
                          <span>SUPERADMIN</span>
                        </span>
                      ) : (
                        <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                          USER
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={cn(
                          "text-[12px] font-medium",
                          u.emailVerified
                            ? "text-[var(--accent-green-text)]"
                            : "text-[var(--text-muted)]",
                        )}
                      >
                        {u.emailVerified ? "Correo verificado" : "Pendiente"}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-mono-tech text-[12px] tabular-nums">
                      {u.ownedStoresCount} tiendas · {u.activeSessionsCount} sesiones
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedUser(u)}
                        className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 py-1 text-[12px] font-semibold text-[var(--text-primary)] cursor-pointer"
                      >
                        Gestionar rol
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {selectedUser ? (
          <aside className="split-card lg:col-span-4 p-6 flex flex-col gap-4 h-fit">
            <div className="border-b border-[var(--border-color)] pb-3">
              <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                Permiso global de cuenta
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                {selectedUser.fullName} ({selectedUser.email})
              </p>
            </div>

            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="role-reason"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                Motivo de auditoría *
              </label>
              <textarea
                id="role-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej. Alta de operador de soporte nivel 2..."
                className="studio-control w-full rounded-xl px-3.5 py-2.5 text-[13px] text-[var(--text-primary)]"
              />
            </div>

            <div className="flex flex-col gap-2">
              {selectedUser.platformRole === "USER" ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    handleRoleChange(selectedUser, "PLATFORM_SUPERADMIN")
                  }
                  className="obsidian-pressable min-h-10 rounded-full bg-[var(--btn-teal-bg)] px-4 text-[12.5px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
                >
                  Otorgar rol PLATFORM_SUPERADMIN
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleRoleChange(selectedUser, "USER")}
                  className="obsidian-pressable min-h-10 rounded-full border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] px-4 text-[12.5px] font-semibold text-[var(--accent-coral-text)] cursor-pointer disabled:opacity-50"
                >
                  Revocar rol a USER estándar
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="min-h-9 rounded-full border border-[var(--border-color)] text-[12px] font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </aside>
        ) : null}
      </div>
    </SplitPageFrame>
  );
}
