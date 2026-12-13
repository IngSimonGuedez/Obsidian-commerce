"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { AuthMonolithStage } from "@/modules/identity/ui/auth-monolith-stage";
import { Button } from "@/shared/ui/button";
import { HairlineField, HairlineInput } from "@/shared/ui/form-controls";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message ?? "No fue posible iniciar sesión.");
        return;
      }

      toast.success(`Bienvenido de nuevo, ${data.user.fullName}`);
      router.push(data.nextPath ?? "/stores");
      router.refresh();
    } catch {
      setErrorMsg("Error de conexión al verificar credenciales.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthMonolithStage
      coordinate=".018 / AUTH.LOGIN"
      numeralWatermark="18"
      headlineTop="El control silencioso"
      headlineEditorial="de tu comercio global."
      manifesto="Accede a tus tiendas independientes, catálogo multi-divisa e infraestructura financiera desde un único entorno arquitectónico."
      formTitle="Iniciar sesión"
      formSubtitle="Ingresa tus credenciales de comerciante o miembro autorizado."
      footerLinks={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>¿Aún no tienes cuenta en OBSIDIAN?</span>
          <Link
            href="/auth/register"
            className="font-semibold text-[var(--accent-teal-text)] hover:underline"
          >
            Crear cuenta gratuita →
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-7" noValidate>
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] px-4 py-3 text-[12px] font-medium text-[var(--accent-coral-text)]"
          >
            {errorMsg}
          </div>
        )}

        <HairlineField label="Correo electrónico" htmlFor="login-email" required>
          <HairlineInput
            id="login-email"
            type="email"
            autoComplete="email"
            leadingIcon={<Mail className="size-4" />}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="fundador@marca.com"
          />
        </HairlineField>

        <HairlineField label="Contraseña" htmlFor="login-password" required>
          <div className="relative flex items-center">
            <HairlineInput
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              leadingIcon={<Lock className="size-4" />}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="pr-11"
            />
            <button
              type="button"
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-1 flex size-9 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </HairlineField>

        <div className="flex items-center justify-end">
          <Link
            href="/auth/forgot-password"
            className="text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent-teal-text)] transition-colors"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <Button
          type="submit"
          variant="teal"
          disabled={submitting}
          className="w-full"
        >
          <span>{submitting ? "Verificando acceso..." : "Entrar al sistema"}</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </AuthMonolithStage>
  );
}
