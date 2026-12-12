"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import type {
  MerchantNotificationItem,
  NotificationFilter,
} from "@/modules/platform-ops/notifications.service";
import { Button } from "@/shared/ui/button";
import { EditorialEmptyState } from "@/shared/ui/empty-and-loading";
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

export interface MerchantNotificationsViewProps {
  storeSlug: string;
  storeTimezone: string;
  initialItems: readonly MerchantNotificationItem[];
  initialUnreadCount: number;
}

/**
 * `#029` Operational Notifications Feed:
 * - Hairline dash filter index (`— Todas`, `Sin leer`, `Pedidos`…)
 * - Frameless chronological vertical thread (zero repetitive card boxes)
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
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-10 max-w-4xl">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl sm:text-4xl font-light tracking-[-0.03em] text-obsidian-smoke">
            Despacho de{" "}
            <span className="font-editorial italic text-obsidian-amber font-normal">
              notificaciones
            </span>
          </h1>
          <p className="text-sm text-obsidian-secondary">
            Señales operativas de pedidos, inventario y estado de cuenta para este comercio.
          </p>
        </div>

        <Button
          variant="architectural"
          size="sm"
          disabled={busy || unreadCount === 0}
          onClick={() => void handleMarkAllRead()}
        >
          <CheckCheck className="size-3.5" aria-hidden="true" />
          <span>Marcar todas como leídas ({unreadCount})</span>
        </Button>
      </header>

      {/* Hairline Editorial Dash Filter Bar */}
      <div
        role="tablist"
        aria-label="Filtro de notificaciones"
        className="flex flex-wrap items-center gap-6 border-b border-[var(--hairline-subtle)] pb-4"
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
                "flex min-h-8 items-center gap-2 text-xs transition-colors cursor-pointer",
                active
                  ? "text-obsidian-smoke font-medium"
                  : "text-obsidian-muted hover:text-obsidian-secondary",
              )}
            >
              {active ? (
                <span className="inline-block h-[1.5px] w-4 bg-obsidian-turquoise" aria-hidden="true" />
              ) : null}
              <span>{f.label}</span>
            </button>
          );
        })}
      </div>

      {/* Frameless Chronological Thread */}
      {visibleItems.length === 0 ? (
        <EditorialEmptyState
          coordinate=".02"
          title="Bandeja despejada"
          editorialPhrase="en este filtro."
          description="No existen notificaciones pendientes bajo el criterio seleccionado."
          actionLabel={filter !== "ALL" ? "Ver historial completo" : undefined}
          onAction={filter !== "ALL" ? () => setFilter("ALL") : undefined}
        />
      ) : (
        <ol className="relative ml-2 border-l border-[var(--hairline-strong)] pl-7 divide-y divide-[var(--hairline-subtle)]">
          {visibleItems.map((item) => (
            <li
              key={item.id}
              className="relative py-6 first:pt-1 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -left-[31.5px] top-7 first:top-2.5 size-2 rounded-full",
                  item.isRead
                    ? "bg-obsidian-blue-gray"
                    : item.category === "ACCOUNT"
                      ? "bg-obsidian-amber"
                      : "bg-obsidian-turquoise",
                )}
              />

              <div className="flex flex-col gap-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono-tech text-[11px] text-obsidian-muted">
                    {CATEGORY_LABELS[item.category] ?? item.category}
                  </span>
                  <span className="font-mono-tech text-[11px] text-obsidian-muted tabular-nums">
                    {formatTimestamp(item.createdAt)}
                  </span>
                </div>

                <h2
                  className={cn(
                    "text-base tracking-[-0.015em]",
                    item.isRead
                      ? "font-normal text-obsidian-secondary"
                      : "font-medium text-obsidian-smoke",
                  )}
                >
                  {item.title}
                </h2>
                <p className="text-xs leading-relaxed text-obsidian-muted">
                  {item.body}
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                {item.actionHref ? (
                  <Link
                    href={item.actionHref}
                    className="inline-flex min-h-8 items-center gap-1 text-xs text-obsidian-turquoise hover:underline"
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
                    className="min-h-8 border-b border-obsidian-blue-gray text-xs text-obsidian-secondary hover:text-obsidian-smoke hover:border-obsidian-turquoise transition-colors cursor-pointer"
                  >
                    Marcar leída
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
