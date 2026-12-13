"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { AuthDispatchFolio } from "@/modules/identity/ui/auth-monolith-stage";
import { Button, buttonClassName } from "@/shared/ui/button";
import { HairlineField, HairlineInput } from "@/shared/ui/form-controls";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const initialToken = searchParams.get("token") ?? "";

  const [token, setToken] = useState(initialToken);
  const [verifying, setVerifying] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runVerification = async (candidateToken: string) => {
    if (!candidateToken.trim()) return;
    setErrorMsg(null);
    setVerifying(true);

    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: candidateToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message ?? "No se pudo verificar el enlace.");
        return;
      }
      setVerifiedEmail(data.user?.email ?? "Correo confirmado");
      toast.success("Correo verificado. Ya puedes publicar tus tiendas.");
    } catch {
      setErrorMsg("Error de red durante la verificación.");
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (initialToken) {
      void runVerification(initialToken);
    }
  }, [initialToken]);

  return (
    <AuthDispatchFolio
      coordinate=".020 / AUTH.VERIFY_EMAIL"
      watermark="20"
      title="Confirmación de identidad"
      editorialSubtitle="Habilita la publicación pública de tu escaparate."
    >
      {verifiedEmail ? (
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-2.5 rounded-xl bg-[var(--accent-teal-soft)] px-4 py-3 text-[var(--accent-teal-text)]">
            <Check className="size-5" aria-hidden="true" />
            <span className="text-[13px] font-bold">Identidad verificada con éxito</span>
          </div>
          <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
            La cuenta <strong className="text-[var(--text-primary)]">{verifiedEmail}</strong> ya cuenta con autorización para publicar tiendas a producción y recibir pagos reales.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/stores"
              className={buttonClassName({ variant: "teal" })}
            >
              <span>Ir a mis tiendas</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/onboarding"
              className={buttonClassName({ variant: "architectural" })}
            >
              Crear nueva tienda
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runVerification(token);
          }}
          className="flex flex-col gap-6"
        >
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] px-4 py-3 text-[12px] font-medium text-[var(--accent-coral-text)]"
            >
              {errorMsg}
            </div>
          )}

          <p className="text-xs sm:text-sm leading-relaxed text-obsidian-secondary">
            Pega el código de verificación recibido o abre directamente el enlace enviado al registrar tu cuenta.
          </p>

          <HairlineField index="01" label="Token de verificación" htmlFor="verify-token">
            <HairlineInput
              id="verify-token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Código de un solo uso"
              className="font-mono-tech"
            />
          </HairlineField>

          <Button type="submit" variant="teal" disabled={verifying || !token.trim()}>
            <span>{verifying ? "Validando firma..." : "Confirmar correo electrónico"}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </form>
      )}
    </AuthDispatchFolio>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-obsidian-bg" />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
