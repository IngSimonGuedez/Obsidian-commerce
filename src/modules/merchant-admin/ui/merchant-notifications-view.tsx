"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  CheckCheck,
} from "lucide-react";
import { toast } from "sonner";
import type {
  MerchantNotificationItem,
  NotificationFilter,
} from "@/modules/platform-ops/notifications.service";
import { Button } from "@/shared/ui/button";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
import { cn } from "@/shared/lib/cn";

const FILTERS: readonly { id: NotificationFilter; label: string }[] = [
  { id: "ALL", label: "Todas" },
  { id: "UNREAD", label: "Sin leer" },
  { id: "ORDERS", label: "Pedidos" },
  { id: "INVENTORY", label: "Inventario" },
  { id: "ACCOUNT", label: "Cuenta" },
  { id: "SYSTEM", label: "Sistema" },
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  ORDERS: "Pedidos",
  INVENTORY: "Inventario",
  ACCOUNT: "Cuenta",
  SYSTEM: "Sistema",
};

const CATEGORY_TONES: Record<string, string> = {
  ORDERS: "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]",
  INVENTORY: "bg-[var(--accent-peach-soft)] text-[var(--accent-peach-text)]",
  ACCOUNT: "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)]",
  SYSTEM: "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
};

export interface MerchantNotificationsViewProps {
  storeSlug: string;
  storeTimezone: string;
  initialItems: readonly MerchantNotificationItem[];
  initialUnreadCount: number;
}

/**
 * `#029` Split Enterprise Operational Notifications Inbox
 */
export function MerchantNotificationsView({
  storeSlug,
  storeTimezone,
  initialItems,
  initialUnreadCount,
}: MerchantNotificationsViewProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<NotificationFilter>("ALL");
  const [items, setItems] = useState<MerchantNotificationItem[]>([...initialItems]);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [busy, setBusy] = useState(false);

  const visibleItems = items.filter((item) => {
    if (filter === "ALL") return true;
    if (filter === "UNREAD") return !item.isRead;
    return item.category === filter;
  });

  const inventoryAlertsCount = items.filter(
    (it) => it.category === "INVENTORY",
  ).length;
  const readCount = Math.max(0, items.length - unreadCount);

  const formatTimestamp = (raw: Date | string) => {
    const dt = raw instanceof Date ? raw : new Date(raw);
    return new Intl.DateTimeFormat("es-419", {
      timeZone: storeTimezone,
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(dt);
  };

  const handleMarkRead = async (notificationId: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/stores/${storeSlug}/notifications`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark-read", notificationId }),
      });
      if (!res.ok) {
        toast.error("No se pudo actualizar el estado de la notificación.");
        return;
      }
      setItems((prev) =>
        prev.map((it) =>
          it.id === notificationId ? { ...it, isRead: true } : it,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      router.refresh();
    } catch {
      toast.error("Error de red al marcar la notificación como leída.");
    } finally {
      setBusy(false);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/stores/${storeSlug}/notifications`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark-all-read" }),
      });
      if (!res.ok) {
        toast.error("No fue posible marcar la bandeja como leída.");
        return;
      }
      setItems((prev) => prev.map((it) => ({ ...it, isRead: true })));
      setUnreadCount(0);
      toast.success("Todas las notificaciones quedaron marcadas como leídas.");
      router.refresh();
    } catch {
      toast.error("Error de red al actualizar la bandeja de notificaciones.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
              General · Notificaciones (#029)
            </span>
            <h1 className="text-[28px] sm:text-[36px] font-bold leading-tight tracking-[-0.03em] text-white">
              Centro de{" "}
              <span className="font-editorial italic font-normal text-[#D8E2E6]">
                Señales Operativas
              </span>
            </h1>
            <p className="text-[13px] text-[#98A2A6] max-w-xl">
              Bitácora accionable de pedidos, umbrales de inventario, seguridad y estado de cuenta para este comercio.
            </p>
          </div>

          <Button
            variant="white-pill"
            disabled={busy || unreadCount === 0}
            onClick={() => void handleMarkAllRead()}
          >
            <CheckCheck className="size-4" aria-hidden="true" />
            <span>Marcar todas como leídas ({unreadCount})</span>
          </Button>
        </div>
      }
      overlapContent={
        <div className="split-card-floating p-4 sm:px-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filtro de notificaciones"
            className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] p-1 w-fit"
          >
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[12px] transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--bg-header)] text-white font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[12px] text-[var(--text-secondary)] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={cn(
                  "size-2 rounded-full",
                  unreadCount > 0 ? "bg-[var(--accent-coral)]" : "bg-[var(--accent-teal)]",
                )}
              />
              <strong className="font-mono-tech text-[var(--text-primary)]">
                {unreadCount}
              </strong>{" "}
              sin leer
            </span>
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              ·
            </span>
            <span>
              <strong className="font-mono-tech text-[var(--text-primary)]">
                {inventoryAlertsCount}
              </strong>{" "}
              alertas stock
            </span>
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              ·
            </span>
            <span>
              <strong className="font-mono-tech text-[var(--text-primary)]">
                {readCount}
              </strong>{" "}
              atendidas
            </span>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5">

        {/* Notifications Card List */}
        <section className="split-card overflow-hidden">
          {visibleItems.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-full bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                <Bell className="size-5" aria-hidden="true" />
              </div>
              <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
                Bandeja despejada en este filtro
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)] max-w-md">
                No existen notificaciones pendientes bajo el criterio seleccionado.
              </p>
              {filter !== "ALL" ? (
                <Button variant="teal-soft" size="sm" onClick={() => setFilter("ALL")}>
                  Ver historial completo
                </Button>
              ) : null}
            </div>
          ) : (
            <ol className="divide-y divide-[var(--border-color)]">
              {visibleItems.map((item) => (
                <li
                  key={item.id}
                  className={cn(
                    "px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors",
                    item.isRead
                      ? "bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]/50"
                      : "bg-[var(--accent-teal-soft)]/25 hover:bg-[var(--accent-teal-soft)]/40",
                  )}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-1.5 size-2.5 shrink-0 rounded-full",
                        item.isRead
                          ? "bg-[var(--border-strong)]"
                          : item.category === "ACCOUNT"
                            ? "bg-[var(--accent-coral)]"
                            : "bg-[var(--accent-teal)]",
                      )}
                    />
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em]",
                            CATEGORY_TONES[item.category] ??
                              "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                          )}
                        >
                          {CATEGORY_LABELS[item.category] ?? item.category}
                        </span>
                        <span className="font-mono-tech text-[11px] text-[var(--text-muted)] tabular-nums">
                          {formatTimestamp(item.createdAt)}
                        </span>
                      </div>

                      <h2
                        className={cn(
                          "text-[14px] tracking-[-0.01em]",
                          item.isRead
                            ? "font-medium text-[var(--text-secondary)]"
                            : "font-bold text-[var(--text-primary)]",
                        )}
                      >
                        {item.title}
                      </h2>
                      <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
                        {item.body}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 pl-6 sm:pl-0">
                    {item.actionHref ? (
                      <Link
                        href={item.actionHref}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--accent-teal-soft)] px-3 text-[12px] font-semibold text-[var(--accent-teal-text)] hover:opacity-90"
                      >
                        <span>Revisar</span>
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}

                    {!item.isRead ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleMarkRead(item.id)}
                        className="h-8 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-3 text-[12px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-teal)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        Marcar leída
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </SplitPageFrame>
  );
}
