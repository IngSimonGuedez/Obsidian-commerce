"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles, User } from "lucide-react";
import { toast } from "sonner";
import { AuthMonolithStage } from "@/modules/identity/ui/auth-monolith-stage";
import { Button } from "@/shared/ui/button";
import {
  HairlineField,
  HairlineInput,
  PasswordStrengthMeter,
} from "@/shared/ui/form-controls";

const PLAN_LABELS: Record<string, string> = {
  free: "Free (US$ 0.00)",
  starter: "Starter (14 días sin tarjeta)",
  professional: "Professional (14 días sin tarjeta)",
  enterprise: "Enterprise (14 días sin tarjeta)",
};

function SelectedPlanNotice() {
  const sp = useSearchParams();
  const rawPlan = sp.get("plan")?.toLowerCase() ?? "";
  const rawInterval = sp.get("interval")?.toLowerCase() ?? "monthly";
  const label = PLAN_LABELS[rawPlan];

  if (!label) return null;

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)] px-4 py-2.5 text-[12px] font-semibold text-[var(--accent-teal-text)]">
      <span className="inline-flex items-center gap-1.5">
        <Sparkles className="size-3.5 shrink-0" />
        <span>Plan preseleccionado: {label}</span>
      </span>
      <span className="font-mono-tech text-[11px] uppercase">
        {rawInterval === "yearly" ? "Anual -20%" : "Mensual"}
      </span>
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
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
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message ?? "No fue posible crear tu cuenta.");
        return;
      }

      if (data.devVerificationUrl) {
        try {
          window.sessionStorage.setItem(
            "obsidian_dev_verify_url",
            data.devVerificationUrl,
          );
        } catch {
          // Ignore sessionStorage restrictions
        }
      }

      toast.success("Cuenta creada. Configuremos tu primera tienda.");
      router.push(data.nextPath ?? "/onboarding");
      router.refresh();
    } catch {
      setErrorMsg("Error de red al registrar la cuenta.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthMonolithStage
      coordinate=".019 / AUTH.REGISTER"
      numeralWatermark="19"
      headlineTop="Construye una marca,"
      headlineEditorial="no otra tienda de plantilla."
      manifesto="Abre hasta dos tiendas gratuitas con aislamiento multi-tenant completo, monedas nativas de Latinoamérica y escaparate de dirección editorial."
      formTitle="Crear cuenta"
      formSubtitle="Sin tarjeta requerida · Pasas directo al estudio de tu primera tienda."
      footerLinks={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>¿Ya operas una tienda en OBSIDIAN?</span>
          <Link
            href="/auth/login"
            className="font-semibold text-[var(--accent-teal-text)] hover:underline"
          >
            Iniciar sesión →
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
        <Suspense fallback={null}>
          <SelectedPlanNotice />
        </Suspense>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--accent-coral)] bg-[var(--accent-coral-soft)] px-4 py-3 text-[12px] font-medium text-[var(--accent-coral-text)]"
          >
            {errorMsg}
          </div>
        )}

        <HairlineField label="Nombre completo" htmlFor="reg-fullname" required>
          <HairlineInput
            id="reg-fullname"
            type="text"
            autoComplete="name"
            leadingIcon={<User className="size-4" />}
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Simón Guédez"
          />
        </HairlineField>

        <HairlineField
          label="Correo corporativo o personal"
          htmlFor="reg-email"
          required
        >
          <HairlineInput
            id="reg-email"
            type="email"
            autoComplete="email"
            leadingIcon={<Mail className="size-4" />}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="simon@marca.com"
          />
        </HairlineField>

        <HairlineField
          label="Contraseña (mínimo 8 caracteres)"
          htmlFor="reg-password"
          required
        >
          <div className="relative flex items-center">
            <HairlineInput
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              leadingIcon={<Lock className="size-4" />}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres seguros"
              className="pr-11"
            />
            <button
              type="button"
              aria-label={
                showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
              }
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
          {password.length > 0 ? (
            <PasswordStrengthMeter password={password} />
          ) : null}
        </HairlineField>

        <Button
          type="submit"
          variant="teal"
          disabled={submitting}
          className="w-full mt-2"
        >
          <span>
            {submitting
              ? "Creando cuenta..."
              : "Continuar al estudio de tienda"}
          </span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </AuthMonolithStage>
  );
}
