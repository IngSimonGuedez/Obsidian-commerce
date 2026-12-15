"use client";

import React, { useState } from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { toast } from "sonner";

export function StorefrontReturnsPortalView({
  storeName,
  storeSlug,
  returnWindowDays,
}: {
  storeName: string;
  storeSlug: string;
  returnWindowDays: number;
}) {
  const [orderNumber, setOrderNumber] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [reason, setReason] = useState("");
  const [issued, setIssued] = useState<{
    trackingNumber: string;
    carrierName: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/s/${storeSlug}/returns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, buyerEmail, reason }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "No se pudo emitir la guía.");
        return;
      }
      setIssued(json.result);
      toast.success("Guía de devolución generada.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[780px] px-5 sm:px-8 py-12 space-y-6">
      <header className="rounded-[20px] bg-[#161A1C] p-7 text-white">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7FE0F5]">
          Logística Inversa · Ventana de {returnWindowDays} días
        </p>
        <h1 className="mt-2 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em]">
          Portal de devoluciones — {storeName}
        </h1>
        <p className="mt-2 text-[14px] text-[#9EA8AC]">
          Ingresa el número de tu pedido entregado y tu correo para generar automáticamente tu guía de retorno.
        </p>
      </header>

      {issued ? (
        <div className="rounded-[16px] border border-[#0787A4]/30 bg-[#E5F4F6] p-6 text-[#171B1D] space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#0787A4]">
            <CheckCircle2 className="size-5" />
            Guía de devolución generada
          </div>
          <p className="text-[14px]">
            Transportista: <strong>{issued.carrierName}</strong> · Número de guía:{" "}
            <code className="font-mono font-bold">{issued.trackingNumber}</code>
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-[16px] border border-black/10 bg-white p-6 space-y-4"
        >
          <input
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Número de pedido (ej. ORD-2026-1001)"
            required
            className="h-10 w-full rounded-xl border border-black/15 px-3 font-mono text-[13.5px] text-[#171B1D]"
          />
          <input
            type="email"
            value={buyerEmail}
            onChange={(e) => setBuyerEmail(e.target.value)}
            placeholder="Correo usado en la compra"
            required
            className="h-10 w-full rounded-xl border border-black/15 px-3 text-[13.5px] text-[#171B1D]"
          />
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Describe el motivo de la devolución (talla, defecto, cambio)..."
            required
            className="w-full rounded-xl border border-black/15 p-3 text-[13.5px] text-[#171B1D]"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#161A1C] px-5 text-[13.5px] font-semibold text-white"
          >
            <RotateCcw className="size-4" />
            Generar guía de devolución
          </button>
        </form>
      )}
    </div>
  );
}
