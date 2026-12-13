"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LifeBuoy, MessageSquare, Plus, Send } from "lucide-react";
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
import {
  HairlineField,
  HairlineInput,
  HairlineSelect,
  HairlineTextarea,
} from "@/shared/ui/form-controls";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";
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

const STATUS_BADGE_CLASSES: Record<SupportTicketStatus, string> = {
  OPEN: "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]",
  IN_PROGRESS: "bg-[var(--accent-peach-soft)] text-[var(--accent-peach-text)]",
  RESOLVED: "bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)]",
  CLOSED: "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
};

export interface SupportTicketsViewProps {
  storeSlug: string;
  storeTimezone: string;
  initialTickets: readonly SupportTicketSummary[];
  initialThread: SupportTicketThread | null;
}

/**
 * `#090` Split Enterprise Merchant Support Tickets Desk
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
    } catch {
      toast.error("Error de red al consultar el ticket.");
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
    } catch {
      toast.error("Error de red al enviar la solicitud de soporte.");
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
    } catch {
      toast.error("Error de red al enviar la respuesta.");
    } finally {
      setReplying(false);
    }
  };

  const openTicketsCount = tickets.filter(
    (t) => t.status === "OPEN" || t.status === "IN_PROGRESS",
  ).length;

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#858E91]">
              Soporte · Mesa Directa (#090)
            </span>
            <h1 className="text-[28px] sm:text-[36px] font-bold leading-tight tracking-[-0.03em] text-white">
              Solicitudes de{" "}
              <span className="font-editorial italic font-normal text-[#D8E2E6]">
                Soporte
              </span>
            </h1>
            <p className="text-[13px] text-[#98A2A6] max-w-xl">
              Canal privado vinculado a tu comercio hacia el equipo central de operaciones de la plataforma.
            </p>
          </div>

          <Button
            variant="white-pill"
            onClick={() => setComposerOpen((prev) => !prev)}
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>{composerOpen ? "Volver al hilo activo" : "Nueva solicitud"}</span>
          </Button>
        </div>
      }
      overlapContent={
        <div className="split-card-floating px-5 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2.5">
              <span className="size-2 rounded-full bg-[var(--accent-teal)]" />
              <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                Mesa operativa activa
              </span>
              <span className="rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] px-2.5 py-0.5 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                Tenant {storeSlug}
              </span>
            </div>
            <div className="hidden sm:block h-4 w-px bg-[var(--border-color)]" />
            <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
              <strong className="font-mono-tech text-[var(--text-primary)]">
                {openTicketsCount}
              </strong>{" "}
              abiertos ·{" "}
              <strong className="font-mono-tech text-[var(--text-primary)]">
                {tickets.length}
              </strong>{" "}
              totales
            </span>
          </div>

          <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
            Reloj expediente: {storeTimezone}
          </span>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left 5-Col Tickets Inbox Card */}
        <section
          aria-label="Expedientes de soporte de la tienda"
          className="split-card lg:col-span-5 overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-subtle)] px-5 py-3.5">
            <span className="text-[13px] font-bold text-[var(--text-primary)]">
              Expedientes ({tickets.length})
            </span>
            <LifeBuoy className="size-4 text-[var(--text-muted)]" aria-hidden="true" />
          </div>

          {tickets.length === 0 ? (
            <p className="p-6 text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Aún no has abierto solicitudes de soporte en esta tienda. Completa el formulario contiguo si necesitas asistencia técnica o fiscal.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-color)]">
              {tickets.map((t) => {
                const selected =
                  !composerOpen && activeThread?.ticket.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => void handleSelectTicket(t.id)}
                    className={cn(
                      "flex w-full flex-col gap-1.5 px-5 py-4 text-left transition-colors cursor-pointer",
                      selected
                        ? "bg-[var(--accent-teal-soft)]/55 ring-1 ring-inset ring-[var(--accent-teal)]/35"
                        : "hover:bg-[var(--bg-subtle)]/70",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech text-[11px] font-semibold text-[var(--text-muted)]">
                        {t.ticketNumber}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                          STATUS_BADGE_CLASSES[t.status],
                        )}
                      >
                        {STATUS_LABELS[t.status]}
                      </span>
                    </div>
                    <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
                      {t.subject}
                    </p>
                    <span className="font-mono-tech text-[10px] text-[var(--text-muted)] tabular-nums">
                      Actualizado {formatTimestamp(t.updatedAt)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 7-Col Composer or Thread Card */}
        <section className="lg:col-span-7">
          {composerOpen ? (
            <form
              onSubmit={(e) => void handleCreateTicket(e)}
              className="split-card p-6 sm:p-8 flex flex-col gap-6"
            >
              <div className="border-b border-[var(--border-color)] pb-4">
                <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
                  Abrir nuevo expediente
                </h2>
                <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                  Tu solicitud quedará asociada de forma automática al `store_id` de este comercio.
                </p>
              </div>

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
                <Button variant="teal" type="submit" disabled={creating}>
                  <Send className="size-3.5" aria-hidden="true" />
                  <span>{creating ? "Registrando…" : "Enviar solicitud a soporte"}</span>
                </Button>
              </div>
            </form>
          ) : loadingThread ? (
            <div className="split-card p-8 text-[13px] text-[var(--text-secondary)]">
              Cargando historial del expediente…
            </div>
          ) : activeThread ? (
            <div className="split-card p-6 sm:p-7 flex flex-col gap-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-color)] pb-4">
                <div className="flex flex-col gap-1">
                  <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                    {activeThread.ticket.subject}
                  </h2>
                  <p className="font-mono-tech text-[12px] text-[var(--text-secondary)]">
                    {activeThread.ticket.ticketNumber} · Prioridad{" "}
                    {activeThread.ticket.priority}
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-semibold",
                    STATUS_BADGE_CLASSES[activeThread.ticket.status],
                  )}
                >
                  {STATUS_LABELS[activeThread.ticket.status]}
                </span>
              </div>

              <ol className="flex flex-col gap-4 max-h-96 overflow-y-auto pr-1">
                {activeThread.messages.map((msg) => (
                  <li
                    key={msg.id}
                    className={cn(
                      "rounded-xl border p-4 flex flex-col gap-1.5",
                      msg.authorRole === "PLATFORM_SUPPORT"
                        ? "border-[var(--accent-peach)] bg-[var(--accent-peach-soft)]/50"
                        : "border-[var(--border-color)] bg-[var(--bg-subtle)]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[12px] font-bold text-[var(--text-primary)]">
                        {msg.authorName}
                      </span>
                      <span className="font-mono-tech text-[10px] text-[var(--text-muted)] tabular-nums">
                        {formatTimestamp(msg.createdAt)}
                      </span>
                    </div>
                    <p className="text-[13px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                      {msg.body}
                    </p>
                  </li>
                ))}
              </ol>

              {activeThread.ticket.status !== "CLOSED" ? (
                <form
                  onSubmit={(e) => void handleReply(e)}
                  className="border-t border-[var(--border-color)] pt-5 flex flex-col gap-4"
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
                      variant="teal"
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
            <div className="split-card p-12 text-center flex flex-col items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-full bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                <MessageSquare className="size-5" aria-hidden="true" />
              </div>
              <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                Selecciona un expediente o abre una consulta
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)]">
                Elige un ticket de la columna izquierda para revisar el historial de respuestas.
              </p>
              <Button variant="teal-soft" size="sm" onClick={() => setComposerOpen(true)}>
                Nueva solicitud
              </Button>
            </div>
          )}
        </section>
      </div>
    </SplitPageFrame>
  );
}
