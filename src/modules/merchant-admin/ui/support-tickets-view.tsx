"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Send } from "lucide-react";
import { toast } from "sonner";
import type {
  SupportTicketSummary,
  SupportTicketThread,
} from "@/modules/platform-ops/support-tickets.service";
import type {
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
} from "@/shared/db/schema";
import { Button } from "@/shared/ui/button";
import { EditorialEmptyState } from "@/shared/ui/empty-and-loading";
import {
  HairlineField,
  HairlineInput,
  HairlineSelect,
  HairlineTextarea,
} from "@/shared/ui/form-controls";
import { cn } from "@/shared/lib/cn";

const CATEGORY_OPTIONS = [
  { value: "TECHNICAL", label: "Operación técnica" },
  { value: "TAXES_PAYMENTS", label: "Impuestos y pasarelas" },
  { value: "BILLING", label: "Suscripción y facturación SaaS" },
  { value: "STOREFRONT", label: "Escaparate y dominios" },
];

const PRIORITY_OPTIONS = [
  { value: "NORMAL", label: "Normal" },
  { value: "HIGH", label: "Alta" },
  { value: "URGENT", label: "Urgente" },
];

const STATUS_LABELS: Record<SupportTicketStatus, string> = {
  OPEN: "Abierto",
  IN_PROGRESS: "En revisión",
  RESOLVED: "Resuelto",
  CLOSED: "Cerrado",
};

export interface SupportTicketsViewProps {
  storeSlug: string;
  storeTimezone: string;
  initialTickets: readonly SupportTicketSummary[];
  initialThread: SupportTicketThread | null;
}

/**
 * `#090` Merchant Support Tickets Desk:
 * - Master-Detail 5/7 Editorial Dispatch layout
 * - Toggleable inline ticket composer + chronological conversation thread scoped to `store_id`
 */
export function SupportTicketsView({
  storeSlug,
  storeTimezone,
  initialTickets,
  initialThread,
}: SupportTicketsViewProps) {
  const router = useRouter();
  const [tickets, setTickets] = useState<SupportTicketSummary[]>([...initialTickets]);
  const [activeThread, setActiveThread] = useState<SupportTicketThread | null>(
    initialThread,
  );
  const [composerOpen, setComposerOpen] = useState(initialTickets.length === 0);
  const [loadingThread, setLoadingThread] = useState(false);

  const [category, setCategory] = useState<SupportTicketCategory>("TECHNICAL");
  const [priority, setPriority] = useState<SupportTicketPriority>("NORMAL");
  const [subject, setSubject] = useState("");
  const [initialMessage, setInitialMessage] = useState("");
  const [creating, setCreating] = useState(false);

  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);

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

  const handleSelectTicket = async (ticketId: string) => {
    setComposerOpen(false);
    setLoadingThread(true);
    try {
      const res = await fetch(
        `/api/stores/${storeSlug}/support/tickets/${ticketId}/messages`,
      );
      if (!res.ok) {
        toast.error("No fue posible cargar la conversación del ticket.");
        return;
      }
      const thread = (await res.json()) as SupportTicketThread;
      setActiveThread(thread);
    } finally {
      setLoadingThread(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch(`/api/stores/${storeSlug}/support/tickets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          priority,
          subject,
          message: initialMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo abrir la solicitud.");
        return;
      }
      const created = data as SupportTicketThread;
      setTickets((prev) => [created.ticket, ...prev]);
      setActiveThread(created);
      setComposerOpen(false);
      setSubject("");
      setInitialMessage("");
      toast.success(`Solicitud ${created.ticket.ticketNumber} enviada a soporte.`);
      router.refresh();
    } finally {
      setCreating(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;

    setReplying(true);
    try {
      const res = await fetch(
        `/api/stores/${storeSlug}/support/tickets/${activeThread.ticket.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: replyText }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "No se pudo registrar tu respuesta.");
        return;
      }
      const updated = data as SupportTicketThread;
      setActiveThread(updated);
      setTickets((prev) =>
        prev.map((t) => (t.id === updated.ticket.id ? updated.ticket : t)),
      );
      setReplyText("");
      toast.success("Respuesta agregada al expediente.");
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl flex flex-col gap-2">
          <h1 className="text-3xl sm:text-4xl font-light tracking-[-0.03em] text-obsidian-smoke">
            Mesa de{" "}
            <span className="font-editorial italic text-obsidian-amber font-normal">
              soporte directo
          </span>
          </h1>
          <p className="text-sm text-obsidian-secondary">
            Canal privado vinculado a tu comercio hacia el equipo central de operaciones de la plataforma.
          </p>
        </div>

        <Button
          variant="turquoise"
          size="sm"
          onClick={() => setComposerOpen((prev) => !prev)}
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>{composerOpen ? "Volver al hilo activo" : "Nueva solicitud"}</span>
        </Button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left 5-Col Frameless Ticket Index */}
        <section
          aria-label="Expedientes de soporte de la tienda"
          className="lg:col-span-5 flex flex-col gap-3"
        >
          {tickets.length === 0 ? (
            <p className="border border-[var(--hairline-subtle)] bg-obsidian-deep/60 p-6 text-xs leading-relaxed text-obsidian-muted">
              Aún no has abierto solicitudes de soporte en esta tienda. Completa el formulario contiguo si necesitas asistencia técnica o fiscal.
            </p>
          ) : (
            <div className="divide-y divide-[var(--hairline-subtle)] border-y border-[var(--hairline-subtle)]">
              {tickets.map((t) => {
                const selected =
                  !composerOpen && activeThread?.ticket.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => void handleSelectTicket(t.id)}
                    className={cn(
                      "flex w-full flex-col gap-1.5 px-4 py-4 text-left transition-colors cursor-pointer",
                      selected
                        ? "bg-obsidian-graphite/90 text-obsidian-smoke"
                        : "hover:bg-obsidian-deep/70 text-obsidian-secondary",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech text-[11px] text-obsidian-muted">
                        {t.ticketNumber}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-obsidian-secondary">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-1.5 rounded-full",
                            t.status === "OPEN"
                              ? "bg-obsidian-turquoise"
                              : t.status === "IN_PROGRESS"
                                ? "bg-obsidian-amber"
                                : "bg-obsidian-blue-gray",
                          )}
                        />
                        {STATUS_LABELS[t.status]}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-obsidian-smoke truncate">
                      {t.subject}
                    </p>
                    <span className="font-mono-tech text-[10px] text-obsidian-muted tabular-nums">
                      Actualizado {formatTimestamp(t.updatedAt)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 7-Col Composer or Thread Dossier */}
        <section className="lg:col-span-7">
          {composerOpen ? (
            <form
              onSubmit={(e) => void handleCreateTicket(e)}
              className="obsidian-elevated-slab rounded-[16px] p-7 sm:p-8 flex flex-col gap-6"
            >
              <h2 className="text-xl font-light tracking-[-0.02em] text-obsidian-smoke">
                Abrir nuevo{" "}
                <span className="font-editorial italic text-obsidian-amber font-normal">
                  expediente
                </span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <HairlineField label="Área de consulta" htmlFor="tkt-category">
                  <HairlineSelect
                    id="tkt-category"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as SupportTicketCategory)
                    }
                    options={CATEGORY_OPTIONS}
                  />
                </HairlineField>

                <HairlineField label="Prioridad operativa" htmlFor="tkt-priority">
                  <HairlineSelect
                    id="tkt-priority"
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as SupportTicketPriority)
                    }
                    options={PRIORITY_OPTIONS}
                  />
                </HairlineField>
              </div>

              <HairlineField label="Asunto" htmlFor="tkt-subject">
                <HairlineInput
                  id="tkt-subject"
                  name="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Configuración de retención fiscal en comprobantes…"
                  autoComplete="off"
                  required
                />
              </HairlineField>

              <HairlineField label="Descripción detallada" htmlFor="tkt-body">
                <HairlineTextarea
                  id="tkt-body"
                  value={initialMessage}
                  onChange={setInitialMessage}
                  maxLength={2000}
                  placeholder="Incluye los pasos realizados o el comportamiento observado…"
                />
              </HairlineField>

              <div className="flex justify-end">
                <Button variant="turquoise" type="submit" disabled={creating}>
                  <Send className="size-3.5" aria-hidden="true" />
                  <span>{creating ? "Registrando…" : "Enviar solicitud a soporte"}</span>
                </Button>
              </div>
            </form>
          ) : loadingThread ? (
            <div className="border border-[var(--hairline-subtle)] bg-obsidian-graphite/60 p-8 text-xs text-obsidian-muted">
              Cargando historial del expediente…
            </div>
          ) : activeThread ? (
            <div className="border border-[var(--frame-amber)] bg-obsidian-graphite/80 p-7 flex flex-col gap-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--hairline-subtle)] pb-4">
                <div className="flex flex-col gap-1">
                  <span className="font-mono-tech text-xs text-obsidian-amber">
                    {activeThread.ticket.ticketNumber} · Prioridad{" "}
                    {activeThread.ticket.priority}
                  </span>
                  <h2 className="text-xl font-light tracking-[-0.02em] text-obsidian-smoke">
                    {activeThread.ticket.subject}
                  </h2>
                </div>
                <span className="font-mono-tech text-xs text-obsidian-turquoise">
                  {STATUS_LABELS[activeThread.ticket.status]}
                </span>
              </div>

              <ol className="relative ml-2 border-l border-[var(--hairline-strong)] pl-5 flex flex-col gap-5 max-h-96 overflow-y-auto">
                {activeThread.messages.map((msg) => (
                  <li key={msg.id} className="relative flex flex-col gap-1">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute -left-[23px] top-1.5 size-2 rounded-full",
                        msg.authorRole === "PLATFORM_SUPPORT"
                          ? "bg-obsidian-amber"
                          : "bg-obsidian-turquoise",
                      )}
                    />
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-obsidian-smoke">
                        {msg.authorName}
                      </span>
                      <span className="font-mono-tech text-[10px] text-obsidian-muted tabular-nums">
                        {formatTimestamp(msg.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-obsidian-secondary whitespace-pre-line">
                      {msg.body}
                    </p>
                  </li>
                ))}
              </ol>

              {activeThread.ticket.status !== "CLOSED" ? (
                <form
                  onSubmit={(e) => void handleReply(e)}
                  className="border-t border-[var(--hairline-subtle)] pt-5 flex flex-col gap-4"
                >
                  <HairlineField
                    label="Añadir mensaje al hilo"
                    htmlFor="tkt-reply-input"
                  >
                    <HairlineTextarea
                      id="tkt-reply-input"
                      value={replyText}
                      onChange={setReplyText}
                      maxLength={1500}
                      placeholder="Escribe información adicional para el equipo de soporte…"
                    />
                  </HairlineField>
                  <div className="flex justify-end">
                    <Button
                      variant="architectural"
                      size="sm"
                      type="submit"
                      disabled={replying || replyText.trim().length < 2}
                    >
                      <Send className="size-3.5" aria-hidden="true" />
                      <span>{replying ? "Enviando…" : "Publicar respuesta"}</span>
                    </Button>
                  </div>
                </form>
              ) : null}
            </div>
          ) : (
            <EditorialEmptyState
              coordinate=".09"
              title="Selecciona un expediente"
              editorialPhrase="o abre una consulta."
              description="Elige un ticket de la columna izquierda para revisar el historial de respuestas."
              actionLabel="Nueva solicitud"
              onAction={() => setComposerOpen(true)}
            />
          )}
        </section>
      </div>
    </div>
  );
}
