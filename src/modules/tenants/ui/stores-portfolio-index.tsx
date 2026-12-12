"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LogOut, Plus, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { AuthenticatedStoreSummary } from "@/modules/identity/auth.service";
import { AtmosphericModeSwitcher } from "@/shared/ui/atmospheric-mode-switcher";
import { Button, buttonClassName } from "@/shared/ui/button";
import { EditorialEmptyState } from "@/shared/ui/empty-and-loading";
import { StatusBadge } from "@/shared/ui/status-badge";

/**
 * Architectural Portfolio Index (`/stores` — `#026`).
 * Renders the merchant's stores as numbered horizontal architectural rows (`01`, `02`)
 * separated by 1px mineral hairlines, avoiding repetitive SaaS card grids.
 */
export function StoresPortfolioIndex({
  userFullName,
  userEmail,
  emailVerified,
  stores,
  freeStoresOwnedCount,
  maxFreeStores,
}: {
  userFullName: string;
  userEmail: string;
  emailVerified: boolean;
  stores: AuthenticatedStoreSummary[];
  freeStoresOwnedCount: number;
  maxFreeStores: number;
}) {
  const router = useRouter();
  const [issuingVerify, setIssuingVerify] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.message("Sesión cerrada correctamente");
    router.push("/auth/login");
    router.refresh();
  };

  const handleRequestVerify = async () => {
    setIssuingVerify(true);
    try {
      const res = await fetch("/api/auth/me", { method: "POST" });
      const data = await res.json();
      if (data.devVerificationUrl) {
        router.push(data.devVerificationUrl);
        return;
      }
      toast.success("Enlace de verificación enviado a tu correo.");
    } finally {
      setIssuingVerify(false);
    }
  };

  const quotaReached = freeStoresOwnedCount >= maxFreeStores;

  return (
    <div className="min-h-screen px-6 py-9 sm:px-14 sm:py-12 flex flex-col justify-between gap-12">
      <div className="flex flex-col gap-12">
        {/* Top Architectural Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-6">
          <Link href="/" className="inline-flex items-center gap-3">
            <svg viewBox="0 0 36 36" className="size-7 shrink-0" aria-hidden="true">
              <polygon points="18,3 32,11 18,19 4,11" fill="var(--obsidian-turquoise)" />
              <polygon points="4,11 18,19 18,33 4,25" fill="var(--obsidian-slate)" />
              <polygon points="32,11 18,19 18,33 32,25" fill="var(--obsidian-surface-low)" />
            </svg>
            <span className="text-sm font-medium tracking-[-0.02em] text-obsidian-smoke">
              OBSIDIAN · Portafolio de Comercios
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <AtmosphericModeSwitcher variant="compact" />
            <span className="text-obsidian-secondary">
              {userFullName} · <span className="text-obsidian-muted">{userEmail}</span>
            </span>
            {!emailVerified && (
              <button
                type="button"
                disabled={issuingVerify}
                onClick={() => void handleRequestVerify()}
                className="text-obsidian-amber underline underline-offset-4 cursor-pointer"
              >
                {issuingVerify ? "Generando enlace..." : "Verificar correo"}
              </button>
            )}
            <Button variant="architectural" size="sm" onClick={() => void handleLogout()}>
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Salir</span>
            </Button>
          </div>
        </header>

        {/* Asymmetrical Portfolio Masthead */}
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div className="flex flex-col gap-2">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.22em] text-obsidian-muted">
              .026 / Selección Multi-tienda
            </span>
            <h1 className="text-3xl sm:text-[44px] font-light tracking-[-0.03em] text-obsidian-smoke">
              Tus arquitecturas{" "}
              <span className="font-editorial italic text-obsidian-amber font-normal">
                comerciales
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="text-right">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
                Cupo Plan Free
              </p>
              <p className="mt-1 font-mono-tech text-lg text-obsidian-smoke tabular-nums">
                {freeStoresOwnedCount} / {maxFreeStores} tiendas
              </p>
            </div>

            {quotaReached ? (
              <Button
                variant="amber-line"
                onClick={() =>
                  toast.info(
                    "Límite de 2 tiendas Free alcanzado. La mejora a Starter/Pro se activa en Épica 008.",
                  )
                }
              >
                <span>Ampliar cupo con Plan Pro</span>
              </Button>
            ) : (
              <Link
                href="/onboarding"
                className={buttonClassName({ variant: "turquoise" })}
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Nueva tienda</span>
              </Link>
            )}
          </div>
        </div>

        {/* Numbered Ledger Rows */}
        {stores.length === 0 ? (
          <EditorialEmptyState
            coordinate=".026"
            title="Aún no has fundado"
            editorialPhrase="tu primera tienda."
            description="Inicia el estudio guiado de cuatro capítulos para configurar país, divisa ISO 4217 y dirección estética."
            actionLabel="Abrir estudio de onboarding"
            onAction={() => router.push("/onboarding")}
          />
        ) : (
          <div className="border-t border-b border-[var(--hairline-subtle)] divide-y divide-[var(--hairline-subtle)]">
            {stores.map((store, idx) => (
              <div
                key={store.id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-6 py-7 transition-colors hover:bg-obsidian-graphite/35 px-3"
              >
                <div className="flex items-baseline gap-6">
                  <span className="font-mono-tech text-sm text-obsidian-amber tabular-nums">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h2 className="text-2xl font-light tracking-[-0.02em] text-obsidian-smoke">
                      {store.name}
                    </h2>
                    <p className="mt-1 font-mono-tech text-xs text-obsidian-muted">
                      {store.slug}.localhost:3000 · {store.countryCode} ·{" "}
                      {store.defaultCurrencyCode} · Rol {store.role}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  <StatusBadge
                    status={store.status === "ACTIVE" ? "delivered" : "pending"}
                    label={
                      store.status === "ACTIVE"
                        ? "Activa en público"
                        : "Borrador privado"
                    }
                  />

                  <Link
                    href={`/stores/${store.slug}`}
                    className={buttonClassName({ variant: "turquoise", size: "sm" })}
                  >
                    <span>Abrir panel</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline-subtle)] pt-5 text-xs text-obsidian-muted">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="size-4 text-obsidian-turquoise" aria-hidden="true" />
          Cada comercio opera bajo aislamiento estricto por store_id
        </span>
        <Link href="/design-system" className="text-obsidian-secondary hover:text-obsidian-smoke">
          Ver Laboratorio OBSIDIAN →
        </Link>
      </footer>
    </div>
  );
}
