"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  RotateCcw,
  Star,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { MarketingWorkspacePayload } from "@/modules/marketing/marketing.service";
import type { ProductReviewStatus } from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

async function postAction(
  storeSlug: string,
  body: Record<string, unknown>,
): Promise<MarketingWorkspacePayload> {
  const res = await fetch(`/api/stores/${storeSlug}/marketing/actions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await res.json();
  if (!res.ok) {
    throw new Error(
      payload?.error?.message ?? "No se pudo completar la acción.",
    );
  }
  return payload as MarketingWorkspacePayload;
}

/**
 * `#044` Returns & Refunds Ledger with ACID Kardex Restock (`/stores/[storeSlug]/returns`).
 */
export function StoreReturnsView({
  initialData,
}: {
  initialData: MarketingWorkspacePayload;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [orderId, setOrderId] = useState(
    initialData.recentOrdersForReturns[0]?.id ?? "",
  );
  const [reason, setReason] = useState("");
  const [restockItems, setRestockItems] = useState(true);
  const [resolutionNote, setResolutionNote] = useState(
    "Devolución recibida y verificada en almacén.",
  );
  const [busy, setBusy] = useState(false);

  const canWrite = data.role !== "STAFF";

  async function handleCreateReturn(e: React.FormEvent) {
    e.preventDefault();
    if (!canWrite || !orderId || busy) return;
    const selectedOrder = data.recentOrdersForReturns.find(
      (o) => o.id === orderId,
    );
    if (!selectedOrder) return;

    setBusy(true);
    try {
      const updated = await postAction(data.store.slug, {
        action: "CREATE_RETURN",
        payload: {
          orderId,
          reason,
          refundAmountMinor: selectedOrder.totalMinor,
          restockItems,
        },
      });
      setData(updated);
      setReason("");
      toast.success("Solicitud de devolución registrada");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al registrar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleResolve(
    returnId: string,
    decision: "APPROVE_REFUND" | "REJECT",
  ) {
    if (!canWrite || busy) return;
    setBusy(true);
    try {
      const updated = await postAction(data.store.slug, {
        action: "RESOLVE_RETURN",
        returnId,
        payload: {
          decision,
          resolutionNote: resolutionNote.trim() || "Procesado por comercio.",
        },
      });
      setData(updated);
      toast.success(
        decision === "APPROVE_REFUND"
          ? "Reembolso aprobado y stock devuelto al Kardex"
          : "Solicitud de devolución rechazada",
      );
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al resolver.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="max-w-2xl">
          <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
            Devoluciones y reembolsos (`#044`)
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
            Gestiona solicitudes RMA, aprueba reembolsos y reincorpora existencias físicas de forma inmutable en el libro Kardex (`RF-02`).
          </p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card lg:col-span-7 overflow-hidden">
          <div className="border-b border-[var(--border-color)] px-6 py-4 flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Solicitudes RMA ({data.returns.length})
            </h2>
          </div>

          {data.returns.length === 0 ? (
            <p className="px-6 py-12 text-center text-[13.5px] text-[var(--text-secondary)]">
              Sin devoluciones registradas en este comercio.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-color)] text-[13px]">
              {data.returns.map((ret) => (
                <li key={ret.id} className="p-6 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-tech text-[13px] font-bold text-[var(--text-primary)]">
                        {ret.returnNumber}
                      </span>{" "}
                      <span className="text-[12px] text-[var(--text-secondary)]">
                        · Pedido {ret.orderNumber} ({ret.buyerEmail})
                      </span>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                        ret.status === "APPROVED_REFUNDED"
                          ? "bg-[var(--accent-green-soft)] text-[var(--accent-green-text)]"
                          : ret.status === "REJECTED"
                            ? "bg-[var(--accent-coral-soft)] text-[var(--accent-coral-text)]"
                            : "bg-[var(--accent-peach-soft)] text-[var(--accent-peach-text)]",
                      )}
                    >
                      {ret.status}
                    </span>
                  </div>

                  <p className="text-[var(--text-primary)]">{ret.reason}</p>
                  <p className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                    Importe a reembolsar:{" "}
                    <strong>{ret.refundAmountFormatted}</strong> ·{" "}
                    {ret.restockItems
                      ? "Con reposición automática a Kardex"
                      : "Sin reposición de inventario"}
                  </p>

                  {ret.status === "REQUESTED" && canWrite ? (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={resolutionNote}
                        onChange={(e) => setResolutionNote(e.target.value)}
                        aria-label="Nota de resolución"
                        className="studio-control h-9 flex-1 min-w-[200px] rounded-full px-3.5 text-[12px]"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleResolve(ret.id, "APPROVE_REFUND")}
                        className="obsidian-pressable inline-flex items-center gap-1 rounded-full bg-[var(--btn-teal-bg)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
                      >
                        <CheckCircle2 className="size-3.5" />
                        <span>Aprobar y reembolsar</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleResolve(ret.id, "REJECT")}
                        className="obsidian-pressable inline-flex items-center gap-1 rounded-full border border-[var(--accent-coral)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--accent-coral-text)] cursor-pointer"
                      >
                        <XCircle className="size-3.5" />
                        <span>Rechazar</span>
                      </button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <form
          onSubmit={handleCreateReturn}
          className="split-card lg:col-span-5 p-6 flex flex-col gap-4 h-fit"
        >
          <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-3">
            <RotateCcw className="size-4 text-[var(--accent-teal)]" />
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Registrar solicitud de devolución
            </h2>
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="rma-order"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Pedido pagado *
            </label>
            <select
              id="rma-order"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="studio-control h-11 rounded-xl px-3 text-[13px]"
            >
              {data.recentOrdersForReturns.length === 0 ? (
                <option value="">Sin pedidos pagados elegibles</option>
              ) : (
                data.recentOrdersForReturns.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} · {o.buyerEmail} ({o.totalFormatted})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="rma-reason"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Motivo de la devolución *
            </label>
            <textarea
              id="rma-reason"
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej. Cambio de talla solicitado dentro de ventana de garantía..."
              className="studio-control w-full rounded-xl px-3.5 py-2.5 text-[13px]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-[12.5px] font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={restockItems}
              onChange={(e) => setRestockItems(e.target.checked)}
              className="size-4 rounded accent-[var(--accent-teal)]"
            />
            <span>Reponer unidades físicas al Kardex al aprobar</span>
          </label>

          <button
            type="submit"
            disabled={!canWrite || !orderId || busy}
            className="obsidian-pressable mt-1 min-h-10 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
          >
            Abrir caso RMA
          </button>
        </form>
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#048` Dynamic Customer Segments (`/stores/[storeSlug]/customers/segments`).
 */
export function CustomerSegmentsView({
  initialData,
}: {
  initialData: MarketingWorkspacePayload;
}) {
  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Segmentos dinámicos de clientes (`#048`)
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Clasificación automática calculada sobre recurrencia, valor histórico (LTV) y ventana de actividad.
            </p>
          </div>
          <Link
            href={`/stores/${initialData.store.slug}/marketing/campaigns`}
            className="obsidian-pressable inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-[#171B1D] w-fit"
          >
            <span>Enviar campaña a segmento</span>
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {initialData.segments.map((seg) => (
          <section key={seg.code} className="split-card overflow-hidden">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-color)] px-6 py-5">
              <div>
                <div className="flex items-center gap-2">
                  <Users className="size-4 text-[var(--accent-teal)]" />
                  <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
                    {seg.label}
                  </h2>
                </div>
                <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
                  {seg.description}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[22px] font-bold text-[var(--text-primary)] tabular-nums">
                  {seg.customersCount}
                </p>
                <p className="text-[11.5px] text-[var(--text-secondary)] tabular-nums">
                  LTV {seg.totalLtvFormatted}
                </p>
              </div>
            </div>

            {seg.members.length === 0 ? (
              <p className="px-6 py-8 text-[12.5px] text-[var(--text-secondary)]">
                Ningún cliente clasificado en este segmento todavía.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-color)] text-[12.5px]">
                {seg.members.map((m) => (
                  <li
                    key={m.id}
                    className="px-6 py-3 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {m.fullName}
                      </span>
                      <span className="ml-2 text-[var(--text-secondary)]">
                        {m.email}
                      </span>
                    </div>
                    <span className="font-mono-tech font-semibold tabular-nums">
                      {m.totalSpentFormatted} ({m.ordersCount})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </SplitPageFrame>
  );
}

/**
 * `#049` Product Reviews & Ratings Moderation (`/stores/[storeSlug]/reviews`).
 */
export function ProductReviewsModerationView({
  initialData,
}: {
  initialData: MarketingWorkspacePayload;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [filter, setFilter] = useState<"ALL" | ProductReviewStatus>("ALL");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const canWrite = data.role !== "STAFF";
  const visible =
    filter === "ALL"
      ? data.reviews
      : data.reviews.filter((r) => r.status === filter);

  async function handleModerate(reviewId: string, status: ProductReviewStatus) {
    if (!canWrite || busyId) return;
    setBusyId(reviewId);
    try {
      const updated = await postAction(data.store.slug, {
        action: "MODERATE_REVIEW",
        reviewId,
        payload: {
          status,
          merchantReply: replyDrafts[reviewId] ?? undefined,
        },
      });
      setData(updated);
      toast.success(`Reseña actualizada a ${status}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al moderar.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
              Reseñas y valoraciones de productos (`#049`)
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
              Modera opiniones verificadas de compradores y publica respuestas oficiales del comercio.
            </p>
          </div>

          <div className="inline-flex rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] p-1 w-fit">
            {(
              [
                { id: "ALL", label: "Todas" },
                { id: "PENDING", label: "Pendientes" },
                { id: "APPROVED", label: "Aprobadas" },
                { id: "HIDDEN", label: "Ocultas" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "rounded-full px-3.5 py-1 text-[12px] cursor-pointer",
                  filter === tab.id
                    ? "bg-white text-[#171B1D] font-semibold"
                    : "text-[var(--text-header-muted)] hover:text-white",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <section className="split-card divide-y divide-[var(--border-color)] overflow-hidden">
        {visible.length === 0 ? (
          <p className="px-6 py-12 text-center text-[13.5px] text-[var(--text-secondary)]">
            No hay reseñas para el estado seleccionado.
          </p>
        ) : (
          visible.map((rev) => (
            <article key={rev.id} className="p-6 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-0.5 text-[12px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                    <Star className="size-3.5 fill-current" />
                    <span>{rev.rating} / 5</span>
                  </span>
                  <span className="font-bold text-[14.5px] text-[var(--text-primary)]">
                    {rev.title}
                  </span>
                </div>
                <span className="font-mono-tech text-[11.5px] font-semibold text-[var(--text-secondary)]">
                  {rev.productTitle} · {rev.status}
                </span>
              </div>

              <p className="text-[13.5px] leading-relaxed text-[var(--text-primary)]">
                {rev.body}
              </p>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Por {rev.customerName} ({rev.customerEmail})
                {rev.verifiedPurchase ? " · Compra verificada" : ""}
              </p>

              {rev.merchantReply ? (
                <div className="rounded-xl bg-[var(--bg-subtle)] px-4 py-2.5 text-[12.5px]">
                  <strong>Respuesta del comercio:</strong> {rev.merchantReply}
                </div>
              ) : null}

              {canWrite ? (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Responder públicamente al comprador (opcional)..."
                    value={replyDrafts[rev.id] ?? rev.merchantReply ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({
                        ...prev,
                        [rev.id]: e.target.value,
                      }))
                    }
                    className="studio-control h-9 flex-1 min-w-[220px] rounded-full px-3.5 text-[12px]"
                  />
                  <button
                    type="button"
                    disabled={busyId === rev.id}
                    onClick={() => handleModerate(rev.id, "APPROVED")}
                    className="obsidian-pressable rounded-full bg-[var(--btn-teal-bg)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--btn-teal-text)] cursor-pointer"
                  >
                    Aprobar
                  </button>
                  <button
                    type="button"
                    disabled={busyId === rev.id}
                    onClick={() => handleModerate(rev.id, "HIDDEN")}
                    className="obsidian-pressable rounded-full border border-[var(--border-strong)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--text-secondary)] cursor-pointer"
                  >
                    Ocultar
                  </button>
                </div>
              ) : null}
            </article>
          ))
        )}
      </section>
    </SplitPageFrame>
  );
}
