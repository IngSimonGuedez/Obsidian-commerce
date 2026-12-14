"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, CheckCircle2, Layers, Save } from "lucide-react";
import { toast } from "sonner";
import type { SuperadminPlatformPlanRow } from "@/modules/superadmin/superadmin.service";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

interface SuperadminPlansViewProps {
  initialPlans: ReadonlyArray<SuperadminPlatformPlanRow>;
}

export function SuperadminPlansView({
  initialPlans,
}: SuperadminPlansViewProps) {
  const router = useRouter();
  const [plans, setPlans] =
    useState<ReadonlyArray<SuperadminPlatformPlanRow>>(initialPlans);
  const [editing, setEditing] = useState<SuperadminPlatformPlanRow>(
    initialPlans[2] ?? initialPlans[0]!,
  );
  const [saving, setSaving] = useState(false);

  async function handleSavePlan(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/plans/${editing.tier}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editing.name,
          tagline: editing.tagline,
          monthlyUsdMinor: editing.monthlyUsdMinor,
          yearlyMonthlyEquivalentUsdMinor:
            editing.yearlyMonthlyEquivalentUsdMinor,
          yearlyTotalUsdMinor: editing.yearlyTotalUsdMinor,
          trialDays: editing.trialDays,
          maxProducts: editing.maxProducts,
          maxTeamMembers: editing.maxTeamMembers,
          maxStoresOwned: editing.maxStoresOwned,
          customDomainAllowed: editing.customDomainAllowed,
          isPubliclyListed: editing.isPubliclyListed,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo actualizar el plan.",
        );
      }
      setPlans(payload.plans);
      const refreshed = payload.plans.find(
        (p: SuperadminPlatformPlanRow) => p.tier === editing.tier,
      );
      if (refreshed) setEditing(refreshed);
      toast.success(`Plan ${editing.name} actualizado`, {
        description:
          "Aplicado a nuevas contrataciones sin alterar contratos activos pactados.",
      });
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al guardar el plan.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRetireAttempt(tier: SuperadminPlatformPlanRow["tier"]) {
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/plans/${tier}`, {
        method: "DELETE",
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo retirar el plan.",
        );
      }
      setPlans(payload.plans);
      toast.success(`Plan ${tier} marcado como legado para nuevas ventas`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Bloqueo al retirar plan.",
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
            Gobierno del catálogo de planes comerciales (`#121`)
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
            Ajusta tarifas USD, períodos de prueba y cupos para nuevas altas. Las suscripciones vigentes conservan su tarifa histórica pactada (`RF-02`).
          </p>
        </div>
      }
      overlapContent={
        <div className="split-card-floating overflow-hidden">
          <div className="grid grid-cols-1 divide-y divide-[var(--border-color)] sm:grid-cols-2 xl:grid-cols-4 xl:divide-x xl:divide-y-0">
            {plans.map((p) => {
              const isSelected = p.tier === editing.tier;
              return (
                <button
                  key={p.tier}
                  type="button"
                  onClick={() => setEditing(p)}
                  className={cn(
                    "p-5 text-left transition-colors cursor-pointer flex flex-col gap-1.5",
                    isSelected
                      ? "bg-[var(--accent-teal-soft)]/55"
                      : "hover:bg-[var(--bg-subtle)]",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-bold text-[var(--text-primary)]">
                      {p.name}
                    </span>
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
                      {p.activeSubscribersCount} tiendas
                    </span>
                  </div>
                  <p className="text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
                    {p.monthlyUsdFormatted}
                    <span className="text-[12px] font-normal text-[var(--text-secondary)]">
                      {" "}
                      / mes
                    </span>
                  </p>
                  <p className="text-[11.5px] text-[var(--text-secondary)]">
                    {p.isPubliclyListed
                      ? "Visible para nuevas ventas"
                      : "Legado / Oculto"}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      }
    >
      <form
        onSubmit={handleSavePlan}
        className="split-card p-6 sm:p-8 flex flex-col gap-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-4">
          <div className="flex items-center gap-2.5">
            <Layers className="size-5 text-[var(--accent-teal)]" />
            <div>
              <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
                Configuración maestra · Plan {editing.tier}
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                Comercios activos en este nivel:{" "}
                <strong className="tabular-nums">
                  {editing.activeSubscribersCount}
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleRetireAttempt(editing.tier)}
            className="obsidian-pressable inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-1.5 text-[12px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-coral)] cursor-pointer"
          >
            <Archive className="size-3.5" />
            <span>Retirar / Eliminar plan (`CB-01`)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="plan-name"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Nombre comercial
            </label>
            <input
              id="plan-name"
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className="studio-control h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5 sm:col-span-2">
            <label
              htmlFor="plan-tagline"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Descripción corta
            </label>
            <input
              id="plan-tagline"
              type="text"
              value={editing.tagline}
              onChange={(e) =>
                setEditing({ ...editing, tagline: e.target.value })
              }
              className="studio-control h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)]"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="plan-monthly"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Precio mensual (centavos USD)
            </label>
            <input
              id="plan-monthly"
              type="number"
              min={0}
              value={editing.monthlyUsdMinor}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  monthlyUsdMinor: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="plan-yearly"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Total anual (centavos USD)
            </label>
            <input
              id="plan-yearly"
              type="number"
              min={0}
              value={editing.yearlyTotalUsdMinor}
              onChange={(e) => {
                const total = Math.max(0, Number(e.target.value) || 0);
                setEditing({
                  ...editing,
                  yearlyTotalUsdMinor: total,
                  yearlyMonthlyEquivalentUsdMinor: Math.round(total / 12),
                });
              }}
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="plan-trial"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Días de prueba gratuita
            </label>
            <input
              id="plan-trial"
              type="number"
              min={0}
              max={90}
              value={editing.trialDays}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  trialDays: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="plan-max-products"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Cupo máximo de productos (vacío = ilimitado)
            </label>
            <input
              id="plan-max-products"
              type="number"
              min={1}
              value={editing.maxProducts ?? ""}
              placeholder="Ilimitado"
              onChange={(e) =>
                setEditing({
                  ...editing,
                  maxProducts:
                    e.target.value.trim() === ""
                      ? null
                      : Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="plan-max-team"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Cupo miembros de equipo
            </label>
            <input
              id="plan-max-team"
              type="number"
              min={1}
              value={editing.maxTeamMembers}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  maxTeamMembers: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="plan-max-stores"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Cupo tiendas por titular
            </label>
            <input
              id="plan-max-stores"
              type="number"
              min={1}
              value={editing.maxStoresOwned}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  maxStoresOwned: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] text-[var(--text-primary)] tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-color)] pt-5">
          <div className="flex flex-wrap items-center gap-5 text-[13px]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isPubliclyListed}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    isPubliclyListed: e.target.checked,
                  })
                }
                className="size-4 rounded accent-[var(--accent-teal)]"
              />
              <span>Visible públicamente para nuevas contrataciones</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.customDomainAllowed}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    customDomainAllowed: e.target.checked,
                  })
                }
                className="size-4 rounded accent-[var(--accent-teal)]"
              />
              <span>Dominio propio habilitado</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-6 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
          >
            <Save className="size-4" />
            <span>{saving ? "Guardando..." : "Guardar condiciones"}</span>
          </button>
        </div>
      </form>
    </SplitPageFrame>
  );
}
