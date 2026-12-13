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
  ChevronRight,
  Compass,
  CreditCard,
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
 * Modern Enterprise Split Dashboard Shell (`/stores/[storeSlug]/*`):
 * - Permanent lateral `#161A1C` Sidebar (`248px`) housing the canonical 10 SaaS modules
 * - Sticky top `#161A1C` Header (`76px`) with store switcher, `Ctrl + K` search, 3-atmosphere switcher,
 *   notifications bell, and user profile menu
 * - Full-bleed `SplitPageFrame` content stage (`#161A1C` hero + overlapping KPIs + `#FFFFFF` workspace)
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

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    general: true,
    catalog: true,
    settings: activeSectionId === "settings",
  });
  const [storeMenuOpen, setStoreMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setExpandedSections((prev) => ({
      ...prev,
      [activeSectionId]: true,
    }));
    setStoreMenuOpen(false);
    setProfileMenuOpen(false);
    setMobileOpen(false);
  }, [pathname, activeSectionId]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (
        headerRef.current &&
        event.target instanceof Node &&
        !headerRef.current.contains(event.target)
      ) {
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
        setStoreMenuOpen(false);
        setProfileMenuOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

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
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/auth/login");
      router.refresh();
    } catch {
      toast.error("Error de red al cerrar sesión.");
    }
  };

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const isChildActive = (relativePath: string) => {
    const full = buildStoreHref(activeStore.slug, relativePath);
    if (relativePath === "") {
      return (
        pathname === full ||
        pathname === `${full}/` ||
        pathname === `${full}/dashboard`
      );
    }
    return pathname === full || pathname.startsWith(`${full}/`);
  };

  const renderSidebarNavigation = (onNavigate?: () => void) => (
    <nav
      aria-label="Menú del comerciante de 10 secciones"
      className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-1"
    >
      {MERCHANT_TEN_SECTIONS.map((section) => {
        const Icon = SECTION_ICONS[section.id] ?? LayoutGrid;
        const sectionActive = activeSectionId === section.id;
        const isExpanded = Boolean(expandedSections[section.id]);

        if (!section.availableInEpic004) {
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => {
                onNavigate?.();
                toast.message(`${section.label} (${section.code})`, {
                  description: `Programado en hoja de ruta SDD: ${section.roadmapTag}.`,
                });
              }}
              className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[13px] text-[#7D888C] hover:bg-[var(--bg-header-secondary)]/60 hover:text-[#C8D0D3] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="size-4 shrink-0 stroke-[1.7]" aria-hidden="true" />
                <span className="truncate font-medium">{section.label}</span>
              </span>
              <span className="shrink-0 rounded-md bg-[var(--bg-header-secondary)] px-1.5 py-0.5 font-mono-tech text-[9px] text-[#858E91]">
                {section.roadmapTag?.replace("Épica ", "E").replace("Fase 2 · ", "F2·")}
              </span>
            </button>
          );
        }

        return (
          <div key={section.id} className="flex flex-col gap-0.5">
            <button
              type="button"
              aria-expanded={isExpanded}
              onClick={() => toggleSection(section.id)}
              className={cn(
                "relative flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[13px] transition-colors cursor-pointer",
                sectionActive
                  ? "bg-[var(--bg-header-secondary)] text-white font-semibold"
                  : "text-[#A7B1B5] hover:bg-[var(--bg-header-secondary)]/60 hover:text-white font-medium",
              )}
            >
              {sectionActive ? (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[var(--accent-teal)]"
                />
              ) : null}
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={cn(
                    "size-4 shrink-0 stroke-[1.8]",
                    sectionActive ? "text-[#5BD2EC]" : "text-[#858E91]",
                  )}
                  aria-hidden="true"
                />
                <span className="truncate">{section.label}</span>
              </span>
              {isExpanded ? (
                <ChevronDown className="size-3.5 shrink-0 text-[#858E91]" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-3.5 shrink-0 text-[#858E91]" aria-hidden="true" />
              )}
            </button>

            {isExpanded ? (
              <div className="ml-4 pl-3 border-l border-[var(--border-dark)] flex flex-col gap-0.5 py-1">
                {section.children.map((child) => {
                  const childActive = isChildActive(child.relativePath);
                  return (
                    <Link
                      key={child.id}
                      href={buildStoreHref(activeStore.slug, child.relativePath)}
                      aria-current={childActive ? "page" : undefined}
                      onClick={() => onNavigate?.()}
                      className={cn(
                        "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] transition-colors",
                        childActive
                          ? "bg-[#0787A4]/20 text-[#5BD2EC] font-semibold"
                          : "text-[#98A2A6] hover:bg-[var(--bg-header-secondary)]/70 hover:text-white",
                      )}
                    >
                      <span className="truncate">{child.label}</span>
                      <span className="font-mono-tech text-[10px] opacity-60">
                        {child.catalogRef}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-main)] text-[var(--text-primary)]">
      <a
        href="#merchant-main-stage"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#171B1D]"
      >
        Saltar al contenido principal
      </a>

      {/* Permanent Lateral Dark Carbon Sidebar (Desktop: 248px) */}
      <aside className="hidden lg:flex w-[248px] shrink-0 flex-col bg-[var(--bg-header)] text-white border-r border-[var(--border-dark)] sticky top-0 h-screen">
        {/* Brand Anchor aligned 1:1 with Top Header height (76px) */}
        <div className="h-[76px] shrink-0 px-5 flex items-center justify-between border-b border-[var(--border-dark)]">
          <Link
            href={`/stores/${activeStore.slug}`}
            className="flex items-center gap-2.5 group min-w-0"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#161A1C] shadow-xs">
              <ShoppingBag className="size-4 stroke-[2.2]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p
                className="text-[16px] font-bold leading-none tracking-[-0.03em] text-white"
                translate="no"
              >
                OBSIDIAN
              </p>
              <p className="mt-1 text-[10px] font-medium text-[#858E91] truncate">
                Panel del Comerciante
              </p>
            </div>
          </Link>
        </div>

        {/* 10 Canonical Modules Hierarchy */}
        {renderSidebarNavigation()}

        {/* Sidebar Plan & Portfolio Footer */}
        <div className="p-3 border-t border-[var(--border-dark)]">
          <div className="rounded-xl border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-white">
                Plan {activeStore.planTier}
              </span>
              <span className="rounded-full bg-[#0787A4]/25 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-[#5BD2EC]">
                {activeStore.defaultCurrencyCode}
              </span>
            </div>
            <p className="text-[11px] text-[#858E91] truncate">
              {activeStore.name} · {activeStore.countryCode}
            </p>
            <div className="mt-0.5 flex flex-col gap-1">
              <Link
                href={`/s/${activeStore.slug}`}
                target="_blank"
                className="inline-flex items-center justify-between rounded-lg bg-[#0787A4]/20 px-2.5 py-1.5 text-[11px] font-semibold text-[#5BD2EC] hover:bg-[#0787A4]/30 transition-colors"
              >
                <span>Ver tienda pública</span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/stores"
                className="inline-flex items-center justify-between rounded-lg bg-[var(--bg-header)] px-2.5 py-1.5 text-[11px] font-semibold text-[#C8D0D3] hover:text-white transition-colors"
              >
                <span>Portafolio de tiendas</span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Column: Sticky Top Header + Full-Bleed Split Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Dark Carbon Command Header (#161A1C · 76px) */}
        <header
          ref={headerRef}
          className="sticky top-0 z-30 h-[76px] bg-[var(--bg-header)] text-white border-b border-[var(--border-dark)]"
        >
          <div className="mx-auto flex h-full w-full max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
            {/* Left: Mobile Trigger + Quick Search + Store Switcher */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Abrir navegación de tienda"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] text-[#C8D0D3] hover:text-white cursor-pointer"
              >
                <Menu className="size-4" aria-hidden="true" />
              </button>

              <Link
                href={`/stores/${activeStore.slug}`}
                className="lg:hidden flex items-center gap-2 shrink-0"
              >
                <span className="flex size-7 items-center justify-center rounded-lg bg-white text-[#161A1C]">
                  <ShoppingBag className="size-3.5 stroke-[2.2]" aria-hidden="true" />
                </span>
                <span className="text-[15px] font-bold tracking-[-0.03em] text-white" translate="no">
                  OBSIDIAN
                </span>
              </Link>

              {/* Quick Command Palette Trigger */}
              <button
                type="button"
                aria-label="Buscador rápido Ctrl + K"
                onClick={() => setCommandOpen(true)}
                className="hidden sm:inline-flex h-10 w-[260px] xl:w-[320px] items-center justify-between gap-3 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-4 text-[12px] text-[#98A2A6] hover:border-[#495256] hover:text-white transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Buscar en tu tienda…</span>
                </span>
                <kbd className="rounded-md bg-[var(--bg-header)] px-1.5 py-0.5 font-mono-tech text-[10px] text-[#C8D0D3] shrink-0">
                  Ctrl K
                </kbd>
              </button>

              {/* Store Switcher Pill */}
              <div className="relative hidden md:block">
                <button
                  type="button"
                  aria-expanded={storeMenuOpen}
                  aria-label="Selector rápido de tienda"
                  onClick={() => {
                    setStoreMenuOpen((p) => !p);
                    setProfileMenuOpen(false);
                  }}
                  className="inline-flex h-10 max-w-[200px] items-center gap-2 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3.5 text-[12px] text-white hover:border-[#495256] transition-colors cursor-pointer"
                >
                  <Store className="size-3.5 shrink-0 text-[#5BD2EC]" aria-hidden="true" />
                  <span className="truncate font-medium">{activeStore.name}</span>
                  <ChevronDown className="size-3 shrink-0 text-[#98A2A6]" aria-hidden="true" />
                </button>

                {storeMenuOpen ? (
                  <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-64 origin-top-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2 text-[var(--text-primary)] shadow-[var(--shadow-soft)]">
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
            </div>

            {/* Right Utility Cluster inside Dark Header */}
            <div className="flex items-center gap-2.5 shrink-0">
              <AtmosphericModeSwitcher
                variant="compact"
                tone="dark-header"
                className="hidden sm:inline-flex"
              />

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
                    setStoreMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-2 rounded-full p-0.5 pr-1.5 hover:bg-[var(--bg-header-secondary)] transition-colors cursor-pointer"
                >
                  <span className="flex size-8 items-center justify-center rounded-full bg-[#32393C] text-xs font-semibold text-white">
                    {computeInitials(user.fullName)}
                  </span>
                  <span className="hidden xl:block text-left leading-tight">
                    <span className="block text-[12px] font-semibold text-white max-w-[120px] truncate">
                      {user.fullName}
                    </span>
                    <span className="block text-[10px] text-[#858E91]">
                      {memberRole}
                    </span>
                  </span>
                  <ChevronDown className="hidden sm:block size-3.5 text-[#98A2A6]" aria-hidden="true" />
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

        {/* Main Full-Bleed Split Workspace Stage */}
        <main id="merchant-main-stage" className="flex-1">
          {children}
        </main>
      </div>

      {/* Mobile Slide-Over Lateral Drawer */}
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
            className="flex h-full w-[280px] flex-col bg-[var(--bg-header)] text-white border-r border-[var(--border-dark)]"
          >
            <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-[var(--border-dark)] px-5">
              <span className="text-[15px] font-bold tracking-[-0.02em] truncate">
                OBSIDIAN · {activeStore.name}
              </span>
              <button
                type="button"
                aria-label="Cerrar menú lateral"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-[#98A2A6] hover:text-white cursor-pointer"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="px-4 pt-3">
              <AtmosphericModeSwitcher tone="dark-header" />
            </div>

            {renderSidebarNavigation(() => setMobileOpen(false))}
          </div>
        </div>
      ) : null}

      {/* Instant 0ms Contextual Command Palette */}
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
