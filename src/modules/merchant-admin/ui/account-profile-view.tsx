"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Save } from "lucide-react";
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
 * `#091` Operator Identity & Locale Profile:
 * - Sculptural Monogram Folio (`4 cols` naked on `#181B20` canvas)
 * - Graphite Identity Form Slab (`8 cols`)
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
    const res = await fetch("/api/auth/me", { method: "POST" });
    const data = await res.json();
    if (data.devVerificationUrl) {
      router.push(data.devVerificationUrl);
      return;
    }
    toast.success("Te enviamos un nuevo enlace de verificación de correo.");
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
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start max-w-5xl">
      {/* Left 4-Col Naked Sculptural Identity Folio */}
      <section className="lg:col-span-4 flex flex-col gap-6">
        <div className="flex size-20 items-center justify-center rounded-full border border-[var(--frame-amber)] bg-obsidian-graphite text-2xl font-light tracking-[-0.03em] text-obsidian-smoke">
          {getMonogram(fullName)}
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-light tracking-[-0.03em] text-obsidian-smoke">
            {fullName || "Operador"}
            <span className="block font-editorial italic text-obsidian-amber font-normal mt-0.5">
              {activeStoreName}
            </span>
          </h1>
          <p className="font-mono-tech text-xs text-obsidian-muted">
            {initialProfile.email} · Rol {memberRole}
          </p>
        </div>

        <div className="border-t border-[var(--hairline-subtle)] pt-4 flex flex-col gap-3">
          {initialProfile.emailVerified ? (
            <p className="inline-flex items-center gap-2 text-xs text-obsidian-turquoise">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              <span>Correo electrónico verificado</span>
            </p>
          ) : (
            <div className="flex flex-col items-start gap-3">
              <p className="text-xs leading-relaxed text-obsidian-secondary">
                Tu correo electrónico aún no ha sido confirmado. Verifícalo para publicar tiendas en modo público.
              </p>
              <Button
                variant="amber-line"
                size="sm"
                onClick={() => void handleVerifyEmail()}
              >
                <span>Confirmar correo ahora</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Right 8-Col Graphite Form Slab */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="lg:col-span-8 obsidian-elevated-slab rounded-[16px] p-7 sm:p-9 flex flex-col gap-7"
      >
        <h2 className="text-xl font-light tracking-[-0.02em] text-obsidian-smoke">
          Credenciales personales{" "}
          <span className="font-editorial italic text-obsidian-amber font-normal">
            y regionalización
          </span>
        </h2>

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
              className="text-obsidian-muted"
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

        <div className="flex justify-end pt-2">
          <Button variant="turquoise" type="submit" disabled={saving}>
            <Save className="size-4" aria-hidden="true" />
            <span>{saving ? "Guardando…" : "Actualizar perfil"}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
