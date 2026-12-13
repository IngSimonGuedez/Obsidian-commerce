"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ExternalLink,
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
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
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
                <h1 className="text-[28px] sm:text-[38px] font-bold leading-tight tracking-[-0.03em] text-white">
                  Tus Comercios{" "}
                  <span className="font-editorial italic font-normal text-[#D8E2E6]">
                    Activos
                  </span>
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
          overlapContent={
            <div className="split-card-floating p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
              <div className="flex flex-col gap-2 flex-1 max-w-md">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                    Cupo Plan Free
                  </span>
                  <span className="font-mono-tech font-bold text-[var(--text-primary)] tabular-nums">
                    {freeStoresOwnedCount} / {maxFreeStores} tiendas
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] p-0.5">
                  <div
                    style={{
                      width: `${Math.min(100, Math.round((freeStoresOwnedCount / Math.max(1, maxFreeStores)) * 100))}%`,
                    }}
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      quotaReached
                        ? "bg-[var(--accent-coral)]"
                        : "bg-[var(--accent-teal)]",
                    )}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 text-[12px] text-[var(--text-secondary)] tabular-nums">
                <div>
                  <strong className="font-mono-tech text-[17px] text-[var(--text-primary)]">
                    {stores.length}
                  </strong>{" "}
                  comercios ({activeStoresCount} en público)
                </div>
                <div className="hidden sm:block h-5 w-px bg-[var(--border-color)]" />
                <div>
                  <strong className="font-mono-tech text-[17px] text-[var(--accent-teal-text)]">
                    {distinctCurrencies}
                  </strong>{" "}
                  {distinctCurrencies === 1 ? "divisa ISO 4217" : "divisas ISO 4217"}
                </div>
              </div>
            </div>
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {stores.map((store, idx) => (
                <article
                  key={store.id}
                  className="split-card overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="p-6 flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-editorial italic text-[32px] leading-none text-[var(--text-muted)] select-none">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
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
                    </div>

                    <div>
                      <h2 className="text-[21px] font-bold tracking-[-0.025em] text-[var(--text-primary)] truncate">
                        {store.name}
                      </h2>
                      <p className="mt-1 font-mono-tech text-[12px] text-[var(--text-secondary)] truncate">
                        {store.slug}.localhost:3000
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="rounded-md border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono-tech text-[11px] font-semibold text-[var(--text-primary)]">
                        {store.countryCode} · {store.defaultCurrencyCode}
                      </span>
                      <span className="rounded-md border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                        Rol {store.role}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border-color)] bg-[var(--bg-subtle)]/70 px-6 py-3.5 flex items-center justify-between gap-3">
                    <Link
                      href={`/s/${store.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-teal-text)] transition-colors"
                    >
                      <span>Escaparate público</span>
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </Link>

                    <Link
                      href={`/stores/${store.slug}`}
                      className={buttonClassName({ variant: "teal", size: "sm" })}
                    >
                      <span>Abrir panel</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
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
