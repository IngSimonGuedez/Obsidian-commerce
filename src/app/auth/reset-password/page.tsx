"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, KeyRound, Lock } from "lucide-react";
import { toast } from "sonner";
import { AuthDispatchFolio } from "@/modules/identity/ui/auth-monolith-stage";
import { Button } from "@/shared/ui/button";
import {
  HairlineField,
  HairlineInput,
  PasswordStrengthMeter,
} from "@/shared/ui/form-controls";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialToken = searchParams.get("token") ?? "";

  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message ?? "No fue posible restablecer la contraseña.");
        return;
      }

      toast.success("Contraseña actualizada y sesiones previas cerradas.");
      router.push("/auth/login");
    } catch {
      setErrorMsg("Error de red al guardar la nueva contraseña.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthDispatchFolio
      coordinate=".022 / AUTH.RESET_PASSWORD"
      watermark="22"
      title="Nueva credencial"
      editorialSubtitle="Revoca sesiones anteriores de forma automática."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-7" noValidate>
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] px-4 py-3 text-[12px] font-medium text-[var(--accent-coral-text)] flex flex-col gap-2"
          >
            <span>{errorMsg}</span>
            <Link
              href="/auth/forgot-password"
              className="font-semibold text-[var(--accent-teal-text)] underline"
            >
              Solicitar un nuevo enlace →
            </Link>
          </div>
        )}

        <HairlineField label="Token de autorización" htmlFor="reset-token" required>
          <HairlineInput
            id="reset-token"
            leadingIcon={<KeyRound className="size-4" />}
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Token de un solo uso"
            className="font-mono-tech"
          />
        </HairlineField>

        <HairlineField
          label="Nueva contraseña (mínimo 8 caracteres)"
          htmlFor="reset-new-password"
          required
        >
          <HairlineInput
            id="reset-new-password"
            type="password"
            autoComplete="new-password"
            leadingIcon={<Lock className="size-4" />}
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nueva clave maestra"
          />
          {newPassword.length > 0 ? (
            <PasswordStrengthMeter password={newPassword} />
          ) : null}
        </HairlineField>

        <Button type="submit" variant="teal" disabled={submitting}>
          <span>{submitting ? "Actualizando..." : "Guardar nueva contraseña"}</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </AuthDispatchFolio>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-obsidian-bg" />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
