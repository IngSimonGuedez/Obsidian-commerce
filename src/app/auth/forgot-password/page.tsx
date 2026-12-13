"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import { AuthDispatchFolio } from "@/modules/identity/ui/auth-monolith-stage";
import { Button } from "@/shared/ui/button";
import { HairlineField, HairlineInput } from "@/shared/ui/form-controls";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message ?? "No se pudo procesar la solicitud.");
        return;
      }

      setConfirmationMessage(data.message);
      setDevResetUrl(data.devResetUrl ?? null);
    } catch {
      setErrorMsg("Error de red al solicitar recuperación.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthDispatchFolio
      coordinate=".021 / AUTH.RECOVERY"
      watermark="21"
      title="Recuperar acceso"
      editorialSubtitle="Emisión segura de enlace temporal (60 min)."
    >
      {confirmationMessage ? (
        <div className="flex flex-col gap-6">
          <p className="text-sm leading-relaxed text-obsidian-smoke">
            {confirmationMessage}
          </p>

          {devResetUrl && (
            <div className="rounded-xl border border-[var(--accent-peach)] bg-[var(--accent-peach-soft)] p-4 flex flex-col gap-2">
              <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--accent-peach-text)]">
                Despacho local de desarrollo (sin SMTP)
              </span>
              <Link
                href={devResetUrl}
                className="text-[12px] font-semibold text-[var(--accent-teal-text)] underline underline-offset-4"
              >
                Abrir enlace de restablecimiento ahora →
              </Link>
            </div>
          )}

          <Button
            variant="architectural"
            onClick={() => {
              setConfirmationMessage(null);
              setDevResetUrl(null);
            }}
          >
            Solicitar para otro correo
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-7" noValidate>
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] px-4 py-3 text-[12px] font-medium text-[var(--accent-coral-text)]"
            >
              {errorMsg}
            </div>
          )}

          <p className="text-xs sm:text-sm leading-relaxed text-obsidian-secondary">
            Ingresa el correo asociado a tu cuenta. Por privacidad, nunca revelamos si una dirección existe públicamente.
          </p>

          <HairlineField label="Correo registrado" htmlFor="forgot-email" required>
            <HairlineInput
              id="forgot-email"
              type="email"
              leadingIcon={<Mail className="size-4" />}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="fundador@marca.com"
            />
          </HairlineField>

          <Button type="submit" variant="teal" disabled={submitting}>
            <span>{submitting ? "Emitiendo enlace..." : "Enviar enlace de recuperación"}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </form>
      )}
    </AuthDispatchFolio>
  );
}
