"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, MailCheck } from "lucide-react";
import { toast } from "sonner";

/**
 * `#105` Store-Isolated Buyer Password Recovery View (`/s/[storeSlug]/account/forgot-password`).
 */
export function StorefrontForgotPasswordView({
  storeSlug,
  storeName,
}: {
  storeSlug: string;
  storeName: string;
}) {
  const [step, setStep] = useState<"REQUEST" | "CONFIRM" | "DONE">("REQUEST");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [neutralNotice, setNeutralNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/s/${storeSlug}/account/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REQUEST", email }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error?.message ?? "No se pudo procesar.");
      }
      setNeutralNotice(payload.message);
      if (payload.devToken) {
        setToken(payload.devToken);
      }
      setStep("CONFIRM");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error de solicitud.");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/s/${storeSlug}/account/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CONFIRM",
          token,
          newPassword,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error?.message ?? "Código inválido o vencido.");
      }
      toast.success(payload.message);
      setStep("DONE");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al restablecer.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-5 py-14">
      <Link
        href={`/s/${storeSlug}/account/login`}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="size-3.5" />
        <span>Volver al acceso de {storeName}</span>
      </Link>

      <div className="split-card mt-5 p-7 flex flex-col gap-5">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
          {step === "DONE" ? (
            <MailCheck className="size-5" />
          ) : (
            <KeyRound className="size-5" />
          )}
        </div>

        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
            Recuperar contraseña de comprador
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            Cuenta exclusiva para tus compras en <strong>{storeName}</strong>.
          </p>
        </div>

        {step === "REQUEST" ? (
          <form onSubmit={handleRequest} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
              <span>Correo registrado en esta tienda</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="cliente@correo.com"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[13.5px]"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full bg-[#161A1C] px-5 text-[13px] font-semibold text-white cursor-pointer"
            >
              {busy ? "Enviando..." : "Solicitar código de recuperación"}
            </button>
          </form>
        ) : null}

        {step === "CONFIRM" ? (
          <form onSubmit={handleConfirm} className="flex flex-col gap-4">
            {neutralNotice ? (
              <p className="rounded-xl bg-[var(--bg-subtle)] p-3 text-[12.5px] text-[var(--text-secondary)]">
                {neutralNotice}
              </p>
            ) : null}

            <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
              <span>Código o token de verificación</span>
              <input
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 font-mono-tech text-[12.5px]"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-[var(--text-primary)]">
              <span>Nueva contraseña (mínimo 8 caracteres)</span>
              <input
                required
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[13.5px]"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
            >
              {busy ? "Actualizando..." : "Confirmar nueva contraseña"}
            </button>
          </form>
        ) : null}

        {step === "DONE" ? (
          <Link
            href={`/s/${storeSlug}/account/login`}
            className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full bg-[#161A1C] px-5 text-[13px] font-semibold text-white"
          >
            Iniciar sesión con mi nueva clave
          </Link>
        ) : null}
      </div>
    </div>
  );
}
