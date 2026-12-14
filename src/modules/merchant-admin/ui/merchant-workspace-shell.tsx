"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  BarChart2,
  Bell,
  Box,
  ChevronDown,
  Compass,
  CreditCard,
  ExternalLink,
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  Plus,
  Puzzle,
  Search,
  Settings,
  Shield,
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
  type MerchantNavSection,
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

const SIDEBAR_CHAPTERS: readonly {
  title: string;
  sectionIds: readonly string[];
}[] = [
  {
    title: "Operación",
    sectionIds: ["general", "catalog", "sales", "customers"],
  },
  {
    title: "Escaparate & Marca",
    sectionIds: ["storefront", "marketing", "analytics"],
  },
  {
    title: "Gobierno",
    sectionIds: ["integrations", "settings", "billing"],
  },
];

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
 * Custom architectural prism emblem replacing generic shopping-bag clip-art.
 */
function ObsidianPrismMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={cn("size-7 shrink-0", className)}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#1E2428" />
      <path d="M16 5.5L25.5 11V21L16 26.5L6.5 21V11L16 5.5Z" stroke="white" strokeOpacity="0.22" strokeWidth="1.2" />
      <path d="M16 5.5L25.5 11L16 16.5L6.5 11L16 5.5Z" fill="#0787A4" />
      <path d="M16 16.5L25.5 11V21L16 26.5V16.5Z" fill="white" fillOpacity="0.9" />
      <path d="M16 16.5V26.5L6.5 21V11L16 16.5Z" fill="white" fillOpacity="0.35" />
    </svg>
  );
}

/**
 * Art-Directed Lateral Sidebar (`264px`) + Dark Command Header (`76px`):
 * - Scrollbar moved to the far LEFT outer edge (`.sidebar-scroll-left`) with transparent track
 *   so zero white line ever appears between the sidebar and `<main>`.
 * - Chaptered architectural hierarchy, tactile active store tile, and quick creation dock.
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
    general: activeSectionId === "general",
    catalog: activeSectionId === "catalog" || activeSectionId === "general",
    storefront: activeSectionId === "storefront",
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

  const sectionById = useMemo(() => {
    const map = new Map<string, MerchantNavSection>();
    for (const sec of MERCHANT_TEN_SECTIONS) {
      map.set(sec.id, sec);
    }
    return map;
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
            router.push(buildStoreHref(activeStore.slug, child.relativePath.split("?")[0] ?? "")),
        })),
    );

    const globalItems = [
      {
        id: "public-storefront",
        label: "Escaparate público — Abrir tienda del comprador",
        meta: "#094",
        onRun: () => router.push(`/s/${activeStore.slug}`),
      },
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
        label: "Atmósfera — Activar Split Estándar (#161A1C + #F3F5F7)",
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
    const cleanRel = relativePath.split("?")[0] ?? "";
    const full = buildStoreHref(activeStore.slug, cleanRel);
    if (cleanRel === "") {
      return (
        pathname === full ||
        pathname === `${full}/` ||
        pathname === `${full}/dashboard`
      );
    }
    if (cleanRel === "/products" && pathname.endsWith("/products/new")) {
      return false;
    }
    return pathname === full || pathname.startsWith(`${full}/`);
  };

  const renderSidebarNavigation = (onNavigate?: () => void) => (
    <div className="sidebar-scroll-left flex-1 overflow-y-auto py-4">
      <nav
        aria-label="Menú del comerciante de 10 secciones"
        className="px-3.5 flex flex-col gap-5"
      >
        {/* Active Store Studio Tile */}
        <div className="rounded-2xl bg-[var(--sidebar-tile-bg)] border border-[var(--sidebar-tile-border)] p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-teal-soft)] font-mono-tech text-[11px] font-bold text-[var(--accent-teal-text)]">
                {computeInitials(activeStore.name)}
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-[var(--sidebar-ink)] truncate leading-tight">
                  {activeStore.name}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-[var(--sidebar-muted)]">
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      activeStore.status === "ACTIVE"
                        ? "bg-[#229659]"
                        : "bg-[#D99B52]",
                    )}
                    aria-hidden="true"
                  />
                  <span>
                    {activeStore.status === "ACTIVE" ? "En línea" : "Borrador"}
                  </span>
                  <span>·</span>
                  <span className="font-mono-tech">
                    {activeStore.defaultCurrencyCode}
                  </span>
                </p>
              </div>
            </div>

            <Link
              href={`/s/${activeStore.slug}`}
              target="_blank"
              title="Abrir tienda pública"
              aria-label="Abrir tienda pública en pestaña nueva"
              onClick={() => onNavigate?.()}
              className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--sidebar-hover-bg)] text-[var(--sidebar-muted)] hover:bg-[var(--btn-teal-bg)] hover:text-[var(--btn-teal-text)] transition-colors"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* 3 Curated Architectural Chapters */}
        {SIDEBAR_CHAPTERS.map((chapter) => (
          <div key={chapter.title} className="flex flex-col gap-1">
            <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--sidebar-section-label)]">
              {chapter.title}
            </p>

            {chapter.sectionIds.map((secId) => {
              const section = sectionById.get(secId);
              if (!section) return null;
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
                      toast.message(section.label, {
                        description: `Disponible próximamente (${section.roadmapTag}).`,
                      });
                    }}
                    className="group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover-bg)] hover:text-[var(--sidebar-ink)] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className="size-4 shrink-0 stroke-[1.65] opacity-75 group-hover:opacity-100 transition-opacity"
                        aria-hidden="true"
                      />
                      <span className="truncate">{section.label}</span>
                    </span>
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity rounded-full bg-[var(--sidebar-tile-bg)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--sidebar-muted)]">
                      Próx.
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
                      "obsidian-pressable flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors cursor-pointer",
                      sectionActive
                        ? "bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-ink)] font-semibold shadow-xs"
                        : "text-[var(--sidebar-ink)] hover:bg-[var(--sidebar-hover-bg)] font-medium",
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-lg transition-colors",
                          sectionActive
                            ? "bg-[var(--sidebar-active-icon-bg)] text-[var(--sidebar-active-icon)]"
                            : "text-[var(--sidebar-muted)]",
                        )}
                      >
                        <Icon className="size-3.5 stroke-[1.9]" aria-hidden="true" />
                      </span>
                      <span className="truncate">{section.label}</span>
                    </span>

                    <ChevronDown
                      className={cn(
                        "size-3.5 shrink-0 transition-transform duration-150",
                        sectionActive ? "opacity-80" : "text-[var(--sidebar-muted)]",
                        isExpanded ? "rotate-0" : "-rotate-90",
                      )}
                      aria-hidden="true"
                    />
                  </button>

                  <div
                    className="sidebar-subnav-collapse"
                    data-expanded={isExpanded ? "true" : "false"}
                    aria-hidden={!isExpanded}
                  >
                    <div className="sidebar-subnav-inner">
                      {isExpanded ? (
                        <div className="ml-[18px] pl-3.5 border-l border-[var(--sidebar-sub-border)] flex flex-col gap-0.5 py-1">
                          {section.children.map((child) => {
                            const childActive = isChildActive(
                              child.relativePath,
                            );
                            return (
                              <Link
                                key={child.id}
                                href={buildStoreHref(
                                  activeStore.slug,
                                  child.relativePath,
                                )}
                                aria-current={childActive ? "page" : undefined}
                                onClick={() => onNavigate?.()}
                                className={cn(
                                  "relative flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] transition-colors",
                                  childActive
                                    ? "bg-[var(--sidebar-sub-active-bg)] text-[var(--sidebar-sub-active-ink)] font-semibold shadow-2xs"
                                    : "text-[var(--sidebar-muted)] hover:text-[var(--sidebar-ink)] hover:bg-[var(--sidebar-hover-bg)]",
                                )}
                              >
                                <span className="flex items-center gap-2 truncate">
                                  <span
                                    aria-hidden="true"
                                    className={cn(
                                      "size-1.5 rounded-full shrink-0 transition-colors",
                                      childActive
                                        ? "bg-[var(--accent-teal)]"
                                        : "bg-[var(--sidebar-sub-border)]",
                                    )}
                                  />
                                  <span className="truncate">{child.label}</span>
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-main)] text-[var(--text-primary)]">
      <a
        href="#merchant-main-stage"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#171B1D]"
      >
        Saltar al contenido principal
      </a>

      {/* Permanent Lateral Architectural Sidebar (Desktop: 264px, light pewter in Split mode) */}
      <aside className="hidden lg:flex w-[264px] shrink-0 flex-col bg-[var(--bg-sidebar)] text-[var(--sidebar-ink)] border-r border-[var(--sidebar-border)] sticky top-0 h-screen select-none">
        {/* Brand Anchor aligned 1:1 with Top Header height (76px) */}
        <div className="h-[76px] shrink-0 px-5 flex items-center justify-between border-b border-[var(--sidebar-border)]">
          <Link
            href={`/stores/${activeStore.slug}`}
            className="flex items-center gap-3 group min-w-0"
          >
            <ObsidianPrismMark />
            <div className="min-w-0">
              <p
                className="text-[15px] font-bold leading-none tracking-[0.04em] text-[var(--sidebar-ink)]"
                translate="no"
              >
                OBSIDIAN
              </p>
              <p className="mt-1 text-[10.5px] font-medium text-[var(--sidebar-muted)] truncate">
                Commerce Studio
              </p>
            </div>
          </Link>

          <span className="rounded-md bg-[var(--sidebar-tile-bg)] border border-[var(--sidebar-tile-border)] px-1.5 py-0.5 font-mono-tech text-[9.5px] font-semibold text-[var(--sidebar-muted)]">
            {activeStore.planTier}
          </span>
        </div>

        {/* Left-Scrolled Chaptered Navigation */}
        {renderSidebarNavigation()}

        {/* Bottom Quick-Action & Multi-Store Studio Dock */}
        <div className="p-3.5 border-t border-[var(--sidebar-border)] flex flex-col gap-2">
          <Link
            href={`/stores/${activeStore.slug}/products/new`}
            className="obsidian-pressable flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--sidebar-cta-bg)] text-[12px] font-bold text-[var(--sidebar-cta-ink)] hover:opacity-90 transition-opacity"
          >
            <Plus className="size-3.5 stroke-[2.4]" aria-hidden="true" />
            <span>Nueva pieza de catálogo</span>
          </Link>

          <div className="flex items-center justify-between px-1 pt-0.5 text-[11px] text-[var(--sidebar-muted)]">
            <Link
              href="/stores"
              className="inline-flex items-center gap-1 hover:text-[var(--sidebar-ink)] transition-colors"
            >
              <Store className="size-3" aria-hidden="true" />
              <span>Mis tiendas ({allStores.length})</span>
            </Link>
            <Link
              href={`/s/${activeStore.slug}`}
              target="_blank"
              className="inline-flex items-center gap-0.5 font-semibold text-[var(--accent-teal-text)] hover:underline"
            >
              <span>Tienda</span>
              <ArrowUpRight className="size-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Right Column: Sticky Top Dark Header + Seamless Unified Hero & Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          ref={headerRef}
          className="sticky top-0 z-30 h-[76px] bg-[var(--bg-header)] text-white"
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
                <ObsidianPrismMark className="size-6" />
                <span
                  className="text-[15px] font-bold tracking-[0.02em] text-white"
                  translate="no"
                >
                  OBSIDIAN
                </span>
              </Link>

              {/* Quick Command Palette Trigger */}
              <button
                type="button"
                aria-label="Buscador rápido Ctrl + K"
                onClick={() => setCommandOpen(true)}
                className="hidden sm:inline-flex h-10 w-[260px] xl:w-[330px] items-center justify-between gap-3 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-4 text-[12px] text-[#98A2A6] hover:border-[#495256] hover:text-white transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Ir a módulo, pieza o ajuste…</span>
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
                  className="inline-flex h-10 max-w-[210px] items-center gap-2 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3.5 text-[12px] text-white hover:border-[#495256] transition-colors cursor-pointer"
                >
                  <Store className="size-3.5 shrink-0 text-[#5BD2EC]" aria-hidden="true" />
                  <span className="truncate font-medium">{activeStore.name}</span>
                  <ChevronDown className="size-3 shrink-0 text-[#98A2A6]" aria-hidden="true" />
                </button>

                <AnimatePresence>
                  {storeMenuOpen ? (
                    <motion.div
                      initial={{
                        opacity: 0,
                        transform: "scale(0.96) translateY(-4px)",
                      }}
                      animate={{
                        opacity: 1,
                        transform: "scale(1) translateY(0px)",
                      }}
                      exit={{
                        opacity: 0,
                        transform: "scale(0.97) translateY(-4px)",
                        transition: { duration: 0.13, ease: [0.23, 1, 0.32, 1] },
                      }}
                      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                      className="absolute left-0 top-[calc(100%+8px)] z-50 w-64 origin-top-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2 text-[var(--text-primary)] shadow-[var(--shadow-soft)]"
                    >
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
                    </motion.div>
                  ) : null}
                </AnimatePresence>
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
                  <span className="flex size-8 items-center justify-center rounded-full bg-[#2B3337] text-xs font-semibold text-white ring-1 ring-inset ring-white/10">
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

                <AnimatePresence>
                  {profileMenuOpen ? (
                    <motion.div
                      initial={{
                        opacity: 0,
                        transform: "scale(0.96) translateY(-4px)",
                      }}
                      animate={{
                        opacity: 1,
                        transform: "scale(1) translateY(0px)",
                      }}
                      exit={{
                        opacity: 0,
                        transform: "scale(0.97) translateY(-4px)",
                        transition: { duration: 0.13, ease: [0.23, 1, 0.32, 1] },
                      }}
                      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                      className="absolute right-0 top-[calc(100%+8px)] z-50 w-56 origin-top-right rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2 text-[var(--text-primary)] shadow-[var(--shadow-soft)]"
                    >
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
                    </motion.div>
                  ) : null}
                </AnimatePresence>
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
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Navegación móvil de la tienda"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-50 bg-[var(--scrim-overlay)] lg:hidden overscroll-contain"
          >
            <motion.div
              initial={{ transform: "translateX(-100%)" }}
              animate={{ transform: "translateX(0%)" }}
              exit={{ transform: "translateX(-100%)" }}
              transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-[280px] flex-col bg-[var(--bg-sidebar)] text-[var(--sidebar-ink)] border-r border-[var(--sidebar-border)]"
            >
              <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-[var(--sidebar-border)] px-5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ObsidianPrismMark className="size-6" />
                  <span className="text-[14px] font-bold tracking-[0.02em] truncate text-[var(--sidebar-ink)]">
                    {activeStore.name}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Cerrar menú lateral"
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 text-[var(--sidebar-muted)] hover:text-[var(--sidebar-ink)] cursor-pointer"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>

              <div className="px-4 pt-3">
                <AtmosphericModeSwitcher tone="surface" />
              </div>

              {renderSidebarNavigation(() => setMobileOpen(false))}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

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
                placeholder="Ir a Dashboard, Productos, Editor visual, Impuestos…"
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
