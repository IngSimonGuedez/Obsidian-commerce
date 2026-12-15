"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2, FileSpreadsheet, Send } from "lucide-react";
import { toast } from "sonner";
import type { B2bCatalogVariantOption } from "@/modules/b2b/b2b-wholesale.service";
import type { CurrencyCode } from "@/shared/domain/money";

export function StorefrontWholesalePortalView({
  storeName,
  storeSlug,
  currencyCode,
  variants,
}: {
  storeName: string;
  storeSlug: string;
  currencyCode: CurrencyCode;
  variants: readonly B2bCatalogVariantOption[];
}) {
  const [companyName, setCompanyName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [appliedOk, setAppliedOk] = useState(false);

  const [rfqCompany, setRfqCompany] = useState("");
  const [rfqName, setRfqName] = useState("");
  const [rfqEmail, setRfqEmail] = useState("");
  const [selectedVariantId, setSelectedVariantId] = useState(
    variants[0]?.variantId ?? "",
  );
  const [quantity, setQuantity] = useState("25");
  const [notes, setNotes] = useState("");
  const [createdQuoteNumber, setCreatedQuoteNumber] = useState<string | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  async function handleCompanyApplication(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/s/${storeSlug}/b2b`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "APPLY_COMPANY",
          companyName,
          taxId,
          contactName,
          contactEmail,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "No se pudo registrar la solicitud.");
        return;
      }
      setAppliedOk(true);
      toast.success("Solicitud corporativa enviada para verificación.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRfqSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedVariantId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/s/${storeSlug}/b2b`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SUBMIT_RFQ",
          companyName: rfqCompany,
          requesterName: rfqName,
          requesterEmail: rfqEmail,
          notes,
          lines: [{ variantId: selectedVariantId, quantity: Number(quantity) }],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error?.message ?? "No se pudo enviar la cotización.");
        return;
      }
      setCreatedQuoteNumber(json.quote.quoteNumber);
      toast.success(`Cotización ${json.quote.quoteNumber} registrada.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 py-12 space-y-10">
      <header className="rounded-[20px] bg-[#161A1C] p-7 sm:p-10 text-white">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7FE0F5]">
          Canal Corporativo & Distribución · {currencyCode}
        </p>
        <h1 className="mt-2 text-[30px] sm:text-[38px] font-bold tracking-[-0.03em]">
          Portal Mayorista B2B — {storeName}
        </h1>
        <p className="mt-2 max-w-2xl text-[14.5px] text-[#9EA8AC]">
          Solicita apertura de cuenta empresarial con condiciones NET-15/30/60 o envía una solicitud de cotización por volumen (RFQ) directamente a nuestro equipo comercial.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Registro de Cuenta Empresarial */}
        <section className="rounded-[16px] border border-black/10 bg-white p-6 space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#E5F4F6] text-[#0787A4]">
              <Building2 className="size-5" />
            </span>
            <div>
              <h2 className="text-[17px] font-bold text-[#171B1D]">
                Apertura de cuenta empresarial
              </h2>
              <p className="text-[12.5px] text-[#5B6468]">
                Accede a listas de precios mayoristas y cupo de crédito.
              </p>
            </div>
          </div>

          {appliedOk ? (
            <div className="flex items-center gap-2.5 rounded-xl bg-[#E5F4F6] p-4 text-[13.5px] font-semibold text-[#0787A4]">
              <CheckCircle2 className="size-5" />
              Recibimos los datos fiscales de tu empresa. Te notificaremos al aprobar tu cuenta.
            </div>
          ) : (
            <form onSubmit={handleCompanyApplication} className="space-y-3">
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Razón social"
                required
                className="h-10 w-full rounded-xl border border-black/15 px-3 text-[13.5px] text-[#171B1D]"
              />
              <input
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                placeholder="Identificación fiscal (NIT / RUT / RFC / EIN)"
                required
                className="h-10 w-full rounded-xl border border-black/15 px-3 font-mono text-[13.5px] text-[#171B1D]"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Nombre de contacto"
                  required
                  className="h-10 rounded-xl border border-black/15 px-3 text-[13.5px] text-[#171B1D]"
                />
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Correo corporativo"
                  required
                  className="h-10 rounded-xl border border-black/15 px-3 text-[13.5px] text-[#171B1D]"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#161A1C] px-5 text-[13.5px] font-semibold text-white"
              >
                Solicitar cuenta mayorista
              </button>
            </form>
          )}
        </section>

        {/* Solicitud de Cotización por Volumen (RFQ) */}
        <section className="rounded-[16px] border border-black/10 bg-white p-6 space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#FDF3E7] text-[#9E6124]">
              <FileSpreadsheet className="size-5" />
            </span>
            <div>
              <h2 className="text-[17px] font-bold text-[#171B1D]">
                Cotización rápida por volumen (RFQ)
              </h2>
              <p className="text-[12.5px] text-[#5B6468]">
                Si ya tienes cuenta aprobada, tu escala B2B se aplica al instante.
              </p>
            </div>
          </div>

          {createdQuoteNumber ? (
            <div className="rounded-xl bg-[#E5F4F6] p-4 text-[13.5px] text-[#0787A4]">
              <p className="font-bold">
                Solicitud registrada: <span className="font-mono">{createdQuoteNumber}</span>
              </p>
              <p className="mt-1 text-[12.5px]">
                Nuestro equipo revisará el lote solicitado y enviará la confirmación formal a tu correo.
              </p>
            </div>
          ) : (
            <form onSubmit={handleRfqSubmit} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  value={rfqCompany}
                  onChange={(e) => setRfqCompany(e.target.value)}
                  placeholder="Empresa solicitante"
                  required
                  className="h-10 rounded-xl border border-black/15 px-3 text-[13.5px] text-[#171B1D]"
                />
                <input
                  value={rfqName}
                  onChange={(e) => setRfqName(e.target.value)}
                  placeholder="Tu nombre"
                  required
                  className="h-10 rounded-xl border border-black/15 px-3 text-[13.5px] text-[#171B1D]"
                />
              </div>
              <input
                type="email"
                value={rfqEmail}
                onChange={(e) => setRfqEmail(e.target.value)}
                placeholder="Correo corporativo"
                required
                className="h-10 w-full rounded-xl border border-black/15 px-3 text-[13.5px] text-[#171B1D]"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={selectedVariantId}
                  onChange={(e) => setSelectedVariantId(e.target.value)}
                  className="sm:col-span-2 h-10 rounded-xl border border-black/15 px-3 text-[13px] text-[#171B1D]"
                >
                  {variants.length === 0 ? (
                    <option value="">Sin productos publicados aún</option>
                  ) : (
                    variants.map((v) => (
                      <option key={v.variantId} value={v.variantId}>
                        {v.label} — Retail {v.retailPriceFormatted}
                      </option>
                    ))
                  )}
                </select>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="Cantidad"
                  required
                  className="h-10 rounded-xl border border-black/15 px-3 font-mono text-[13.5px] text-[#171B1D]"
                />
              </div>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas de entrega, destino o frecuencia de reposición..."
                className="w-full rounded-xl border border-black/15 p-3 text-[13px] text-[#171B1D]"
              />
              <button
                type="submit"
                disabled={busy || !selectedVariantId}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0787A4] px-5 text-[13.5px] font-semibold text-white"
              >
                <Send className="size-4" />
                Enviar solicitud RFQ
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
