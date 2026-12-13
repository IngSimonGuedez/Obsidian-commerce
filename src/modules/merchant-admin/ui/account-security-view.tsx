"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Laptop, Lock, ShieldAlert, ShieldCheck, Smartphone } from "lucide-react";
import { toast } from "sonner";
import type { ActiveSessionView } from "@/modules/identity/account.service";
import { Button } from "@/shared/ui/button";
import {
  FormSection,
  HairlineField,
  HairlineInput,
  PasswordStrengthMeter,
} from "@/shared/ui/form-controls";
import { SplitConfirmDialog } from "@/shared/ui/split-confirm-dialog";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

export interface AccountSecurityViewProps {
  storeTimezone: string;
  userEmail: string;
  initialSessions: readonly ActiveSessionView[];
}

/**
 * `#092` Split Enterprise Cryptographic Security & Active Sessions Ledger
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
    } catch {
      toast.error("Error de red al rotar la contraseña.");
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
    } catch {
      toast.error("Error de red al revocar la sesión.");
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAllOthers = async () => {
    try {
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
    } catch {
      toast.error("Error de red al cerrar las sesiones remotas.");
    }
  };

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
              Cuenta · Seguridad y Sesiones (#092)
            </span>
            <h1 className="text-[28px] sm:text-[36px] font-bold leading-tight tracking-[-0.03em] text-white">
              Seguridad y{" "}
              <span className="font-editorial italic font-normal text-[#D8E2E6]">
                Sesiones Activas
              </span>
            </h1>
            <p className="text-[13px] text-[#98A2A6] max-w-2xl">
              Rota tu llave de acceso (`scrypt`) o revoca dispositivos remotos autenticados en tu cuenta ({userEmail}).
            </p>
          </div>

          <Button
            variant="dark-pill"
            disabled={remoteSessionsCount === 0}
            onClick={() => setConfirmMassRevokeOpen(true)}
          >
            <ShieldAlert className="size-4 text-[var(--accent-coral)]" aria-hidden="true" />
            <span>
              Cerrar todas las demás sesiones ({remoteSessionsCount})
            </span>
          </Button>
        </div>
      }
      overlapContent={
        <div className="split-card-floating p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-2xl",
                remoteSessionsCount > 0
                  ? "bg-[var(--accent-peach-soft)] text-[var(--accent-peach-text)]"
                  : "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]",
              )}
            >
              {remoteSessionsCount > 0 ? (
                <ShieldAlert className="size-6 stroke-[1.75]" aria-hidden="true" />
              ) : (
                <ShieldCheck className="size-6 stroke-[1.75]" aria-hidden="true" />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
                  {remoteSessionsCount > 0
                    ? `${remoteSessionsCount} dispositivo(s) remoto(s) autenticado(s)`
                    : "Postura criptográfica óptima · Solo este equipo"}
                </h2>
                <span className="rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[var(--text-secondary)]">
                  scrypt + SHA-256 HttpOnly
                </span>
              </div>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Cada token de sesión se almacena resumido con SHA-256. Ningún token crudo reside en base de datos.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 border-t border-[var(--border-color)] pt-3 lg:border-t-0 lg:pt-0 shrink-0">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                Vigentes
              </span>
              <span className="font-mono-tech text-[22px] font-bold text-[var(--text-primary)] tabular-nums">
                {sessions.length}
              </span>
            </div>
            <div className="h-8 w-px bg-[var(--border-color)]" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                Remotas
              </span>
              <span
                className={cn(
                  "font-mono-tech text-[22px] font-bold tabular-nums",
                  remoteSessionsCount > 0
                    ? "text-[var(--accent-coral-text)]"
                    : "text-[var(--accent-teal-text)]",
                )}
              >
                {remoteSessionsCount}
              </span>
            </div>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-7">
        {/* Stage 1: Password Rotation Card */}
        <form
          onSubmit={(e) => void handlePasswordChange(e)}
          className="split-card p-6 sm:p-8 flex flex-col gap-6"
        >
          <FormSection
            title="Rotación de contraseña"
            description="Al cambiar tu contraseña se invalidan automáticamente todas las sesiones abiertas en otros dispositivos."
            tone="teal"
            badge={
              <span className="rounded-full bg-[var(--bg-header)] px-3 py-1 font-mono-tech text-[10px] font-semibold text-[#7FE0F5]">
                scrypt KDF
              </span>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <HairlineField label="Contraseña actual" htmlFor="sec-current-pw" required>
                <HairlineInput
                  id="sec-current-pw"
                  name="currentPassword"
                  type="password"
                  leadingIcon={<Lock className="size-4" />}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </HairlineField>

              <HairlineField
                label="Nueva contraseña (mín. 8 caracteres)"
                htmlFor="sec-new-pw"
                required
              >
                <HairlineInput
                  id="sec-new-pw"
                  name="newPassword"
                  type="password"
                  leadingIcon={<KeyRound className="size-4" />}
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
                required
                error={
                  confirmPassword.length > 0 && confirmPassword !== newPassword
                    ? "Las contraseñas no coinciden"
                    : undefined
                }
              >
                <HairlineInput
                  id="sec-confirm-pw"
                  name="confirmPassword"
                  type="password"
                  leadingIcon={<KeyRound className="size-4" />}
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </HairlineField>
            </div>

            {newPassword.length > 0 ? (
              <PasswordStrengthMeter password={newPassword} />
            ) : null}
          </FormSection>

          <div className="flex justify-end pt-1">
            <Button variant="teal" size="sm" type="submit" disabled={rotating}>
              <KeyRound className="size-3.5" aria-hidden="true" />
              <span>{rotating ? "Actualizando…" : "Actualizar contraseña"}</span>
            </Button>
          </div>
        </form>

        {/* Stage 2: Active Sessions Table Card */}
        <section className="split-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-color)] bg-[var(--bg-subtle)] px-6 py-4">
            <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
              Dispositivos con sesión vigente ({sessions.length})
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                  <th className="py-3.5 px-6">Dispositivo</th>
                  <th className="py-3.5 px-4">Dirección IP</th>
                  <th className="py-3.5 px-4">Inicio de sesión</th>
                  <th className="py-3.5 px-6 text-right">Estado / Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {sessions.map((sess) => {
                  const isMobileDevice = /mobile|iphone|android|ipad/i.test(
                    `${sess.deviceLabel} ${sess.userAgent ?? ""}`,
                  );
                  return (
                    <tr key={sess.id} className="hover:bg-[var(--bg-subtle)]/50">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "flex size-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-color)]",
                              sess.isCurrent
                                ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                                : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                            )}
                          >
                            {isMobileDevice ? (
                              <Smartphone className="size-4" aria-hidden="true" />
                            ) : (
                              <Laptop className="size-4" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[var(--text-primary)]">
                              {sess.deviceLabel}
                            </p>
                            {sess.userAgent ? (
                              <p className="mt-0.5 max-w-xs truncate font-mono-tech text-[11px] text-[var(--text-muted)]">
                                {sess.userAgent}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono-tech text-[12px] text-[var(--text-secondary)] tabular-nums">
                        {sess.ipAddress ?? "Local"}
                      </td>
                      <td className="py-4 px-4 font-mono-tech text-[12px] text-[var(--text-secondary)] tabular-nums">
                        {formatTimestamp(sess.createdAt)}
                      </td>
                      <td className="py-4 px-6 text-right">
                        {sess.isCurrent ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-teal-text)]">
                            <span
                              className="size-1.5 rounded-full bg-[var(--accent-teal)]"
                              aria-hidden="true"
                            />
                            Sesión actual
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={revokingId === sess.id}
                            onClick={() => void handleRevokeSingle(sess.id)}
                            className="rounded-full bg-[var(--accent-coral-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-coral-text)] hover:opacity-85 transition-opacity cursor-pointer"
                          >
                            {revokingId === sess.id ? "Revocando…" : "Revocar acceso"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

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
    </SplitPageFrame>
  );
}
