"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import type { ActiveSessionView } from "@/modules/identity/account.service";
import { Button } from "@/shared/ui/button";
import { HairlineField, HairlineInput } from "@/shared/ui/form-controls";
import { SplitConfirmDialog } from "@/shared/ui/split-confirm-dialog";

export interface AccountSecurityViewProps {
  storeTimezone: string;
  userEmail: string;
  initialSessions: readonly ActiveSessionView[];
}

/**
 * `#092` Cryptographic Security & Active Sessions Ledger:
 * - Password rotation slab (`scrypt`) invalidating remote sessions automatically
 * - Frameless `auth_sessions` ledger + `SplitConfirmDialog` phrase gate (`REVOCAR`, `CB-02`)
 */
export function AccountSecurityView({
  storeTimezone,
  userEmail,
  initialSessions,
}: AccountSecurityViewProps) {
  const router = useRouter();
  const [sessions, setSessions] = useState<ActiveSessionView[]>([
    ...initialSessions,
  ]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rotating, setRotating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [confirmMassRevokeOpen, setConfirmMassRevokeOpen] = useState(false);

  const remoteSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  const formatTimestamp = (raw: Date | string) => {
    const dt = raw instanceof Date ? raw : new Date(raw);
    return new Intl.DateTimeFormat("es-419", {
      timeZone: storeTimezone,
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(dt);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("La confirmación no coincide con la nueva contraseña.");
      return;
    }

    setRotating(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(
          data.error?.message ?? "No fue posible actualizar tu contraseña.",
        );
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      toast.success(
        `Contraseña actualizada. Sesiones remotas revocadas: ${data.revokedRemoteSessions ?? 0}.`,
      );
      router.refresh();
    } finally {
      setRotating(false);
    }
  };

  const handleRevokeSingle = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      const res = await fetch("/api/account/sessions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope: "single", sessionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo revocar la sesión.");
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      toast.success("Sesión remota invalidada.");
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAllOthers = async () => {
    const res = await fetch("/api/account/sessions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "others" }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(
        data.error?.message ?? "No fue posible cerrar las sesiones remotas.",
      );
      return;
    }
    setSessions((prev) => prev.filter((s) => s.isCurrent));
    toast.success(
      `Se revocaron ${data.revokedCount ?? 0} sesión(es) remota(s). Tu sesión actual sigue activa.`,
    );
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-12 max-w-5xl">
      <header className="max-w-2xl flex flex-col gap-2">
        <h1 className="text-3xl sm:text-4xl font-light tracking-[-0.03em] text-obsidian-smoke">
          Seguridad criptográfica{" "}
          <span className="font-editorial italic text-obsidian-amber font-normal">
            y sesiones activas
          </span>
        </h1>
        <p className="text-sm text-obsidian-secondary">
          Rota tu llave de acceso o revoca de inmediato dispositivos remotos autenticados en tu cuenta ({userEmail}).
        </p>
      </header>

      {/* Stage 1: Password Rotation Slab */}
      <form
        onSubmit={(e) => void handlePasswordChange(e)}
        className="obsidian-elevated-slab rounded-[16px] p-7 sm:p-8 flex flex-col gap-6"
      >
        <h2 className="text-xl font-light tracking-[-0.02em] text-obsidian-smoke">
          Rotación de{" "}
          <span className="font-editorial italic text-obsidian-amber font-normal">
            contraseña
          </span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <HairlineField label="Contraseña actual" htmlFor="sec-current-pw">
            <HairlineInput
              id="sec-current-pw"
              name="currentPassword"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </HairlineField>

          <HairlineField
            label="Nueva contraseña (mín. 8 caracteres)"
            htmlFor="sec-new-pw"
          >
            <HairlineInput
              id="sec-new-pw"
              name="newPassword"
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </HairlineField>

          <HairlineField
            label="Confirmar nueva contraseña"
            htmlFor="sec-confirm-pw"
          >
            <HairlineInput
              id="sec-confirm-pw"
              name="confirmPassword"
              type="password"
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </HairlineField>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <p className="text-xs text-obsidian-muted">
            Al cambiar la contraseña se invalidan automáticamente todas las sesiones abiertas en otros dispositivos.
          </p>
          <Button variant="turquoise" size="sm" type="submit" disabled={rotating}>
            <KeyRound className="size-3.5" aria-hidden="true" />
            <span>{rotating ? "Actualizando…" : "Actualizar contraseña"}</span>
          </Button>
        </div>
      </form>

      {/* Stage 2: Frameless Active Sessions Ledger */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-4">
          <div>
            <h2 className="text-xl font-light tracking-[-0.02em] text-obsidian-smoke">
              Dispositivos con{" "}
              <span className="font-editorial italic text-obsidian-amber font-normal">
                sesión vigente ({sessions.length})
              </span>
            </h2>
          </div>

          <Button
            variant="amber-line"
            size="sm"
            disabled={remoteSessionsCount === 0}
            onClick={() => setConfirmMassRevokeOpen(true)}
          >
            <ShieldAlert className="size-3.5" aria-hidden="true" />
            <span>
              Cerrar todas las demás sesiones ({remoteSessionsCount})
            </span>
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--hairline-subtle)] text-[11px] uppercase tracking-[0.12em] text-obsidian-muted">
                <th className="py-3 pr-4 font-normal">Dispositivo</th>
                <th className="py-3 px-4 font-normal">Dirección IP</th>
                <th className="py-3 px-4 font-normal">Inicio de sesión</th>
                <th className="py-3 pl-4 text-right font-normal">Estado / Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-subtle)]">
              {sessions.map((sess) => (
                <tr key={sess.id}>
                  <td className="py-4 pr-4">
                    <p className="font-medium text-obsidian-smoke">
                      {sess.deviceLabel}
                    </p>
                    {sess.userAgent ? (
                      <p className="mt-0.5 max-w-xs truncate font-mono-tech text-[10px] text-obsidian-muted">
                        {sess.userAgent}
                      </p>
                    ) : null}
                  </td>
                  <td className="py-4 px-4 font-mono-tech text-obsidian-secondary tabular-nums">
                    {sess.ipAddress ?? "Local"}
                  </td>
                  <td className="py-4 px-4 font-mono-tech text-obsidian-secondary tabular-nums">
                    {formatTimestamp(sess.createdAt)}
                  </td>
                  <td className="py-4 pl-4 text-right">
                    {sess.isCurrent ? (
                      <span className="inline-flex items-center gap-2 text-obsidian-turquoise font-medium">
                        <span
                          className="size-1.5 rounded-full bg-obsidian-turquoise"
                          aria-hidden="true"
                        />
                        Sesión actual
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={revokingId === sess.id}
                        onClick={() => void handleRevokeSingle(sess.id)}
                        className="min-h-8 border-b border-obsidian-amber/60 text-obsidian-amber hover:border-obsidian-amber transition-colors cursor-pointer"
                      >
                        {revokingId === sess.id ? "Revocando…" : "Revocar acceso"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <SplitConfirmDialog
        open={confirmMassRevokeOpen}
        onClose={() => setConfirmMassRevokeOpen(false)}
        onConfirm={() => void handleRevokeAllOthers()}
        title="Invalidar todas las sesiones remotas"
        entityLabel={`${userEmail} (${remoteSessionsCount} dispositivo(s) remoto(s))`}
        consequence="Se cerrarán de inmediato todos los navegadores y teléfonos autenticados fuera de esta ventana. Tu sesión actual permanecerá abierta."
        confirmationPhrase="REVOCAR"
        confirmButtonLabel="Revocar sesiones remotas"
      />
    </div>
  );
}
