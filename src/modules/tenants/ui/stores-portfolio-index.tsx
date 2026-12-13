"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Globe,
  LogOut,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import type { AuthenticatedStoreSummary } from "@/modules/identity/auth.service";
import { AtmosphericModeSwitcher } from "@/shared/ui/atmospheric-mode-switcher";
import { Button, buttonClassName } from "@/shared/ui/button";
import { SplitKpiCard, SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

/**
 * Split Enterprise Multi-Store Portfolio Index (`/stores` — `#026`).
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
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.message("Sesión cerrada correctamente");
      router.push("/auth/login");
      router.refresh();
    } catch {
      toast.error("Error de red al cerrar sesión.");
    }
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
    } catch {
      toast.error("Error de red al solicitar verificación.");
    } finally {
      setIssuingVerify(false);
    }
  };

  const quotaReached = freeStoresOwnedCount >= maxFreeStores;
  const activeStoresCount = stores.filter((s) => s.status === "ACTIVE").length;
  const distinctCurrencies = new Set(stores.map((s) => s.defaultCurrencyCode))
    .size;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Dark Carbon Top Navbar */}
      <header className="sticky top-0 z-30 h-[76px] bg-[var(--bg-header)] text-white border-b border-[var(--border-dark)]">
        <div className="mx-auto flex h-full w-full max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-white text-[#161A1C]">
              <ShoppingBag className="size-4 stroke-[2.2]" aria-hidden="true" />
            </span>
            <span
              className="text-[16px] font-bold tracking-[-0.03em] text-white"
              translate="no"
            >
              OBSIDIAN
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <AtmosphericModeSwitcher variant="compact" tone="dark-header" />
            <span className="hidden md:inline text-[#C8D0D3]">
              {userFullName} · <span className="text-[#858E91]">{userEmail}</span>
            </span>
            {!emailVerified && (
              <button
                type="button"
                disabled={issuingVerify}
                onClick={() => void handleRequestVerify()}
                className="rounded-full bg-[#E97870]/20 px-3 py-1.5 text-[11px] font-semibold text-[#F9A49E] hover:bg-[#E97870]/30 cursor-pointer"
              >
                {issuingVerify ? "Generando enlace..." : "Verificar correo"}
              </button>
            )}
            <Button
              variant="dark-pill"
              size="sm"
              onClick={() => void handleLogout()}
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Salir</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1">
        <SplitPageFrame
          headerContent={
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
                  Portafolio Multi-Tienda (#026)
                </span>
                <h1 className="text-[28px] sm:text-[36px] font-bold leading-tight tracking-[-0.03em] text-white">
                  Tus Comercios Activos
                </h1>
                <p className="text-[13px] text-[#98A2A6] max-w-xl">
                  Cada tienda opera como un tenant independiente con su propia moneda, catálogo, impuestos y escaparate.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {quotaReached ? (
                  <Button
                    variant="white-pill"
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
                    className={buttonClassName({ variant: "white-pill" })}
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    <span>Nueva tienda</span>
                  </Link>
                )}
              </div>
            </div>
          }
          kpiCards={
            <>
              <SplitKpiCard
                label="Comercios Totales"
                value={String(stores.length)}
                deltaText={`${activeStoresCount} publicados en vivo`}
                icon={<Store className="size-5 stroke-[1.75]" />}
                iconTone="teal"
              />
              <SplitKpiCard
                label="Cupo Plan Free"
                value={`${freeStoresOwnedCount} / ${maxFreeStores} tiendas`}
                deltaText={quotaReached ? "Límite Free alcanzado" : "Espacio disponible"}
                trend={quotaReached ? "negative" : "positive"}
                icon={<ShoppingBag className="size-5 stroke-[1.75]" />}
                iconTone="coral"
              />
              <SplitKpiCard
                label="Divisas Configuradas"
                value={String(distinctCurrencies)}
                deltaText="ISO 4217 nativas"
                icon={<Globe className="size-5 stroke-[1.75]" />}
                iconTone="peach"
              />
              <SplitKpiCard
                label="Aislamiento"
                value="100%"
                deltaText="Estricto por store_id"
                icon={<ShieldCheck className="size-5 stroke-[1.75]" />}
                iconTone="teal"
              />
            </>
          }
        >
          {stores.length === 0 ? (
            <div className="split-card p-12 text-center flex flex-col items-center gap-4">
              <div className="flex size-12 items-center justify-center rounded-full bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                <Store className="size-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
                  Aún no has fundado tu primera tienda
                </h2>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)] max-w-md">
                  Inicia el estudio guiado de cuatro capítulos para configurar país, divisa ISO 4217 y dirección estética.
                </p>
              </div>
              <Link
                href="/onboarding"
                className={buttonClassName({ variant: "teal" })}
              >
                <span>Abrir estudio de onboarding</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="split-card overflow-hidden">
              <div className="border-b border-[var(--border-color)] bg-[var(--bg-subtle)] px-6 py-4 flex items-center justify-between">
                <span className="text-[13px] font-bold text-[var(--text-primary)]">
                  Selector de comercios ({stores.length})
                </span>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Acceso directo al panel de administración
                </span>
              </div>

              <div className="divide-y divide-[var(--border-color)]">
                {stores.map((store, idx) => (
                  <div
                    key={store.id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-5 px-6 py-5 hover:bg-[var(--bg-subtle)]/65 transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-teal-soft)] font-mono-tech text-[13px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[var(--text-primary)] truncate">
                          {store.name}
                        </h2>
                        <p className="mt-0.5 font-mono-tech text-[12px] text-[var(--text-secondary)] truncate">
                          {store.slug}.localhost:3000 · {store.countryCode} ·{" "}
                          {store.defaultCurrencyCode} · Rol {store.role}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3.5 shrink-0">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold",
                          store.status === "ACTIVE"
                            ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]"
                            : "bg-[var(--accent-peach-soft)] text-[var(--accent-peach-text)]",
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            store.status === "ACTIVE"
                              ? "bg-[var(--accent-teal)]"
                              : "bg-[var(--accent-peach-text)]",
                          )}
                          aria-hidden="true"
                        />
                        {store.status === "ACTIVE"
                          ? "Activa en público"
                          : "Borrador privado"}
                      </span>

                      <Link
                        href={`/stores/${store.slug}`}
                        className={buttonClassName({ variant: "teal", size: "sm" })}
                      >
                        <span>Abrir panel</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </SplitPageFrame>
      </div>

      <footer className="border-t border-[var(--border-color)] px-6 sm:px-10 py-5 text-[12px] text-[var(--text-secondary)]">
        <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="size-4 text-[var(--accent-teal)]" aria-hidden="true" />
            Cada comercio opera bajo aislamiento estricto por store_id
          </span>
          <Link
            href="/design-system"
            className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-teal)]"
          >
            Ver Sistema de Diseño →
          </Link>
        </div>
      </footer>
    </div>
  );
}
