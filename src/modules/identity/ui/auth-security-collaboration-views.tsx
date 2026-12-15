"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  MailPlus,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import type { TwoFactorStatusView } from "@/modules/identity/two-factor.service";
import { AuthDispatchFolio } from "@/modules/identity/ui/auth-monolith-stage";
import { Button } from "@/shared/ui/button";
import { HairlineField, HairlineInput } from "@/shared/ui/form-controls";

export function AuthTwoFactorView({
  initialStatus,
  userEmail,
}: {
  initialStatus: TwoFactorStatusView;
  userEmail: string;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [setupData, setSetupData] = useState<{
    secretBase32: string;
    otpauthUri: string;
    backupCodes: readonly string[];
  } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function callApi(payload: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/two-factor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "No se pudo actualizar 2FA.");
        return null;
      }
      return json;
    } finally {
      setBusy(false);
    }
  }

  async function handleBeginSetup() {
    const res = await callApi({ action: "BEGIN_SETUP" });
    if (res?.setup) {
      setSetupData(res.setup);
      toast.success("Secreto TOTP generado. Verifica con un código de 6 dígitos.");
    }
  }

  async function handleConfirmEnable(e: React.FormEvent) {
    e.preventDefault();
    const res = await callApi({ action: "CONFIRM_ENABLE", code });
    if (res?.status) {
      setStatus(res.status);
      setCode("");
      toast.success("Verificación en dos pasos activada.");
    }
  }

  async function handleVerifyOrDisable(action: "VERIFY" | "DISABLE") {
    const res = await callApi({ action, code });
    if (!res) return;
    if (res.status) {
      setStatus(res.status);
      setSetupData(null);
      toast.success("2FA desactivado correctamente.");
    } else if (res.result?.verified) {
      toast.success(
        res.result.usedBackupCode
          ? "Código de respaldo validado (consumido)."
          : "Código TOTP verificado correctamente.",
      );
    }
    setCode("");
  }

  return (
    <AuthDispatchFolio
      coordinate="SEC · #023"
      watermark="2FA"
      title="Verificación en dos pasos (2FA)"
      editorialSubtitle={`Protege el acceso de ${userEmail} con códigos TOTP RFC 6238 y llaves de respaldo de un solo uso.`}
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#E5F4F6] text-[#0787A4]">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <p className="text-[14px] font-bold text-[var(--text-primary)]">
                Estado actual: {status.isEnabled ? "Activo" : "Inactivo"}
              </p>
              <p className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                Códigos de respaldo disponibles: {status.backupCodesRemaining}
              </p>
            </div>
          </div>
          {!status.isEnabled && (
            <Button type="button" onClick={handleBeginSetup} disabled={busy}>
              <KeyRound className="size-4" />
              Generar secreto
            </Button>
          )}
        </div>

        {setupData && (
          <div className="space-y-3 rounded-xl border border-[#0787A4]/30 bg-[#E5F4F6]/40 p-4">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#0787A4]">
              Paso 1 · Configura tu app autenticadora
            </p>
            <p className="font-mono text-[13px] break-all text-[var(--text-primary)]">
              Secreto Base32: <strong>{setupData.secretBase32}</strong>
            </p>
            <p className="font-mono text-[11px] break-all text-[var(--text-secondary)]">
              {setupData.otpauthUri}
            </p>
            <div>
              <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                Códigos de respaldo (guárdalos ahora, se muestran una sola vez):
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {setupData.backupCodes.map((b) => (
                  <code
                    key={b}
                    className="rounded-md border border-[var(--border-subtle)] bg-white px-2.5 py-1 text-center font-mono text-[12px] font-semibold text-[#171B1D]"
                  >
                    {b}
                  </code>
                ))}
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleConfirmEnable} className="space-y-4">
          <HairlineField
            htmlFor="totp-code"
            label={
              status.isEnabled
                ? "Código TOTP de 6 dígitos o código de respaldo"
                : "Ingresa el código de 6 dígitos para activar 2FA"
            }
          >
            <HairlineInput
              id="totp-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Ej. 123456"
              required
            />
          </HairlineField>

          <div className="flex flex-wrap gap-2.5">
            {!status.isEnabled ? (
              <Button type="submit" disabled={busy || !setupData}>
                Confirmar y activar 2FA
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  onClick={() => handleVerifyOrDisable("VERIFY")}
                  disabled={busy}
                >
                  Verificar código
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => handleVerifyOrDisable("DISABLE")}
                  disabled={busy}
                >
                  Desactivar 2FA
                </Button>
              </>
            )}
          </div>
        </form>
        <div className="border-t border-[var(--border-subtle)] pt-4">
          <Link
            href="/stores"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0787A4] hover:underline"
          >
            Volver a mis tiendas
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </AuthDispatchFolio>
  );
}

export function AuthTeamInviteView({
  stores,
}: {
  stores: ReadonlyArray<{ slug: string; name: string }>;
}) {
  const [storeSlug, setStoreSlug] = useState(stores[0]?.slug ?? "");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"ADMIN" | "STAFF">("STAFF");
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!storeSlug) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/stores/${storeSlug}/team-rbac`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "INVITE_MEMBER", email, role }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "No se pudo emitir la invitación.");
        return;
      }
      setInviteUrl(`/auth/accept-invite?token=${json.inviteToken}`);
      setEmail("");
      toast.success("Invitación emitida con enlace seguro de 7 días.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthDispatchFolio
      coordinate="TEAM · #024"
      watermark="INV"
      title="Invitar miembro al equipo"
      editorialSubtitle="Emite un enlace cifrado de un solo uso para incorporar colaboradores con rol específico."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <HairlineField htmlFor="invite-store" label="Tienda destino">
          <select
            id="invite-store"
            value={storeSlug}
            onChange={(e) => setStoreSlug(e.target.value)}
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[13.5px] text-[var(--text-primary)]"
          >
            {stores.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name} ({s.slug})
              </option>
            ))}
          </select>
        </HairlineField>

        <HairlineField htmlFor="invite-email" label="Correo del colaborador">
          <HairlineInput
            id="invite-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="colaborador@empresa.com"
            required
          />
        </HairlineField>

        <HairlineField htmlFor="invite-role" label="Rol asignado">
          <select
            id="invite-role"
            value={role}
            onChange={(e) =>
              setRole(e.target.value as "ADMIN" | "STAFF")
            }
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[13.5px] text-[var(--text-primary)]"
          >
            <option value="ADMIN">ADMIN — Control operativo completo</option>
            <option value="STAFF">STAFF — Catálogo, pedidos y clientes</option>
          </select>
        </HairlineField>

        <Button type="submit" disabled={busy || !storeSlug} className="w-full">
          <MailPlus className="size-4" />
          Emitir invitación
        </Button>

        {inviteUrl && (
          <div className="rounded-xl border border-[#0787A4]/30 bg-[#E5F4F6]/40 p-3.5 text-[12.5px]">
            <p className="font-semibold text-[#0787A4]">
              Enlace de invitación generado:
            </p>
            <code className="mt-1 block break-all font-mono text-[11.5px] text-[var(--text-primary)]">
              {inviteUrl}
            </code>
          </div>
        )}
      </form>
    </AuthDispatchFolio>
  );
}

export function AuthAcceptInviteView({
  initialToken,
  isAuthenticated,
  userEmail,
}: {
  initialToken: string;
  isAuthenticated: boolean;
  userEmail: string | null;
}) {
  const router = useRouter();
  const [token, setToken] = useState(initialToken);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/team-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ACCEPT_INVITE", token }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "No se pudo aceptar la invitación.");
        return;
      }
      setAccepted(true);
      toast.success("¡Te uniste al equipo de la tienda!");
      router.push("/stores");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthDispatchFolio
      coordinate="JOIN · #025"
      watermark="JOIN"
      title="Aceptar invitación de tienda"
      editorialSubtitle={
        isAuthenticated
          ? `Sesión activa como ${userEmail}. Confirma el token para unirte al comercio.`
          : "Inicia sesión o regístrate primero para vincular tu cuenta a la tienda invitante."
      }
    >
      {!isAuthenticated ? (
        <div className="space-y-3">
          <Link
            href="/auth/login"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#161A1C] px-4 text-[13.5px] font-semibold text-white"
          >
            Iniciar sesión para aceptar
            <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : accepted ? (
        <div className="flex items-center gap-2.5 rounded-xl bg-[#E5F4F6] p-4 text-[13.5px] font-semibold text-[#0787A4]">
          <CheckCircle2 className="size-5" />
          Invitación aceptada. Redirigiendo a tus tiendas...
        </div>
      ) : (
        <form onSubmit={handleAccept} className="space-y-4">
          <HairlineField htmlFor="accept-invite-token" label="Token de invitación">
            <HairlineInput
              id="accept-invite-token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Pega el token recibido"
              required
            />
          </HairlineField>
          <Button type="submit" disabled={busy || !token} className="w-full">
            <UserPlus className="size-4" />
            Aceptar y unirme al equipo
          </Button>
        </form>
      )}
    </AuthDispatchFolio>
  );
}
