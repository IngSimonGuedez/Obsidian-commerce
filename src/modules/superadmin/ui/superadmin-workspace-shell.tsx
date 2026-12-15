"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  CreditCard,
  DollarSign,
  FileText,
  Headphones,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Palette,
  Server,
  Settings,
  ShieldCheck,
  Store,
  Tag,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/shared/lib/cn";
import { AtmosphericModeSwitcher } from "@/shared/ui/atmospheric-mode-switcher";

interface SuperadminNavLink {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly icon: React.ComponentType<{ className?: string }>;
}

const SUPERADMIN_CHAPTERS: ReadonlyArray<{
  readonly title: string;
  readonly items: readonly SuperadminNavLink[];
}> = [
  {
    title: "Panorama SaaS",
    items: [
      {
        id: "dashboard",
        label: "Dashboard global",
        href: "/admin/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Ecosistema",
    items: [
      {
        id: "stores",
        label: "Comercios y tiendas",
        href: "/admin/stores",
        icon: Store,
      },
      {
        id: "users",
        label: "Usuarios registrados",
        href: "/admin/users",
        icon: Users,
      },
      {
        id: "support",
        label: "Tickets de soporte",
        href: "/admin/support",
        icon: Headphones,
      },
    ],
  },
  {
    title: "Ingresos y Gobierno",
    items: [
      {
        id: "subscriptions",
        label: "Suscripciones",
        href: "/admin/subscriptions",
        icon: CreditCard,
      },
      {
        id: "plans",
        label: "Planes comerciales",
        href: "/admin/plans",
        icon: Layers,
      },
      {
        id: "billing",
        label: "Facturación global",
        href: "/admin/billing",
        icon: DollarSign,
      },
      {
        id: "transactions",
        label: "Transacciones y webhooks",
        href: "/admin/transactions",
        icon: Activity,
      },
      {
        id: "finance-reports",
        label: "Informes financieros",
        href: "/admin/finance-reports",
        icon: TrendingUp,
      },
      {
        id: "coupons",
        label: "Cupones SaaS",
        href: "/admin/coupons",
        icon: Tag,
      },
      {
        id: "cms",
        label: "CMS de la plataforma",
        href: "/admin/cms",
        icon: FileText,
      },
      {
        id: "themes",
        label: "Plantillas globales",
        href: "/admin/themes",
        icon: Palette,
      },
      {
        id: "providers",
        label: "Pasarelas y proveedores",
        href: "/admin/providers",
        icon: Server,
      },
      {
        id: "apps",
        label: "Apps globales",
        href: "/admin/apps",
        icon: Layers,
      },
      {
        id: "announcements",
        label: "Anuncios globales",
        href: "/admin/announcements",
        icon: Tag,
      },
      {
        id: "staff",
        label: "Personal y admins",
        href: "/admin/staff",
        icon: Users,
      },
      {
        id: "roles",
        label: "Roles internos",
        href: "/admin/roles",
        icon: ShieldCheck,
      },
      {
        id: "audit-logs",
        label: "Registros y auditoría",
        href: "/admin/audit-logs",
        icon: FileText,
      },
      {
        id: "security",
        label: "Seguridad y accesos",
        href: "/admin/security",
        icon: Lock,
      },
      {
        id: "system-status",
        label: "Estado de la plataforma",
        href: "/admin/system-status",
        icon: Activity,
      },
      {
        id: "settings",
        label: "Configuración global",
        href: "/admin/settings",
        icon: Settings,
      },
    ],
  },
];

export function SuperadminWorkspaceShell({
  user,
  children,
}: {
  user: { fullName: string; email: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth/login");
    router.refresh();
  }

  function isActiveHref(href: string): boolean {
    if (href === "/admin/stores") {
      return pathname === "/admin/stores" || pathname.startsWith("/admin/stores/");
    }
    return pathname === href;
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--bg-sidebar)] text-[var(--sidebar-ink)]">
      <div>
        {/* Brand Header */}
        <div className="flex h-[76px] items-center justify-between border-b border-[var(--sidebar-border)] px-5">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#161A1C] text-[#7FE0F5]">
              <ShieldCheck className="size-4" />
            </span>
            <div className="leading-tight">
              <p className="text-[14.5px] font-bold tracking-[-0.02em] text-[var(--sidebar-ink)]">
                OBSIDIAN
              </p>
              <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--sidebar-muted)]">
                Gobierno SaaS
              </p>
            </div>
          </Link>
        </div>

        {/* Chapters Navigation */}
        <nav
          aria-label="Módulos de Superadministración"
          className="flex flex-col gap-5 px-3.5 py-5"
        >
          {SUPERADMIN_CHAPTERS.map((chapter) => (
            <div key={chapter.title} className="flex flex-col gap-1">
              <p className="px-3 pb-1 text-[10.5px] font-bold uppercase tracking-[0.07em] text-[var(--sidebar-section-label)]">
                {chapter.title}
              </p>
              {chapter.items.map((item) => {
                const Icon = item.icon;
                const active = isActiveHref(item.href);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "obsidian-pressable flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] transition-colors",
                      active
                        ? "bg-[var(--sidebar-active-bg)] text-[var(--sidebar-active-ink)] font-semibold"
                        : "text-[var(--sidebar-ink)] hover:bg-[var(--sidebar-hover-bg)] font-medium",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        active
                          ? "text-[var(--sidebar-active-icon)]"
                          : "text-[var(--sidebar-muted)]",
                      )}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="border-t border-[var(--sidebar-border)] p-4 flex flex-col gap-2.5">
        <Link
          href="/stores"
          className="flex items-center justify-between rounded-xl border border-[var(--sidebar-tile-border)] bg-[var(--sidebar-tile-bg)] px-3.5 py-2.5 text-[12px] font-semibold text-[var(--sidebar-ink)] hover:opacity-90"
        >
          <span>Portafolio de tiendas</span>
          <ArrowUpRight className="size-3.5 text-[var(--sidebar-muted)]" />
        </Link>

        <div className="flex items-center justify-between px-1 pt-1">
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-bold text-[var(--sidebar-ink)]">
              {user.fullName}
            </p>
            <p className="truncate text-[11px] text-[var(--sidebar-muted)]">
              {user.email}
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar sesión"
            onClick={handleLogout}
            className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--sidebar-muted)] hover:bg-[var(--sidebar-hover-bg)] hover:text-[var(--sidebar-ink)] cursor-pointer"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Desktop Permanent Lateral Sidebar (`248px`) */}
      <aside className="hidden lg:block w-[248px] shrink-0 border-r border-[var(--sidebar-border)] sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full overflow-y-auto border-r border-[var(--sidebar-border)]">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky `#161A1C` Command Header (`76px`) */}
        <header className="sticky top-0 z-30 h-[76px] border-b border-[var(--border-dark)] bg-[var(--bg-header)] text-[var(--text-inverse)] px-5 sm:px-8 lg:px-10">
          <div className="mx-auto flex h-full w-full max-w-[1320px] items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={mobileOpen ? "Cerrar navegación" : "Abrir navegación"}
                onClick={() => setMobileOpen((v) => !v)}
                className="inline-flex lg:hidden size-9 items-center justify-center rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] text-white cursor-pointer"
              >
                {mobileOpen ? (
                  <X className="size-4" />
                ) : (
                  <Menu className="size-4" />
                )}
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] px-3 py-1 font-mono-tech text-[11px] font-semibold text-[#7FE0F5]">
                <ShieldCheck className="size-3.5" />
                <span>SUPERADMIN · GOBIERNO GLOBAL</span>
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="hidden sm:inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--text-header-muted)] hover:text-white transition-colors"
              >
                <span>Sitio público</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
              <AtmosphericModeSwitcher variant="compact" />
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}

/**
 * `RNF-01`: Explicit 403 Gate rendered whenever a regular merchant attempts to open `/admin/*`.
 * In local development (`NODE_ENV !== 'production'`), if `0` superadmins exist yet, offers a 1-click audited claim.
 */
export function SuperadminRestrictedGate({
  canClaimInitialLocal,
  userEmail,
}: {
  canClaimInitialLocal: boolean;
  userEmail: string;
}) {
  const router = useRouter();
  const [claiming, setClaiming] = useState(false);

  async function handleClaimInitial() {
    if (claiming) return;
    setClaiming(true);
    try {
      const res = await fetch("/api/admin/claim-initial", { method: "POST" });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No fue posible activar el rol.",
        );
      }
      toast.success("Rol Superadministrador inicial activado", {
        description: "Acceso global auditado habilitado en este entorno local.",
      });
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al activar rol global.",
      );
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] px-6 py-16">
      <div className="split-card max-w-lg w-full p-8 flex flex-col gap-5">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)]">
          <Lock className="size-6" />
        </div>

        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
            403 · Acceso restringido a Superadministrador
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            La cuenta{" "}
            <strong className="font-semibold text-[var(--text-primary)]">
              {userEmail}
            </strong>{" "}
            opera con rol estándar de comerciante y no posee permisos sobre el Centro de Gobierno Global del SaaS.
          </p>
        </div>

        {canClaimInitialLocal ? (
          <div className="rounded-xl border border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)] p-4 flex flex-col gap-3">
            <p className="text-[12.5px] leading-relaxed text-[var(--text-primary)]">
              <strong>Entorno local sin propietario global:</strong> aún no existe ningún usuario con rol{" "}
              <code className="font-mono-tech text-[11.5px]">
                PLATFORM_SUPERADMIN
              </code>{" "}
              en tu base de datos local. Puedes asignar tu cuenta como titular inicial auditado.
            </p>
            <button
              type="button"
              disabled={claiming}
              onClick={handleClaimInitial}
              className="obsidian-pressable inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="size-4" />
              <span>
                {claiming
                  ? "Activando gobierno..."
                  : "Activar gobierno Superadministrador inicial"}
              </span>
            </button>
          </div>
        ) : null}

        <div className="flex items-center gap-3 pt-1">
          <Link
            href="/stores"
            className="obsidian-pressable inline-flex min-h-10 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-5 text-[13px] font-semibold text-[var(--text-primary)]"
          >
            Volver a mis tiendas
          </Link>
        </div>
      </div>
    </div>
  );
}
