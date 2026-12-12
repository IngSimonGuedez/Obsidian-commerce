"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  Puzzle,
  Search,
  Settings,
  ShoppingCart,
  Store,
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
 * Multi-tenant Merchant Admin App Shell (`/stores/[storeSlug]/*`):
 * - 10 hierarchical sidebar sections (`docs/architecture-overview.md` §4)
 * - Fast multi-store switcher + plan tier indicator
 * - Contextual `Ctrl + K` instant jump palette (0ms open)
 * - Sharp architectural active selection (passes Impeccable craft-floor)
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
    settings: true,
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [storeMenuOpen, setStoreMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");

  useEffect(() => {
    setExpandedSections((prev) => ({ ...prev, [activeSectionId]: true }));
  }, [activeSectionId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (event.key === "Escape") {
        setCommandOpen(false);
        setStoreMenuOpen(false);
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
          onRun: () => router.push(buildStoreHref(activeStore.slug, child.relativePath)),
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
        id: "mode-obsidian",
        label: "Atmósfera — Activar Modo Oscuro OBSIDIAN",
        meta: "TEMA",
        onRun: () => setMode("obsidian"),
      },
      {
        id: "mode-light",
        label: "Atmósfera — Activar Modo Claro Arquitectónico",
        meta: "TEMA",
        onRun: () => setMode("light"),
      },
      {
        id: "mode-eyecare",
        label: "Atmósfera — Activar Modo Protector de Vista (Descanso Ocular)",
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

  const isChildActive = (relativePath: string): boolean => {
    const target = buildStoreHref(activeStore.slug, relativePath);
    if (relativePath === "") {
      return (
        pathname === `/stores/${activeStore.slug}` ||
        pathname === `/stores/${activeStore.slug}/dashboard`
      );
    }
    if (relativePath === "/products") {
      return (
        pathname === target ||
        (pathname.startsWith(`${target}/`) && pathname !== `${target}/new`)
      );
    }
    return pathname === target || pathname.startsWith(`${target}/`);
  };

  const renderSidebar = () => (
    <div className="relative flex h-full flex-col justify-between overflow-y-auto bg-obsidian-deep border-r border-[var(--hairline-subtle)] px-4 py-6">
      <svg
        viewBox="0 0 240 260"
        className="pointer-events-none absolute bottom-0 left-0 w-full opacity-85"
        aria-hidden="true"
      >
        <path
          d="M -20 260 C 10 150, 120 110, 240 135 L 240 260 Z"
          fill="var(--arc-sidebar)"
        />
      </svg>

      <div className="relative z-10 flex flex-col gap-6">
        {/* Brand Header + Fast Store Switcher */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between px-2">
            <Link href={`/stores/${activeStore.slug}`} className="flex items-center gap-2.5">
              <svg viewBox="0 0 36 36" className="size-7 shrink-0" aria-hidden="true">
                <polygon points="18,3 32,11 18,19 4,11" fill="var(--obsidian-turquoise)" />
                <polygon points="4,11 18,19 18,33 4,25" fill="var(--obsidian-slate)" />
                <polygon points="32,11 18,19 18,33 32,25" fill="var(--obsidian-surface-low)" />
              </svg>
              <span className="text-sm font-medium tracking-[-0.02em] text-obsidian-smoke" translate="no">
                OBSIDIAN
              </span>
            </Link>

            <button
              type="button"
              aria-label="Cerrar menú lateral"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden flex size-9 items-center justify-center text-obsidian-muted hover:text-obsidian-smoke"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          {/* Store Switcher & Plan Indicator */}
          <div className="relative">
            <button
              type="button"
              aria-expanded={storeMenuOpen}
              aria-label="Selector rápido de tienda"
              onClick={() => setStoreMenuOpen((prev) => !prev)}
              className="flex w-full items-center justify-between gap-2 border border-[var(--hairline-strong)] bg-obsidian-graphite/75 px-3 py-2.5 text-left transition-colors hover:border-obsidian-blue-gray cursor-pointer"
            >
              <div className="min-w-0 flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "size-1.5 rounded-full shrink-0",
                      activeStore.status === "ACTIVE"
                        ? "bg-obsidian-turquoise"
                        : "bg-obsidian-amber",
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate text-xs font-medium text-obsidian-smoke">
                    {activeStore.name}
                  </span>
                </div>
                <span className="font-mono-tech text-[11px] text-obsidian-muted tabular-nums">
                  Plan {activeStore.planTier} · {activeStore.defaultCurrencyCode}
                </span>
              </div>
              <ChevronDown
                className={cn(
                  "size-3.5 shrink-0 text-obsidian-muted transition-transform duration-150",
                  storeMenuOpen ? "rotate-180" : "",
                )}
                aria-hidden="true"
              />
            </button>

            {storeMenuOpen ? (
              <div className="mt-1 border border-obsidian-blue-gray bg-obsidian-graphite p-1.5 flex flex-col gap-1">
                {allStores.map((st) => (
                  <Link
                    key={st.id}
                    href={`/stores/${st.slug}`}
                    onClick={() => {
                      setStoreMenuOpen(false);
                      setMobileOpen(false);
                    }}
                    className={cn(
                      "flex items-center justify-between gap-2 px-2.5 py-2 text-xs transition-colors",
                      st.slug === activeStore.slug
                        ? "bg-obsidian-slate/70 text-obsidian-smoke font-medium"
                        : "text-obsidian-secondary hover:bg-obsidian-bg/60 hover:text-obsidian-smoke",
                    )}
                  >
                    <span className="truncate">{st.name}</span>
                    <span className="font-mono-tech text-[10px] text-obsidian-muted">
                      {st.defaultCurrencyCode}
                    </span>
                  </Link>
                ))}
                <div className="border-t border-[var(--hairline-subtle)] pt-1 mt-0.5 flex flex-col">
                  <Link
                    href="/stores"
                    onClick={() => setStoreMenuOpen(false)}
                    className="flex items-center justify-between px-2.5 py-2 text-xs text-obsidian-turquoise hover:bg-obsidian-bg/50"
                  >
                    <span>Portafolio de tiendas</span>
                    <Store className="size-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/onboarding"
                    onClick={() => setStoreMenuOpen(false)}
                    className="flex items-center justify-between px-2.5 py-2 text-xs text-obsidian-amber hover:bg-obsidian-bg/50"
                  >
                    <span>Crear nueva tienda</span>
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* 10-Section Hierarchical Merchant Navigation */}
        <nav aria-label="Menú del comerciante de 10 secciones" className="flex flex-col gap-1">
          {MERCHANT_TEN_SECTIONS.map((section) => {
            const Icon = SECTION_ICONS[section.id] ?? LayoutGrid;
            const isSectionActive = activeSectionId === section.id;
            const isExpanded = Boolean(expandedSections[section.id]);

            if (!section.availableInEpic004) {
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() =>
                    toast.message(`${section.label} (${section.code})`, {
                      description: `Programado en hoja de ruta SDD: ${section.roadmapTag}.`,
                    })
                  }
                  className="flex min-h-10 items-center justify-between px-2.5 text-left text-xs text-obsidian-muted hover:text-obsidian-secondary hover:bg-obsidian-bg/45 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="size-3.5 shrink-0 stroke-[1.6] text-obsidian-muted" aria-hidden="true" />
                    <span className="truncate">{section.label}</span>
                  </span>
                  <span className="font-mono-tech text-[10px] text-obsidian-muted">
                    {section.code}
                  </span>
                </button>
              );
            }

            return (
              <div key={section.id} className="flex flex-col">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() =>
                    setExpandedSections((prev) => ({
                      ...prev,
                      [section.id]: !prev[section.id],
                    }))
                  }
                  className={cn(
                    "flex min-h-10 items-center justify-between px-2.5 text-left text-[13px] transition-colors cursor-pointer border",
                    isSectionActive
                      ? "bg-obsidian-graphite/85 border-[var(--hairline-strong)] text-obsidian-smoke font-medium"
                      : "border-transparent text-obsidian-secondary hover:text-obsidian-smoke hover:bg-obsidian-bg/50",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        "size-4 shrink-0 stroke-[1.6]",
                        isSectionActive ? "text-obsidian-turquoise" : "text-obsidian-muted",
                      )}
                      aria-hidden="true"
                    />
                    <span>{section.label}</span>
                  </span>
                  <span className="font-mono-tech text-[11px] text-obsidian-muted">
                    {section.code}
                  </span>
                </button>

                {isExpanded ? (
                  <div className="ml-4 mt-1 mb-1.5 border-l border-[var(--hairline-subtle)] pl-3 flex flex-col gap-0.5">
                    {section.children.map((child) => {
                      const active = isChildActive(child.relativePath);
                      const href = buildStoreHref(activeStore.slug, child.relativePath);
                      return (
                        <Link
                          key={child.id}
                          href={href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setMobileOpen(false)}
                          className={cn(
                            "flex min-h-9 items-center justify-between gap-2 px-2 text-xs transition-colors",
                            active
                              ? "text-obsidian-turquoise font-medium"
                              : "text-obsidian-secondary hover:text-obsidian-smoke",
                          )}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span aria-hidden="true" className="font-mono-tech">
                              {active ? "—" : "·"}
                            </span>
                            <span className="truncate">{child.label}</span>
                          </span>
                          {child.id === "notifications" && unreadNotificationsCount > 0 ? (
                            <span className="rounded-full bg-obsidian-amber/20 px-1.5 py-0.5 font-mono-tech text-[10px] text-obsidian-amber tabular-nums">
                              {unreadNotificationsCount}
                            </span>
                          ) : null}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Operator Footer & Quiet Logout */}
      <div className="relative z-10 mt-6 border-t border-[var(--hairline-subtle)] pt-4 flex items-center justify-between gap-2">
        <Link
          href={`/stores/${activeStore.slug}/account/profile`}
          className="min-w-0 flex items-center gap-2.5 group"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-obsidian-blue-gray bg-obsidian-graphite text-[11px] font-medium text-obsidian-smoke">
            {computeInitials(user.fullName)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-medium text-obsidian-smoke group-hover:text-obsidian-turquoise transition-colors">
              {user.fullName}
            </span>
            <span className="block truncate font-mono-tech text-[10px] text-obsidian-muted">
              Rol {memberRole}
            </span>
          </span>
        </Link>

        <button
          type="button"
          aria-label="Cerrar sesión"
          onClick={() => void handleLogout()}
          className="flex size-9 shrink-0 items-center justify-center text-obsidian-muted hover:text-obsidian-amber transition-colors cursor-pointer"
        >
          <LogOut className="size-4 stroke-[1.6]" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="obsidian-ambient-canvas relative min-h-screen flex overflow-x-clip">
      <a
        href="#merchant-main-stage"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-obsidian-turquoise focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-obsidian-ink"
      >
        Saltar al contenido principal
      </a>

      {/* Sculptural Tonal Background Arcs */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
        aria-hidden="true"
      >
        <path
          d="M 860 -40 C 760 220, 960 430, 1480 470 L 1480 -40 Z"
          fill="var(--arc-sculpt-primary)"
        />
        <path
          d="M 980 -40 C 920 160, 1110 300, 1480 320 L 1480 -40 Z"
          fill="var(--arc-sculpt-secondary)"
        />
      </svg>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen z-20">
        {renderSidebar()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navegación móvil de la tienda"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-[var(--scrim-overlay)] lg:hidden overscroll-contain"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-full w-[272px]"
          >
            {renderSidebar()}
          </div>
        </div>
      ) : null}

      {/* Primary Workspace Stage */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <header className="flex h-20 items-center justify-between gap-4 border-b border-[var(--hairline-subtle)] px-6 sm:px-10">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              aria-label="Abrir navegación de tienda"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden flex size-10 items-center justify-center rounded-full border border-obsidian-blue-gray text-obsidian-secondary hover:text-obsidian-smoke"
            >
              <Menu className="size-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex h-10 w-full items-center justify-between gap-3 rounded-full border border-[var(--hairline-subtle)] bg-obsidian-deep/85 px-4 text-left text-xs text-obsidian-muted transition-colors hover:border-obsidian-blue-gray cursor-pointer"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Search className="size-3.5 text-obsidian-muted shrink-0" aria-hidden="true" />
                <span className="truncate">Ir a sección de {activeStore.name}…</span>
              </span>
              <kbd className="hidden sm:inline-block rounded-full border border-obsidian-slate bg-obsidian-surface px-2.5 py-0.5 font-mono-tech text-[11px] text-obsidian-secondary">
                Ctrl&nbsp;+&nbsp;K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <AtmosphericModeSwitcher variant="compact" />

            <Link
              href={`/stores/${activeStore.slug}/notifications`}
              aria-label={`Notificaciones (${unreadNotificationsCount} sin leer)`}
              className="relative flex size-10 items-center justify-center rounded-full border border-[var(--hairline-subtle)] bg-obsidian-surface text-obsidian-secondary hover:text-obsidian-smoke transition-colors"
            >
              <Bell className="size-4 stroke-[1.5]" aria-hidden="true" />
              {unreadNotificationsCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex min-w-4 h-4 items-center justify-center rounded-full bg-obsidian-amber px-1 font-mono-tech text-[10px] font-medium text-obsidian-ink tabular-nums">
                  {unreadNotificationsCount}
                </span>
              ) : null}
            </Link>

            <Link
              href={`/stores/${activeStore.slug}/account/security`}
              className="hidden sm:inline-flex min-h-9 items-center gap-2 border border-[var(--hairline-subtle)] bg-obsidian-graphite/60 px-3.5 text-xs text-obsidian-secondary hover:text-obsidian-smoke hover:border-obsidian-blue-gray transition-colors"
            >
              <span>Seguridad</span>
            </Link>
          </div>
        </header>

        <main id="merchant-main-stage" className="flex-1 px-6 sm:px-10 pb-16 pt-8">
          {children}
        </main>
      </div>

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
            className="w-full max-w-lg border border-obsidian-blue-gray bg-obsidian-graphite p-4"
          >
            <div className="flex items-center gap-3 border-b border-obsidian-blue-gray pb-3 transition-colors focus-within:border-obsidian-turquoise">
              <Search className="size-4 text-obsidian-turquoise shrink-0" aria-hidden="true" />
              <input
                type="search"
                aria-label="Filtrar comandos de la tienda"
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Buscar panel, impuestos, tickets, sesiones…"
                className="w-full bg-transparent text-sm text-obsidian-smoke placeholder:text-obsidian-muted focus:outline-none"
                autoFocus
              />
            </div>

            <div className="mt-3 flex max-h-72 flex-col gap-1 overflow-y-auto">
              {commandCommands.map((cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => {
                    setCommandOpen(false);
                    setCommandQuery("");
                    cmd.onRun();
                  }}
                  className="flex min-h-10 items-center justify-between gap-3 px-3 text-left text-xs text-obsidian-secondary hover:bg-obsidian-slate/70 hover:text-obsidian-smoke transition-colors cursor-pointer"
                >
                  <span>{cmd.label}</span>
                  <span className="font-mono-tech text-[11px] text-obsidian-muted">
                    {cmd.meta}
                  </span>
                </button>
              ))}
              {commandCommands.length === 0 ? (
                <p className="py-6 text-center text-xs text-obsidian-muted">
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
