"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart2,
  Bell,
  Box,
  ChevronDown,
  Compass,
  CreditCard,
  LayoutGrid,
  Menu,
  Search,
  Settings,
  ShoppingCart,
  X,
} from "lucide-react";
import { toast } from "sonner";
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
  { id: "finances", label: "Finanzas", coordinate: ".05", icon: CreditCard },
  { id: "reports", label: "Reportes", coordinate: ".06", icon: BarChart2 },
  { id: "settings", label: "Configuración", coordinate: ".07", icon: Settings },
];

/**
 * Architectural Obsidian App Shell featuring:
 * - Custom 3D isometric monolith emblem
 * - 2px Controlled Turquoise (`#19C8C0`) left active rail (zero loud blue pills)
 * - Sweeping sculptural background tonal arcs inspired by Reference 1 (`NovaERP`)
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
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#13161B] border-r border-[var(--hairline-subtle)] px-4 py-6">
      {/* Sculptural Bottom Tonal Arc inside Sidebar (NovaERP detail) */}
      <svg
        viewBox="0 0 240 260"
        className="pointer-events-none absolute bottom-0 left-0 w-full opacity-90"
        aria-hidden="true"
      >
        <path
          d="M -20 260 C 10 150, 120 110, 240 135 L 240 260 Z"
          fill="#181C23"
        />
      </svg>

      <div className="relative z-10 flex flex-col gap-10">
        {/* Isometric Faceted Monolith Brand Mark */}
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <svg
              viewBox="0 0 36 36"
              className="size-8 shrink-0"
              aria-hidden="true"
            >
              <polygon points="18,3 32,11 18,19 4,11" fill="#19C8C0" />
              <polygon points="4,11 18,19 18,33 4,25" fill="#282F3A" />
              <polygon points="32,11 18,19 18,33 32,25" fill="#1C222B" />
            </svg>
            <div>
              <p className="text-[15px] font-medium tracking-[-0.02em] text-[#D9DEE5]">
                OBSIDIAN
              </p>
              <p className="text-[11px] text-[#65707D]">Commerce System</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-[#65707D] hover:text-[#D9DEE5]"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Hairline Rail Navigation */}
        <nav aria-label="Navegación principal OBSIDIAN" className="flex flex-col gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.surface === activeSurface;

            return (
              <button
                key={item.id}
                type="button"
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
                  "relative flex items-center justify-between rounded-r-[10px] py-2.5 pl-4 pr-3 text-left text-[13px] transition-colors cursor-pointer",
                  active
                    ? "bg-[#20242B]/85 text-[#D9DEE5] font-medium"
                    : "text-[#65707D] hover:text-[#D9DEE5] hover:bg-[#181B20]/60",
                )}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1.5 w-[2px] bg-[#19C8C0]"
                  />
                )}
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "size-4 stroke-[1.6]",
                      active ? "text-[#19C8C0]" : "text-[#65707D]",
                    )}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                <span className="font-mono-tech text-[10px] text-[#4C5560]">
                  {item.coordinate}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Quiet System Presence Card (Replaces cheesy Pro Plan upsell) */}
      <div className="relative z-10 rounded-[14px] border border-[var(--hairline-subtle)] bg-[#151920]/90 p-4">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-[#19C8C0]" aria-hidden="true" />
          <span className="text-xs font-medium text-[#D9DEE5]">Sistema en línea</span>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-[#65707D]">
          Última conexión:
          <br />
          <span className="font-mono-tech text-[#929CA9] tabular-nums">
            10 Dic 2026 — 21:58
          </span>
        </p>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen flex overflow-x-clip">
      {/* Monumental Sculptural Background Arcs (NovaERP + Dark Architectural Relief) */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
        aria-hidden="true"
      >
        <path
          d="M 860 -40 C 760 220, 960 430, 1480 470 L 1480 -40 Z"
          fill="rgba(32, 36, 43, 0.55)"
        />
        <path
          d="M 980 -40 C 920 160, 1110 300, 1480 320 L 1480 -40 Z"
          fill="rgba(40, 47, 58, 0.24)"
        />
      </svg>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[236px] shrink-0 sticky top-0 h-screen z-20">
        {renderSidebar()}
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú lateral móvil"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-full w-[250px]"
          >
            {renderSidebar()}
          </div>
        </div>
      )}

      {/* Primary Stage */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Borderless Studio Topbar */}
        <header className="flex h-20 items-center justify-between gap-4 px-6 sm:px-10">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              aria-label="Abrir navegación"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden flex size-9 items-center justify-center rounded-full border border-[#343D49] text-[#929CA9]"
            >
              <Menu className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex h-10 w-full items-center justify-between gap-3 rounded-full border border-[var(--hairline-subtle)] bg-[#15181E]/85 px-4 text-left text-xs text-[#65707D] transition-colors hover:border-[#343D49] cursor-pointer"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Search className="size-3.5 text-[#65707D] shrink-0" />
                <span className="truncate">Buscar en el sistema...</span>
              </span>
              <kbd className="hidden sm:inline-block rounded-full border border-[#282F3A] bg-[#1C2027] px-2.5 py-0.5 font-mono-tech text-[10px] text-[#929CA9]">
                Ctrl + K
              </kbd>
            </button>
          </div>

          {/* Right Studio Bar: Coordinates + Notification + Profile */}
          <div className="flex items-center gap-5">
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
                ] as { id: ObsidianSurfaceId; code: string; label: string }[]
              ).map((scene) => {
                const active = activeSurface === scene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => onSelectSurface(scene.id)}
                    className={cn(
                      "flex items-baseline gap-1.5 text-xs transition-colors cursor-pointer",
                      active ? "text-[#D9DEE5]" : "text-[#65707D] hover:text-[#929CA9]",
                    )}
                  >
                    <span
                      className={cn(
                        "font-mono-tech text-[10px]",
                        active ? "text-[#19C8C0]" : "text-[#4C5560]",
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
              className="relative flex size-9 items-center justify-center rounded-full border border-[var(--hairline-subtle)] bg-[#181C22] text-[#929CA9] hover:text-[#D9DEE5] cursor-pointer"
            >
              <Bell className="size-4 stroke-[1.5]" aria-hidden="true" />
              <span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#D6A36F]" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-full border border-[#343D49] bg-[#20242B] text-xs font-medium text-[#D9DEE5]">
                SG
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-medium text-[#D9DEE5]">Simón Guédez</p>
                <p className="text-[11px] text-[#65707D]">Administrador</p>
              </div>
              <ChevronDown className="hidden sm:block size-3.5 text-[#65707D]" />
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
