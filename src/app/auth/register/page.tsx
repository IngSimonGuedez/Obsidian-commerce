"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { AuthMonolithStage } from "@/modules/identity/ui/auth-monolith-stage";
import { Button } from "@/shared/ui/button";
import { HairlineField, HairlineInput } from "@/shared/ui/form-controls";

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
            className="font-medium text-obsidian-turquoise hover:underline"
          >
            Iniciar sesión →
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-7" noValidate>
        {errorMsg && (
          <div
            role="alert"
            className="border-l-2 border-obsidian-amber bg-obsidian-deep/80 px-4 py-3 text-xs text-obsidian-smoke"
          >
            {errorMsg}
          </div>
        )}

        <HairlineField index="01" label="Nombre completo" htmlFor="reg-fullname">
          <HairlineInput
            id="reg-fullname"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Simón Guédez"
          />
        </HairlineField>

        <HairlineField index="02" label="Correo corporativo o personal" htmlFor="reg-email">
          <HairlineInput
            id="reg-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="simon@marca.com"
          />
        </HairlineField>

        <HairlineField
          index="03"
          label="Contraseña (mínimo 8 caracteres)"
          htmlFor="reg-password"
        >
          <div className="relative flex items-center">
            <HairlineInput
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres seguros"
              className="pr-11"
            />
            <button
              type="button"
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-0 flex size-10 items-center justify-center text-obsidian-muted hover:text-obsidian-smoke cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </HairlineField>

        <Button
          type="submit"
          variant="turquoise"
          disabled={submitting}
          className="w-full mt-2"
        >
          <span>
            {submitting ? "Creando cuenta..." : "Continuar al estudio de tienda"}
          </span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </AuthMonolithStage>
  );
}
