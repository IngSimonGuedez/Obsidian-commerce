"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Headphones, Send } from "lucide-react";
import { toast } from "sonner";
import type { SuperadminSupportTicketItem } from "@/modules/superadmin/superadmin.service";
import type {
  SaasPlanTier,
  SupportTicketPriority,
  SupportTicketStatus,
} from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

interface SuperadminSupportViewProps {
  initialTickets: ReadonlyArray<SuperadminSupportTicketItem>;
}

export function SuperadminSupportView({
  initialTickets,
}: SuperadminSupportViewProps) {
  const router = useRouter();
  const [tickets, setTickets] =
    useState<ReadonlyArray<SuperadminSupportTicketItem>>(initialTickets);
  const [statusFilter, setStatusFilter] = useState<"ALL" | SupportTicketStatus>(
    "ALL",
  );
  const [priorityFilter, setPriorityFilter] = useState<
    "ALL" | SupportTicketPriority
  >("ALL");
  const [planFilter, setPlanFilter] = useState<"ALL" | SaasPlanTier>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialTickets[0]?.id ?? null,
  );
  const [replyBody, setReplyBody] = useState("");
  const [nextStatus, setNextStatus] =
    useState<SupportTicketStatus>("IN_PROGRESS");
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (priorityFilter !== "ALL" && t.priority !== priorityFilter)
        return false;
      if (planFilter !== "ALL" && t.storePlanTier !== planFilter) return false;
      return true;
    });
  }, [tickets, statusFilter, priorityFilter, planFilter]);

  const activeTicket = useMemo(() => {
    return (
      tickets.find((t) => t.id === selectedId) ?? filtered[0] ?? null
    );
  }, [tickets, filtered, selectedId]);

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTicket || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/support/${activeTicket.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          replyBody: replyBody.trim(),
          nextStatus,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo actualizar el ticket.",
        );
      }
      setTickets(payload.tickets);
      setReplyBody("");
      toast.success(`Ticket ${activeTicket.ticketNumber} actualizado`, {
        description: "El comerciante titular ha recibido notificación en su panel.",
      });
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al responder ticket.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="max-w-2xl">
          <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
            Mesa centralizada de soporte a comerciantes (`#130`)
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
            Filtra por estado, urgencia y plan comercial del comercio. Cada respuesta notifica instantáneamente al comerciante en su centro de alertas (`RF-03`).
          </p>
        </div>
      }
      overlapContent={
        <div className="split-card-floating px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "ALL", label: "Todos" },
                { id: "OPEN", label: "Abiertos" },
                { id: "IN_PROGRESS", label: "En atención" },
                { id: "RESOLVED", label: "Resueltos" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  "obsidian-pressable rounded-full px-3.5 py-1.5 text-[12px] cursor-pointer transition-colors",
                  statusFilter === tab.id
                    ? "bg-[var(--accent-teal)] text-white font-semibold"
                    : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filtrar por prioridad"
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(
                  e.target.value as "ALL" | SupportTicketPriority,
                )
              }
              className="studio-control h-9 rounded-full px-3 text-[12px] text-[var(--text-primary)]"
            >
              <option value="ALL">Todas las prioridades</option>
              <option value="URGENT">Urgente</option>
              <option value="HIGH">Alta</option>
              <option value="NORMAL">Normal</option>
            </select>

            <select
              aria-label="Filtrar por plan del comercio"
              value={planFilter}
              onChange={(e) =>
                setPlanFilter(e.target.value as "ALL" | SaasPlanTier)
              }
              className="studio-control h-9 rounded-full px-3 text-[12px] text-[var(--text-primary)]"
            >
              <option value="ALL">Todos los planes</option>
              <option value="ENTERPRISE">Enterprise</option>
              <option value="PROFESSIONAL">Professional</option>
              <option value="STARTER">Starter</option>
              <option value="FREE">Free</option>
            </select>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Col 5: Ticket Queue */}
        <section className="split-card lg:col-span-5 overflow-hidden">
          <div className="border-b border-[var(--border-color)] px-5 py-3.5 text-[13px] font-bold text-[var(--text-primary)]">
            Solicitudes ({filtered.length})
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
              <Headphones className="size-8 text-[var(--text-muted)]" />
              <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Bandeja limpia para este criterio
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-color)]">
              {filtered.map((t) => {
                const isSelected = activeTicket?.id === t.id;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(t.id);
                        setNextStatus(
                          t.status === "OPEN" ? "IN_PROGRESS" : t.status,
                        );
                      }}
                      className={cn(
                        "w-full px-5 py-4 text-left transition-colors cursor-pointer flex flex-col gap-1.5",
                        isSelected
                          ? "bg-[var(--accent-teal-soft)]/50"
                          : "hover:bg-[var(--bg-subtle)]",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-[11.5px] font-bold text-[var(--text-secondary)]">
                          {t.ticketNumber} · {t.storePlanTier}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10.5px] font-bold",
                            t.priority === "URGENT"
                              ? "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)]"
                              : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                          )}
                        >
                          {t.priority} · {t.status}
                        </span>
                      </div>
                      <p className="text-[13.5px] font-bold text-[var(--text-primary)]">
                        {t.subject}
                      </p>
                      <p className="text-[12px] text-[var(--text-secondary)]">
                        {t.storeName} · {t.authorEmail}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Col 7: Active Ticket Conversation & Reply Composer */}
        <section className="split-card lg:col-span-7 p-6 flex flex-col justify-between gap-6">
          {activeTicket ? (
            <>
              <div className="flex flex-col gap-4">
                <div className="border-b border-[var(--border-color)] pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
                      {activeTicket.subject}
                    </h2>
                    <span className="font-mono-tech text-[12px] font-semibold text-[var(--text-secondary)]">
                      {activeTicket.ticketNumber}
                    </span>
                  </div>
                  <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
                    Comercio:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {activeTicket.storeName}
                    </strong>{" "}
                    ({activeTicket.storePlanTier}) · Creado por{" "}
                    {activeTicket.authorFullName}
                  </p>
                </div>

                <div className="flex flex-col gap-3 max-h-[340px] overflow-y-auto pr-1">
                  {activeTicket.messages.map((msg) => {
                    const isSupport = msg.authorRole === "PLATFORM_SUPPORT";
                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          "rounded-xl border p-4 text-[13px]",
                          isSupport
                            ? "border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/50"
                            : "border-[var(--border-color)] bg-[var(--bg-subtle)]/60",
                        )}
                      >
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-secondary)]">
                          <span>
                            {isSupport
                              ? "Soporte Global OBSIDIAN"
                              : `${activeTicket.authorFullName} (Comerciante)`}
                          </span>
                          <span className="tabular-nums">
                            {new Date(msg.createdAt).toLocaleString("es-419")}
                          </span>
                        </div>
                        <p className="mt-1.5 leading-relaxed text-[var(--text-primary)]">
                          {msg.body}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <form
                onSubmit={handleSendReply}
                className="border-t border-[var(--border-color)] pt-4 flex flex-col gap-3.5"
              >
                <div className="studio-field flex flex-col gap-1.5">
                  <label
                    htmlFor="support-reply"
                    className="text-[12px] font-semibold text-[var(--text-primary)]"
                  >
                    Respuesta oficial al comerciante
                  </label>
                  <textarea
                    id="support-reply"
                    rows={3}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Escribe indicaciones técnicas o confirmación de solución..."
                    className="studio-control w-full rounded-xl px-3.5 py-2.5 text-[13px] text-[var(--text-primary)]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="support-next-status"
                      className="text-[12px] font-semibold text-[var(--text-secondary)]"
                    >
                      Nuevo estado:
                    </label>
                    <select
                      id="support-next-status"
                      value={nextStatus}
                      onChange={(e) =>
                        setNextStatus(e.target.value as SupportTicketStatus)
                      }
                      className="studio-control h-9 rounded-full px-3 text-[12.5px] text-[var(--text-primary)]"
                    >
                      <option value="OPEN">Abierto (OPEN)</option>
                      <option value="IN_PROGRESS">
                        En progreso (IN_PROGRESS)
                      </option>
                      <option value="RESOLVED">Resuelto (RESOLVED)</option>
                      <option value="CLOSED">Cerrado (CLOSED)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
                  >
                    <Send className="size-3.5" />
                    <span>
                      {submitting
                        ? "Enviando..."
                        : "Responder y notificar comercio"}
                    </span>
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="py-16 text-center text-[13.5px] text-[var(--text-secondary)]">
              Selecciona un ticket de la columna izquierda para gestionar la conversación.
            </div>
          )}
        </section>
      </div>
    </SplitPageFrame>
  );
}
