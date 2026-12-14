"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Settings, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { PlatformGlobalSettingsPayload } from "@/modules/superadmin/superadmin.service";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

interface SuperadminSettingsViewProps {
  initialSettings: PlatformGlobalSettingsPayload;
}

export function SuperadminSettingsView({
  initialSettings,
}: SuperadminSettingsViewProps) {
  const router = useRouter();
  const [form, setForm] =
    useState<PlatformGlobalSettingsPayload>(initialSettings);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platformName: form.platformName,
          supportEmail: form.supportEmail,
          salesEmail: form.salesEmail,
          maintenanceMode: form.maintenanceMode,
          allowNewRegistrations: form.allowNewRegistrations,
          defaultTrialDays: form.defaultTrialDays,
          pastDueGraceDays: form.pastDueGraceDays,
          maxFreeStoresPerOwner: form.maxFreeStoresPerOwner,
          platformAnnouncement: form.platformAnnouncement,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo guardar la configuración.",
        );
      }
      setForm(payload.settings);
      toast.success("Parámetros maestros de plataforma actualizados", {
        description: "Cambio registrado en la bitácora global audit_logs.",
      });
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al guardar ajustes.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="max-w-2xl">
          <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
            Configuración global de la plataforma (`#133`)
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
            Parámetros maestros del SaaS, ventanas de prueba y gracia, apertura de registros y avisos operativos globales.
          </p>
        </div>
      }
      overlapContent={
        <div className="split-card-floating px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[13px] font-semibold text-[var(--text-primary)]">
            <Settings className="size-4 text-[var(--accent-teal)]" />
            <span>
              Estado del sistema:{" "}
              {form.maintenanceMode
                ? "Ventana de mantenimiento activa"
                : "Operación abierta 24/7"}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
            <ShieldCheck className="size-3.5 text-[var(--accent-teal)]" />
            <span>
              Última actualización:{" "}
              {new Date(form.updatedAt).toLocaleString("es-419")}
            </span>
          </span>
        </div>
      }
    >
      <form
        onSubmit={handleSave}
        className="split-card p-6 sm:p-8 flex flex-col gap-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="glob-name"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Nombre oficial de plataforma
            </label>
            <input
              id="glob-name"
              type="text"
              required
              value={form.platformName}
              onChange={(e) =>
                setForm({ ...form, platformName: e.target.value })
              }
              className="studio-control h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="glob-support-email"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Correo maestro de soporte
            </label>
            <input
              id="glob-support-email"
              type="email"
              required
              value={form.supportEmail}
              onChange={(e) =>
                setForm({ ...form, supportEmail: e.target.value })
              }
              className="studio-control h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="glob-sales-email"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Correo maestro comercial
            </label>
            <input
              id="glob-sales-email"
              type="email"
              required
              value={form.salesEmail}
              onChange={(e) => setForm({ ...form, salesEmail: e.target.value })}
              className="studio-control h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="glob-trial-days"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Días de prueba gratuita por defecto
            </label>
            <input
              id="glob-trial-days"
              type="number"
              min={0}
              max={60}
              value={form.defaultTrialDays}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultTrialDays: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="glob-grace-days"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Días de ventana de gracia (`PAST_DUE`)
            </label>
            <input
              id="glob-grace-days"
              type="number"
              min={1}
              max={30}
              value={form.pastDueGraceDays}
              onChange={(e) =>
                setForm({
                  ...form,
                  pastDueGraceDays: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="glob-free-cap"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Máximo de tiendas Free por titular
            </label>
            <input
              id="glob-free-cap"
              type="number"
              min={1}
              max={20}
              value={form.maxFreeStoresPerOwner}
              onChange={(e) =>
                setForm({
                  ...form,
                  maxFreeStoresPerOwner: Math.max(
                    1,
                    Number(e.target.value) || 1,
                  ),
                })
              }
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
            />
          </div>
        </div>

        <div className="studio-field flex flex-col gap-1.5">
          <label
            htmlFor="glob-announcement"
            className="text-[12px] font-semibold text-[var(--text-primary)]"
          >
            Comunicado operativo para paneles de comerciantes (opcional)
          </label>
          <input
            id="glob-announcement"
            type="text"
            maxLength={280}
            value={form.platformAnnouncement ?? ""}
            onChange={(e) =>
              setForm({
                ...form,
                platformAnnouncement: e.target.value || null,
              })
            }
            placeholder="Ej. Ventana programada de actualización de pasarelas domingo 02:00 UTC..."
            className="studio-control h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-color)] pt-5">
          <div className="flex flex-wrap items-center gap-6 text-[13px]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allowNewRegistrations}
                onChange={(e) =>
                  setForm({
                    ...form,
                    allowNewRegistrations: e.target.checked,
                  })
                }
                className="size-4 rounded accent-[var(--accent-teal)]"
              />
              <span>Permitir registro de nuevos comerciantes</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.maintenanceMode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    maintenanceMode: e.target.checked,
                  })
                }
                className="size-4 rounded accent-[var(--accent-coral)]"
              />
              <span>Modo mantenimiento global</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-6 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
          >
            <Save className="size-4" />
            <span>
              {saving ? "Guardando..." : "Guardar parámetros maestros"}
            </span>
          </button>
        </div>
      </form>
    </SplitPageFrame>
  );
}
