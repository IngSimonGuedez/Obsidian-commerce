"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BarChart2,
  Bell,
  Box,
  ChevronDown,
  Compass,
  CreditCard,
  Grid2x2,
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  Puzzle,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Store,
  User,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { AuthenticatedStoreSummary } from "@/modules/identity/auth.service";
import {
  MERCHANT_TEN_SECTIONS,
  buildStoreHref,
  resolveActiveSectionId,
} from "@/modules/merchant-admin/navigation";
import { useVisualAtmosphere } from "@/shared/theme/theme-provider";
import { AtmosphericModeSwitcher } from "@/shared/ui/atmospheric-mode-switcher";
import { cn } from "@/shared/lib/cn";

const SECTION_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  general: LayoutGrid,
  catalog: Box,
  sales: ShoppingCart,
  customers: Users,
  marketing: Megaphone,
  storefront: Compass,
  analytics: BarChart2,
  integrations: Puzzle,
  settings: Settings,
  billing: CreditCard,
};

export interface MerchantWorkspaceShellProps {
  activeStore: {
    id: string;
    slug: string;
    name: string;
    status: "DRAFT" | "ACTIVE" | "SUSPENDED";
    planTier: string;
    defaultCurrencyCode: string;
    countryCode: string;
  };
  memberRole: string;
  user: {
    fullName: string;
    email: string;
  };
  allStores: readonly AuthenticatedStoreSummary[];
  unreadNotificationsCount: number;
  children: React.ReactNode;
}

function computeInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

/**
 * Modern Enterprise Split Dark Header App Shell (`/stores/[storeSlug]/*`):
 * - Horizontal `#161A1C` topbar (`76px`) with 5 primary navigation links + active caret notch (`▼`)
 * - Compact origin-aware `10 Módulos` dropdown revealing the complete SaaS hierarchy
 * - Store switcher pill, 3-atmosphere mode switcher, notifications bell, and 0ms `Ctrl + K` palette
 */
export function MerchantWorkspaceShell({
  activeStore,
  memberRole,
  user,
  allStores,
  unreadNotificationsCount,
  children,
}: MerchantWorkspaceShellProps) {
  const pathname = usePathname() ?? `/stores/${activeStore.slug}`;
  const router = useRouter();
  const { setMode } = useVisualAtmosphere();
  const activeSectionId = resolveActiveSectionId(pathname, activeStore.slug);

  const [modulesOpen, setModulesOpen] = useState(false);
  const [storeMenuOpen, setStoreMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setModulesOpen(false);
    setStoreMenuOpen(false);
    setProfileMenuOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (
        headerRef.current &&
        event.target instanceof Node &&
        !headerRef.current.contains(event.target)
      ) {
        setModulesOpen(false);
        setStoreMenuOpen(false);
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (event.key === "Escape") {
        setCommandOpen(false);
        setModulesOpen(false);
        setStoreMenuOpen(false);
        setProfileMenuOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const primaryTopTabs = useMemo(
    () => [
      {
        id: "general",
        label: "Dashboard",
        icon: LayoutGrid,
        href: buildStoreHref(activeStore.slug, ""),
        live: true,
      },
      {
        id: "catalog",
        label: "Productos",
        icon: Box,
        href: buildStoreHref(activeStore.slug, "/products"),
        live: true,
      },
      {
        id: "sales",
        label: "Pedidos",
        icon: ShoppingBag,
        href: buildStoreHref(activeStore.slug, "/orders"),
        live: false,
        roadmapTag: "Épica 007",
      },
      {
        id: "analytics",
        label: "Analítica",
        icon: BarChart2,
        href: buildStoreHref(activeStore.slug, "/analytics/sales"),
        live: false,
        roadmapTag: "Fase 2 · 011",
      },
      {
        id: "settings",
        label: "Configuración",
        icon: Settings,
        href: buildStoreHref(activeStore.slug, "/settings/general"),
        live: true,
      },
    ],
    [activeStore.slug],
  );

  const commandCommands = useMemo(() => {
    const liveItems = MERCHANT_TEN_SECTIONS.flatMap((section) =>
      section.children
        .filter((child) => child.availableInEpic004)
        .map((child) => ({
          id: child.id,
          label: `${section.label} — ${child.label}`,
          meta: child.catalogRef,
          onRun: () =>
            router.push(buildStoreHref(activeStore.slug, child.relativePath)),
        })),
    );

    const globalItems = [
      {
        id: "switch-store",
        label: "Portafolio multi-tienda — Cambiar de comercio",
        meta: "#026",
        onRun: () => router.push("/stores"),
      },
      {
        id: "new-store",
        label: "Onboarding — Aprovisionar nueva tienda",
        meta: "#027",
        onRun: () => router.push("/onboarding"),
      },
      {
        id: "mode-light",
        label: "Atmósfera — Activar Split Estándar (#161A1C + #FFFFFF)",
        meta: "TEMA",
        onRun: () => setMode("light"),
      },
      {
        id: "mode-obsidian",
        label: "Atmósfera — Activar Modo Oscuro Completo",
        meta: "TEMA",
        onRun: () => setMode("obsidian"),
      },
      {
        id: "mode-eyecare",
        label: "Atmósfera — Activar Protector de Vista (Descanso Ocular)",
        meta: "TEMA",
        onRun: () => setMode("eyecare"),
      },
    ];

    const all = [...liveItems, ...globalItems];
    const q = commandQuery.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q),
    );
  }, [activeStore.slug, commandQuery, router, setMode]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-main)] text-[var(--text-primary)]">
      <a
        href="#merchant-main-stage"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#171B1D]"
      >
        Saltar al contenido principal
      </a>

      {/* Top Horizontal Dark Carbon Command Navbar (#161A1C · 76px) */}
      <header
        ref={headerRef}
        className="sticky top-0 z-30 h-[76px] bg-[var(--bg-header)] text-white border-b border-[var(--border-dark)]"
      >
        <div className="mx-auto flex h-full w-full max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          {/* Left: Brand Identity */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Abrir navegación de tienda"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden flex size-9 items-center justify-center rounded-lg border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] text-[#C8D0D3] hover:text-white cursor-pointer"
            >
              <Menu className="size-4" aria-hidden="true" />
            </button>

            <Link
              href={`/stores/${activeStore.slug}`}
              className="flex items-center gap-2.5 group"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-white text-[#161A1C] shadow-xs">
                <ShoppingBag className="size-4 stroke-[2.2]" aria-hidden="true" />
              </span>
              <span
                className="text-[17px] font-bold tracking-[-0.03em] text-white"
                translate="no"
              >
                OBSIDIAN
              </span>
            </Link>
          </div>

          {/* Center: 5 Primary Horizontal Links + Compact 10-Modules Dropdown */}
          <div className="hidden lg:flex items-center gap-1.5">
            <nav aria-label="Navegación principal del comercio" className="flex items-center gap-1">
              {primaryTopTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeSectionId === tab.id;

                if (!tab.live) {
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        toast.message(tab.label, {
                          description: `Módulo programado en hoja de ruta SDD (${tab.roadmapTag}).`,
                        })
                      }
                      className="inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-[13px] font-medium text-[#98A2A6] hover:text-white transition-colors cursor-pointer"
                    >
                      <Icon className="size-4 stroke-[1.75]" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                }

                return (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[13px] transition-colors",
                      active
                        ? "split-nav-active bg-[var(--bg-header-secondary)] text-white font-semibold border border-[var(--border-dark)]"
                        : "text-[#98A2A6] font-medium hover:text-white",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 stroke-[1.8]",
                        active ? "text-white" : "text-[#8A9498]",
                      )}
                      aria-hidden="true"
                    />
                    <span>{tab.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Compact 10-Module SaaS Menu Trigger */}
            <div className="relative ml-1 pl-2 border-l border-[var(--border-dark)]">
              <button
                type="button"
                aria-expanded={modulesOpen}
                aria-label="Abrir los 10 módulos del SaaS"
                onClick={() => {
                  setModulesOpen((p) => !p);
                  setStoreMenuOpen(false);
                  setProfileMenuOpen(false);
                }}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors cursor-pointer",
                  modulesOpen
                    ? "bg-[var(--bg-header-secondary)] text-white"
                    : "text-[#98A2A6] hover:text-white",
                )}
              >
                <Grid2x2 className="size-4 stroke-[1.75]" aria-hidden="true" />
                <span>Módulos</span>
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-150",
                    modulesOpen ? "rotate-180" : "",
                  )}
                  aria-hidden="true"
                />
              </button>

              {/* Origin-Aware 10-Section SaaS Modules Popover */}
              <div
                aria-hidden={!modulesOpen}
                className={cn(
                  "absolute left-0 top-[calc(100%+10px)] z-50 w-[560px] origin-top-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 text-[var(--text-primary)] shadow-[var(--shadow-soft)] transition-[opacity,transform] duration-150 ease-out",
                  modulesOpen
                    ? "opacity-100 scale-100 pointer-events-auto"
                    : "opacity-0 scale-95 pointer-events-none",
                )}
              >
                <div className="mb-3 flex items-center justify-between border-b border-[var(--border-color)] pb-2.5">
                  <span className="text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                    Arquitectura del Comercio (10 Módulos)
                  </span>
                  <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                    Plan {activeStore.planTier}
                  </span>
                </div>

                <nav
                  aria-label="Menú del comerciante de 10 secciones"
                  className="grid grid-cols-2 gap-2"
                >
                  {MERCHANT_TEN_SECTIONS.map((section) => {
                    const Icon = SECTION_ICONS[section.id] ?? LayoutGrid;
                    const active = activeSectionId === section.id;

                    if (!section.availableInEpic004) {
                      return (
                        <button
                          key={section.id}
                          type="button"
                          onClick={() => {
                            setModulesOpen(false);
                            toast.message(`${section.label} (${section.code})`, {
                              description: `Programado en hoja de ruta SDD: ${section.roadmapTag}.`,
                            });
                          }}
                          className="flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="size-4 shrink-0" aria-hidden="true" />
                            <span className="font-medium">{section.label}</span>
                          </span>
                          <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium">
                            {section.roadmapTag}
                          </span>
                        </button>
                      );
                    }

                    return (
                      <div
                        key={section.id}
                        className={cn(
                          "rounded-xl border p-2.5",
                          active
                            ? "border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/50"
                            : "border-[var(--border-color)] bg-[var(--bg-subtle)]/40",
                        )}
                      >
                        <div className="flex items-center gap-2 px-1 pb-1.5 text-xs font-semibold text-[var(--text-primary)]">
                          <Icon
                            className="size-3.5 text-[var(--accent-teal)]"
                            aria-hidden="true"
                          />
                          <span>{section.label}</span>
                        </div>
                        <div className="flex flex-col gap-0.5">
                          {section.children.map((child) => (
                            <Link
                              key={child.id}
                              href={buildStoreHref(
                                activeStore.slug,
                                child.relativePath,
                              )}
                              onClick={() => setModulesOpen(false)}
                              className="flex items-center justify-between rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--accent-teal-text)] transition-colors"
                            >
                              <span>{child.label}</span>
                              <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                                {child.catalogRef}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </nav>
              </div>
            </div>
          </div>

          {/* Right Utility Cluster inside Dark Header */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Buscador rápido Ctrl + K"
              onClick={() => setCommandOpen(true)}
              className="hidden sm:inline-flex h-9 items-center gap-2 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3 text-xs text-[#98A2A6] hover:text-white transition-colors cursor-pointer"
            >
              <Search className="size-3.5" aria-hidden="true" />
              <kbd className="font-mono-tech text-[10px] text-[#C8D0D3]">
                Ctrl K
              </kbd>
            </button>

            <AtmosphericModeSwitcher
              variant="compact"
              tone="dark-header"
              className="hidden md:inline-flex"
            />

            {/* Store Switcher Pill */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                aria-expanded={storeMenuOpen}
                aria-label="Selector rápido de tienda"
                onClick={() => {
                  setStoreMenuOpen((p) => !p);
                  setModulesOpen(false);
                  setProfileMenuOpen(false);
                }}
                className="inline-flex h-9 max-w-[175px] items-center gap-2 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3 text-xs text-white hover:border-[#495256] transition-colors cursor-pointer"
              >
                <Store className="size-3.5 shrink-0 text-[#98A2A6]" aria-hidden="true" />
                <span className="truncate font-medium">{activeStore.name}</span>
                <ChevronDown className="size-3 shrink-0 text-[#98A2A6]" aria-hidden="true" />
              </button>

              {storeMenuOpen ? (
                <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 origin-top-right rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2 text-[var(--text-primary)] shadow-[var(--shadow-soft)]">
                  <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Tus comercios
                  </p>
                  <div className="flex flex-col gap-0.5">
                    {allStores.map((st) => (
                      <Link
                        key={st.id}
                        href={`/stores/${st.slug}`}
                        onClick={() => setStoreMenuOpen(false)}
                        className={cn(
                          "flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors",
                          st.slug === activeStore.slug
                            ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] font-semibold"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
                        )}
                      >
                        <span className="truncate">{st.name}</span>
                        <span className="font-mono-tech text-[10px]">
                          {st.defaultCurrencyCode}
                        </span>
                      </Link>
                    ))}
                  </div>
                  <div className="mt-1.5 border-t border-[var(--border-color)] pt-1.5 flex flex-col gap-0.5">
                    <Link
                      href="/stores"
                      onClick={() => setStoreMenuOpen(false)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <span>Ver portafolio</span>
                      <Store className="size-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/onboarding"
                      onClick={() => setStoreMenuOpen(false)}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-[var(--accent-teal-text)] hover:bg-[var(--accent-teal-soft)]"
                    >
                      <span>Crear nueva tienda</span>
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Notification Bell with Coral Counter */}
            <Link
              href={`/stores/${activeStore.slug}/notifications`}
              aria-label={`Notificaciones (${unreadNotificationsCount} sin leer)`}
              className="relative flex size-9 items-center justify-center rounded-full text-[#C8D0D3] hover:bg-[var(--bg-header-secondary)] hover:text-white transition-colors"
            >
              <Bell className="size-4 stroke-[1.8]" aria-hidden="true" />
              {unreadNotificationsCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex min-w-4 h-4 items-center justify-center rounded-full bg-[var(--accent-coral)] px-1 font-mono-tech text-[10px] font-bold text-white tabular-nums">
                  {unreadNotificationsCount}
                </span>
              ) : null}
            </Link>

            {/* User Avatar Menu */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={profileMenuOpen}
                aria-label="Menú de usuario"
                onClick={() => {
                  setProfileMenuOpen((p) => !p);
                  setModulesOpen(false);
                  setStoreMenuOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-full p-0.5 hover:bg-[var(--bg-header-secondary)] transition-colors cursor-pointer"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-[#32393C] text-xs font-semibold text-white">
                  {computeInitials(user.fullName)}
                </span>
                <ChevronDown className="hidden sm:block size-3.5 text-[#98A2A6] mr-1" aria-hidden="true" />
              </button>

              {profileMenuOpen ? (
                <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-56 origin-top-right rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2 text-[var(--text-primary)] shadow-[var(--shadow-soft)]">
                  <div className="border-b border-[var(--border-color)] px-2.5 pb-2.5 pt-1">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {user.fullName}
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      {user.email} · {memberRole}
                    </p>
                  </div>
                  <div className="mt-1 flex flex-col gap-0.5">
                    <Link
                      href={`/stores/${activeStore.slug}/account/profile`}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <User className="size-3.5" aria-hidden="true" />
                      <span>Perfil de usuario</span>
                    </Link>
                    <Link
                      href={`/stores/${activeStore.slug}/account/security`}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <Shield className="size-3.5" aria-hidden="true" />
                      <span>Seguridad y sesiones</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-[var(--accent-coral-text)] hover:bg-[var(--accent-coral-soft)] cursor-pointer"
                    >
                      <LogOut className="size-3.5" aria-hidden="true" />
                      <span>Cerrar sesión</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navegación móvil de la tienda"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-50 bg-[var(--scrim-overlay)] lg:hidden overscroll-contain"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-[290px] flex-col justify-between overflow-y-auto bg-[var(--bg-header)] p-5 text-white"
          >
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-[var(--border-dark)] pb-4">
                <span className="text-base font-bold tracking-[-0.02em]">
                  OBSIDIAN · {activeStore.name}
                </span>
                <button
                  type="button"
                  aria-label="Cerrar menú lateral"
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 text-[#98A2A6] hover:text-white"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>

              <AtmosphericModeSwitcher tone="dark-header" />

              <div className="flex flex-col gap-2">
                {MERCHANT_TEN_SECTIONS.map((section) => (
                  <div key={section.id} className="flex flex-col gap-1">
                    <p className="px-2 text-[10px] font-bold uppercase tracking-[0.08em] text-[#858E91]">
                      {section.label}
                    </p>
                    {section.availableInEpic004 ? (
                      section.children.map((child) => (
                        <Link
                          key={child.id}
                          href={buildStoreHref(activeStore.slug, child.relativePath)}
                          onClick={() => setMobileOpen(false)}
                          className="rounded-lg px-2.5 py-2 text-xs text-[#DCE2E5] hover:bg-[var(--bg-header-secondary)]"
                        >
                          {child.label}
                        </Link>
                      ))
                    ) : (
                      <span className="px-2.5 py-1 text-xs text-[#6B7478]">
                        {section.roadmapTag}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Workspace Stage (100% Full-Bleed SplitPageFrame across all store screens) */}
      <main id="merchant-main-stage" className="flex-1">
        {children}
      </main>

      {/* Instant 0ms Contextual Command Palette (Zero Entrance Animation per emil-design-eng) */}
      {commandOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Buscador rápido del comercio"
          onClick={() => setCommandOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--scrim-overlay)] px-4 pt-20 overscroll-contain"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-4 shadow-[var(--shadow-soft)]"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-color)] pb-3">
              <Search className="size-4 text-[var(--accent-teal)] shrink-0" aria-hidden="true" />
              <input
                type="search"
                aria-label="Filtrar comandos de la tienda"
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Ir a Dashboard, Productos, Categorías, Impuestos, Temas…"
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                autoFocus
              />
            </div>

            <div className="mt-2.5 flex max-h-72 flex-col gap-0.5 overflow-y-auto">
              {commandCommands.map((cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => {
                    setCommandOpen(false);
                    setCommandQuery("");
                    cmd.onRun();
                  }}
                  className="flex min-h-10 items-center justify-between gap-3 rounded-xl px-3 text-left text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <span className="font-medium">{cmd.label}</span>
                  <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                    {cmd.meta}
                  </span>
                </button>
              ))}
              {commandCommands.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                  Sin coincidencias para “{commandQuery}”.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
