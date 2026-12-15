"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Palette, Server } from "lucide-react";
import { toast } from "sonner";
import type {
  GlobalProviderRegistryItem,
  GlobalThemeCatalogItem,
} from "@/modules/superadmin/global-themes-providers.service";
import type {
  GlobalProviderStatus,
  PaymentConfigMode,
  SaasPlanTier,
} from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

/**
 * `#127` Superadmin Global Storefront Themes Governance (`/admin/themes`).
 */
export function SuperadminGlobalThemesView({
  initialThemes,
}: {
  initialThemes: readonly GlobalThemeCatalogItem[];
}) {
  const router = useRouter();
  const [themes, setThemes] = useState(initialThemes);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleUpdateTheme(
    theme: GlobalThemeCatalogItem,
    patch: { minPlanTier?: SaasPlanTier; isActive?: boolean },
  ) {
    setBusyId(theme.templateId);
    try {
      const res = await fetch("/api/admin/themes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: theme.templateId,
          minPlanTier: patch.minPlanTier ?? theme.minPlanTier,
          isActive: patch.isActive ?? theme.isActive,
          isFeatured: theme.isFeatured,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo actualizar la plantilla.",
        );
      }
      setThemes(payload.themes);
      toast.success(`Plantilla ${theme.name} actualizada.`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar tema.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
              Catálogo global de plantillas por plan
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
              Controla qué temas oficiales aparecen publicados en /templates (#004) y el plan mínimo requerido.
            </p>
          </div>
          <Link
            href="/templates"
            className="obsidian-pressable inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[12px] font-semibold text-[#171B1D]"
          >
            <span>Ver galería pública /templates</span>
            <ArrowUpRight className="size-3.5 text-[#0787A4]" />
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {themes.map((tpl) => (
          <article
            key={tpl.templateId}
            className="split-card overflow-hidden flex flex-col justify-between"
          >
            <div>
              <img
                src={tpl.previewImageUrl}
                alt={tpl.name}
                className="h-40 w-full object-cover"
              />
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-semibold text-[var(--text-muted)]">
                    <Palette className="size-3.5 text-[var(--accent-teal)]" />
                    {tpl.templateId}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                      tpl.isActive
                        ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                    )}
                  >
                    {tpl.isActive ? "Activa" : "Oculta"}
                  </span>
                </div>

                <h2 className="mt-2 text-[18px] font-bold text-[var(--text-primary)]">
                  {tpl.name}
                </h2>
                <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
                  {tpl.tagline}
                </p>
              </div>
            </div>

            <div className="border-t border-[var(--border-subtle)] p-4 flex items-center justify-between gap-2">
              <select
                aria-label={`Plan mínimo ${tpl.name}`}
                disabled={busyId === tpl.templateId}
                value={tpl.minPlanTier}
                onChange={(e) =>
                  handleUpdateTheme(tpl, {
                    minPlanTier: e.target.value as SaasPlanTier,
                  })
                }
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[12px] font-semibold"
              >
                <option value="FREE">Desde FREE</option>
                <option value="STARTER">Desde STARTER</option>
                <option value="PROFESSIONAL">Desde PROFESSIONAL</option>
                <option value="ENTERPRISE">Solo ENTERPRISE</option>
              </select>

              <button
                type="button"
                disabled={busyId === tpl.templateId}
                onClick={() =>
                  handleUpdateTheme(tpl, { isActive: !tpl.isActive })
                }
                className="text-[12px] font-semibold text-[var(--accent-teal-text)] hover:underline cursor-pointer"
              >
                {tpl.isActive ? "Ocultar" : "Publicar"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#134` Superadmin Global Gateways & Infrastructure Providers (`/admin/providers`).
 */
export function SuperadminGlobalProvidersView({
  initialProviders,
}: {
  initialProviders: readonly GlobalProviderRegistryItem[];
}) {
  const router = useRouter();
  const [providers, setProviders] = useState(initialProviders);
  const [busyCode, setBusyCode] = useState<string | null>(null);

  async function handleUpdateProvider(
    prov: GlobalProviderRegistryItem,
    patch: { mode?: PaymentConfigMode; status?: GlobalProviderStatus },
  ) {
    setBusyCode(prov.providerCode);
    try {
      const res = await fetch("/api/admin/providers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerCode: prov.providerCode,
          mode: patch.mode ?? prov.mode,
          status: patch.status ?? prov.status,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo actualizar el proveedor.",
        );
      }
      setProviders(payload.providers);
      toast.success(`Proveedor ${prov.displayName} actualizado.`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al actualizar proveedor.",
      );
    } finally {
      setBusyCode(null);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-white">
            Pasarelas y proveedores globales de infraestructura
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-header-muted)]">
            Gobierno centralizado de procesadores de cobro SaaS, correo transaccional, certificados ACME SSL y almacenamiento S3/R2.
          </p>
        </div>
      }
    >
      <section className="split-card p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                <th className="pb-3 pr-4">Proveedor / Categoría</th>
                <th className="pb-3 px-3">Cobertura regional</th>
                <th className="pb-3 px-3">Entorno</th>
                <th className="pb-3 pl-3">Estado operativo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {providers.map((prov) => (
                <tr key={prov.providerCode}>
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-2">
                      <Server className="size-4 text-[var(--accent-teal)]" />
                      <span className="font-bold text-[var(--text-primary)]">
                        {prov.displayName}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono-tech text-[11px] text-[var(--text-muted)]">
                      {prov.category} · {prov.endpointHint}
                    </p>
                  </td>
                  <td className="py-4 px-3 text-[var(--text-secondary)]">
                    {prov.regionScope}
                  </td>
                  <td className="py-4 px-3">
                    <select
                      aria-label={`Modo ${prov.displayName}`}
                      disabled={busyCode === prov.providerCode}
                      value={prov.mode}
                      onChange={(e) =>
                        handleUpdateProvider(prov, {
                          mode: e.target.value as PaymentConfigMode,
                        })
                      }
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 font-mono-tech text-[12px]"
                    >
                      <option value="SANDBOX">SANDBOX</option>
                      <option value="LIVE">LIVE</option>
                    </select>
                  </td>
                  <td className="py-4 pl-3">
                    <select
                      aria-label={`Estado ${prov.displayName}`}
                      disabled={busyCode === prov.providerCode}
                      value={prov.status}
                      onChange={(e) =>
                        handleUpdateProvider(prov, {
                          status: e.target.value as GlobalProviderStatus,
                        })
                      }
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[12px] font-semibold"
                    >
                      <option value="OPERATIONAL">OPERATIONAL</option>
                      <option value="DEGRADED">DEGRADED</option>
                      <option value="DISABLED">DISABLED</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </SplitPageFrame>
  );
}
