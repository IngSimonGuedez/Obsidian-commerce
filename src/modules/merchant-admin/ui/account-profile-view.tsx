"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Save, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { SUPPORTED_PANEL_LOCALES } from "@/modules/identity/panel-locales";
import type { AccountProfileView as AccountProfileDto } from "@/modules/identity/account.service";
import type { SupportedPanelLocale } from "@/shared/db/schema";
import { Button } from "@/shared/ui/button";
import {
  HairlineField,
  HairlineInput,
  HairlineSelect,
} from "@/shared/ui/form-controls";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

const LOCALE_OPTIONS = SUPPORTED_PANEL_LOCALES.map((loc) => ({
  value: loc.code,
  label: loc.label,
}));

function getMonogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export interface AccountProfileViewProps {
  initialProfile: AccountProfileDto;
  activeStoreName: string;
  memberRole: string;
}

/**
 * `#091` Split Enterprise Operator Identity & Locale Profile
 */
export function AccountProfileView({
  initialProfile,
  activeStoreName,
  memberRole,
}: AccountProfileViewProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [phone, setPhone] = useState(initialProfile.phone);
  const [preferredLocale, setPreferredLocale] = useState<SupportedPanelLocale>(
    initialProfile.preferredLocale,
  );
  const [saving, setSaving] = useState(false);

  const handleVerifyEmail = async () => {
    try {
      const res = await fetch("/api/auth/me", { method: "POST" });
      const data = await res.json();
      if (data.devVerificationUrl) {
        router.push(data.devVerificationUrl);
        return;
      }
      toast.success("Te enviamos un nuevo enlace de verificación de correo.");
    } catch {
      toast.error("Error de red al solicitar verificación de correo.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          preferredLocale,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo actualizar tu perfil.");
        return;
      }
      toast.success("Perfil de operador actualizado.");
      router.refresh();
    } catch {
      toast.error("Error de red al actualizar tu perfil.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex items-center gap-5">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-header-secondary)] border border-[var(--border-dark)] text-[22px] font-bold tracking-[-0.02em] text-white">
            {getMonogram(fullName)}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
              Cuenta · Perfil de Operador (#091)
            </span>
            <h1 className="text-[26px] sm:text-[32px] font-bold leading-tight tracking-[-0.03em] text-white">
              {fullName || "Operador"}
            </h1>
            <p className="text-[13px] text-[#98A2A6]">
              {initialProfile.email} · {activeStoreName} ({memberRole})
            </p>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left 4-Col Identity & Verification Status Card */}
        <aside className="split-card lg:col-span-4 p-6 flex flex-col gap-5">
          <div className="border-b border-[var(--border-color)] pb-4">
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Estado de verificación
            </h2>
            <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
              Tu correo maestro respalda la propiedad y publicación pública de tus tiendas.
            </p>
          </div>

          {initialProfile.emailVerified ? (
            <div className="flex items-center gap-2.5 rounded-xl bg-[var(--accent-teal-soft)] px-4 py-3 text-[13px] font-semibold text-[var(--accent-teal-text)]">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              <span>Correo electrónico verificado</span>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3 rounded-xl bg-[var(--accent-peach-soft)] p-4">
              <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--accent-peach-text)]">
                <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
                <span>Verificación pendiente</span>
              </div>
              <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
                Tu correo electrónico aún no ha sido confirmado. Verifícalo para publicar tiendas en modo público.
              </p>
              <Button
                variant="teal"
                size="sm"
                onClick={() => void handleVerifyEmail()}
              >
                <span>Confirmar correo ahora</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          )}
        </aside>

        {/* Right 8-Col Profile Form Card */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="split-card lg:col-span-8 p-6 sm:p-8 flex flex-col gap-6"
        >
          <div className="border-b border-[var(--border-color)] pb-4">
            <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
              Credenciales personales y regionalización
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
              Ajusta tu nombre de operador, teléfono de contacto e idioma preferido del panel.
            </p>
          </div>

          <HairlineField label="Nombre completo" htmlFor="prof-fullname">
            <HairlineInput
              id="prof-fullname"
              name="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              required
            />
          </HairlineField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <HairlineField
              label="Correo de cuenta (identificador maestro)"
              htmlFor="prof-email"
            >
              <HairlineInput
                id="prof-email"
                name="email"
                value={initialProfile.email}
                disabled
                aria-disabled="true"
                className="opacity-70"
              />
            </HairlineField>

            <HairlineField label="Teléfono directo" htmlFor="prof-phone">
              <HairlineInput
                id="prof-phone"
                name="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+57 310 555 0192…"
                autoComplete="tel"
              />
            </HairlineField>
          </div>

          <HairlineField
            label="Idioma y formato regional del panel"
            htmlFor="prof-locale"
          >
            <HairlineSelect
              id="prof-locale"
              name="preferredLocale"
              value={preferredLocale}
              onChange={(e) =>
                setPreferredLocale(e.target.value as SupportedPanelLocale)
              }
              options={LOCALE_OPTIONS}
            />
          </HairlineField>

          <div className="flex justify-end border-t border-[var(--border-color)] pt-5">
            <Button variant="teal" type="submit" disabled={saving}>
              <Save className="size-4" aria-hidden="true" />
              <span>{saving ? "Guardando…" : "Actualizar perfil"}</span>
            </Button>
          </div>
        </form>
      </div>
    </SplitPageFrame>
  );
}
