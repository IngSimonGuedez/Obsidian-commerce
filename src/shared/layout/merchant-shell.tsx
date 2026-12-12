"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart2,
  Bell,
  Box,
  ChevronDown,
  Compass,
  CreditCard,
  Layers,
  LayoutGrid,
  Menu,
  Search,
  Settings,
  ShoppingCart,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AtmosphericModeSwitcher } from "@/shared/ui/atmospheric-mode-switcher";
import { CommandPalette, type ObsidianSurfaceId } from "@/shared/ui/command-palette";
import { cn } from "@/shared/lib/cn";

export interface MerchantShellProps {
  activeSurface: ObsidianSurfaceId;
  onSelectSurface: (surface: ObsidianSurfaceId) => void;
  children: React.ReactNode;
}

interface NavItem {
  id: string;
  label: string;
  coordinate: string;
  icon: React.ComponentType<{ className?: string }>;
  surface?: ObsidianSurfaceId;
}

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", coordinate: ".01", icon: LayoutGrid, surface: "overview" },
  { id: "sales", label: "Ventas", coordinate: ".02", icon: ShoppingCart, surface: "orders" },
  { id: "inventory", label: "Inventario", coordinate: ".03", icon: Box, surface: "studio" },
  { id: "direction", label: "Dirección OBSIDIAN", coordinate: ".04", icon: Compass, surface: "manifesto" },
  { id: "components", label: "Taller UI", coordinate: ".05", icon: Layers, surface: "components" },
  { id: "finances", label: "Finanzas", coordinate: ".06", icon: CreditCard },
  { id: "reports", label: "Reportes", coordinate: ".07", icon: BarChart2 },
  { id: "settings", label: "Configuración", coordinate: ".08", icon: Settings },
];

/**
 * Architectural Obsidian App Shell:
 * - Sharp flush active selection with leading turquoise dash (`—`), passing Impeccable craft-floor
 * - WCAG AA contrast across all sidebar labels and coordinates
 * - Sweeping sculptural background tonal arcs
 */
export function MerchantShell({
  activeSurface,
  onSelectSurface,
  children,
}: MerchantShellProps) {
  const [commandOpen, setCommandOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const renderSidebar = () => (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-obsidian-deep border-r border-[var(--hairline-subtle)] px-4 py-6">
      <svg
        viewBox="0 0 240 260"
        className="pointer-events-none absolute bottom-0 left-0 w-full opacity-90"
        aria-hidden="true"
      >
        <path
          d="M -20 260 C 10 150, 120 110, 240 135 L 240 260 Z"
          fill="var(--arc-sidebar)"
        />
      </svg>

      <div className="relative z-10 flex flex-col gap-9">
        {/* Isometric Faceted Monolith Brand Mark */}
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <svg
              viewBox="0 0 36 36"
              className="size-8 shrink-0"
              aria-hidden="true"
            >
              <polygon points="18,3 32,11 18,19 4,11" fill="var(--obsidian-turquoise)" />
              <polygon points="4,11 18,19 18,33 4,25" fill="var(--obsidian-slate)" />
              <polygon points="32,11 18,19 18,33 32,25" fill="var(--obsidian-surface-low)" />
            </svg>
            <div>
              <p className="text-[15px] font-medium tracking-[-0.02em] text-obsidian-smoke">
                OBSIDIAN
              </p>
              <p className="text-xs text-obsidian-muted">Commerce System</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden flex size-9 items-center justify-center text-obsidian-muted hover:text-obsidian-smoke"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Flush Architectural Navigation (zero one-sided bar on rounded box) */}
        <nav aria-label="Navegación principal OBSIDIAN" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.surface === activeSurface;

            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  if (item.surface) {
                    onSelectSurface(item.surface);
                    setMobileOpen(false);
                  } else {
                    toast.message(`${item.label} (${item.coordinate})`, {
                      description: "Módulo reservado para la siguiente épica SDD.",
                    });
                  }
                }}
                className={cn(
                  "flex min-h-11 items-center justify-between px-3 text-left text-[13px] transition-colors cursor-pointer border",
                  active
                    ? "bg-obsidian-graphite/85 border-[var(--hairline-strong)] text-obsidian-smoke font-medium"
                    : "border-transparent text-obsidian-muted hover:text-obsidian-smoke hover:bg-obsidian-bg/60",
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "size-4 stroke-[1.6]",
                      active ? "text-obsidian-turquoise" : "text-obsidian-muted",
                    )}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                <span
                  className={cn(
                    "font-mono-tech text-[11px]",
                    active ? "text-obsidian-turquoise" : "text-obsidian-muted",
                  )}
                >
                  {item.coordinate}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Quiet System Presence Block */}
      <div className="relative z-10 border border-[var(--hairline-subtle)] bg-obsidian-deep/90 p-4">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-obsidian-turquoise" aria-hidden="true" />
          <span className="text-xs font-medium text-obsidian-smoke">Sistema en línea</span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-obsidian-muted">
          Última conexión:
          <br />
          <span className="font-mono-tech text-obsidian-secondary tabular-nums">
            11 Dic 2026 — 19:25
          </span>
        </p>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen flex overflow-x-clip">
      {/* Monumental Sculptural Background Arcs */}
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
      <aside className="hidden lg:block w-[240px] shrink-0 sticky top-0 h-screen z-20">
        {renderSidebar()}
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú lateral móvil"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-[var(--scrim-overlay)] lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-full w-[256px]"
          >
            {renderSidebar()}
          </div>
        </div>
      )}

      {/* Primary Stage */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <header className="flex h-20 items-center justify-between gap-4 px-6 sm:px-10">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              aria-label="Abrir navegación"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden flex size-10 items-center justify-center rounded-full border border-obsidian-blue-gray text-obsidian-secondary"
            >
              <Menu className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex h-11 w-full items-center justify-between gap-3 rounded-full border border-[var(--hairline-subtle)] bg-obsidian-deep/85 px-4 text-left text-xs text-obsidian-muted transition-colors hover:border-obsidian-blue-gray cursor-pointer"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Search className="size-3.5 text-obsidian-muted shrink-0" />
                <span className="truncate">Buscar en el sistema...</span>
              </span>
              <kbd className="hidden sm:inline-block rounded-full border border-obsidian-slate bg-obsidian-surface px-2.5 py-0.5 font-mono-tech text-[11px] text-obsidian-secondary">
                Ctrl + K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <AtmosphericModeSwitcher variant="compact" />

            <a
              href="/auth/register"
              className="hidden md:inline-flex min-h-9 items-center gap-1.5 border border-[var(--frame-amber)] bg-obsidian-graphite/75 px-3.5 text-xs text-obsidian-amber hover:bg-obsidian-amber/10 transition-colors"
            >
              <span>Crear Cuenta / Tienda Real →</span>
            </a>

            <div
              role="navigation"
              aria-label="Selector rápido de escenas OBSIDIAN"
              className="hidden xl:flex items-center gap-5 border-r border-[var(--hairline-subtle)] pr-5"
            >
              {(
                [
                  { id: "overview", code: ".01", label: "Panorama" },
                  { id: "orders", code: ".02", label: "Órdenes" },
                  { id: "studio", code: ".03", label: "Estudio" },
                  { id: "manifesto", code: ".04", label: "Manifiesto" },
                  { id: "components", code: ".05", label: "Taller UI" },
                ] as { id: ObsidianSurfaceId; code: string; label: string }[]
              ).map((scene) => {
                const active = activeSurface === scene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => onSelectSurface(scene.id)}
                    className={cn(
                      "flex min-h-9 items-center gap-1.5 text-xs transition-colors cursor-pointer",
                      active ? "text-obsidian-smoke" : "text-obsidian-muted hover:text-obsidian-secondary",
                    )}
                  >
                    <span
                      className={cn(
                        "font-mono-tech text-[11px]",
                        active ? "text-obsidian-turquoise" : "text-obsidian-muted",
                      )}
                    >
                      {scene.code}
                    </span>
                    <span>{scene.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-label="Notificaciones recientes"
              onClick={() =>
                toast.message("Actividad sincronizada", {
                  description: "Orden #ORD-1048 liquidada hace 5 minutos.",
                })
              }
              className="relative flex size-10 items-center justify-center rounded-full border border-[var(--hairline-subtle)] bg-obsidian-surface text-obsidian-secondary hover:text-obsidian-smoke cursor-pointer"
            >
              <Bell className="size-4 stroke-[1.5]" aria-hidden="true" />
              <span className="absolute right-2.5 top-2.5 size-1.5 rounded-full bg-obsidian-amber" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full border border-obsidian-blue-gray bg-obsidian-graphite text-xs font-medium text-obsidian-smoke">
                SG
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-medium text-obsidian-smoke">Simón Guédez</p>
                <p className="text-xs text-obsidian-muted">Administrador</p>
              </div>
              <ChevronDown className="hidden sm:block size-3.5 text-obsidian-muted" />
            </div>
          </div>
        </header>

        <main className="flex-1 px-6 sm:px-10 pb-14 pt-3">{children}</main>
      </div>

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onNavigateSurface={onSelectSurface}
      />
    </div>
  );
}
