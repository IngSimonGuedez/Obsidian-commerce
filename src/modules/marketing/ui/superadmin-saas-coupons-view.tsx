"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Tag } from "lucide-react";
import { toast } from "sonner";
import type { SaasPlatformCouponRow } from "@/modules/marketing/marketing.service";
import type { SaasCouponDiscountType } from "@/shared/db/schema";
import { cn } from "@/shared/lib/cn";
import { SplitPageFrame } from "@/shared/ui/split-page-shell";

/**
 * `#124` Superadmin Global SaaS Subscription Coupons (`/admin/coupons`).
 */
export function SuperadminSaasCouponsView({
  initialCoupons,
}: {
  initialCoupons: ReadonlyArray<SaasPlatformCouponRow>;
}) {
  const router = useRouter();
  const [coupons, setCoupons] = useState(initialCoupons);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] =
    useState<SaasCouponDiscountType>("PERCENTAGE");
  const [rawVal, setRawVal] = useState("25");
  const [maxRedemptions, setMaxRedemptions] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const num = Math.max(1, Number(rawVal) || 1);
      const discountValue =
        discountType === "PERCENTAGE"
          ? Math.min(10000, Math.round(num * 100))
          : Math.round(num * 100);

      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          description,
          discountType,
          discountValue,
          applicableTiers: ["STARTER", "PROFESSIONAL", "ENTERPRISE"],
          maxRedemptions: maxRedemptions.trim()
            ? Math.max(1, Number(maxRedemptions))
            : null,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo emitir el cupón SaaS.",
        );
      }
      setCoupons(payload.coupons);
      setCode("");
      setDescription("");
      toast.success("Cupón comercial SaaS emitido y auditado");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggle(couponId: string, isActive: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ couponId, isActive }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error?.message ?? "No se pudo actualizar.");
      }
      setCoupons(payload.coupons);
      toast.success(isActive ? "Cupón SaaS habilitado" : "Cupón SaaS pausado");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SplitPageFrame
      headerContent={
        <div className="max-w-2xl">
          <h1 className="text-[28px] sm:text-[34px] font-bold leading-tight tracking-[-0.03em] text-white">
            Cupones comerciales SaaS (`#124`)
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[var(--text-header-muted)]">
            Incentivos en USD o porcentaje para adquisición de planes Starter, Professional y Enterprise con trazabilidad en{" "}
            <code className="font-mono-tech text-white">audit_logs</code>.
          </p>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="split-card lg:col-span-7 overflow-hidden">
          <div className="border-b border-[var(--border-color)] px-6 py-4 flex items-center gap-2">
            <Tag className="size-4 text-[var(--accent-teal)]" />
            <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
              Cupones de adquisición ({coupons.length})
            </h2>
          </div>

          {coupons.length === 0 ? (
            <p className="px-6 py-12 text-center text-[13.5px] text-[var(--text-secondary)]">
              Sin cupones comerciales SaaS emitidos todavía.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-color)]">
              {coupons.map((c) => (
                <li
                  key={c.id}
                  className="px-6 py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tech text-[14px] font-bold text-[var(--text-primary)]">
                        {c.code}
                      </span>
                      <span className="rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-teal-text)] tabular-nums">
                        {c.discountLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                      Planes: {c.applicableTiers.join(", ")} · Redenciones:{" "}
                      {c.redeemedCount}
                      {c.maxRedemptions ? ` / ${c.maxRedemptions}` : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggle(c.id, !c.isActive)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-[12px] font-semibold cursor-pointer",
                      c.isActive
                        ? "border border-[var(--border-strong)] text-[var(--text-primary)]"
                        : "bg-[var(--btn-teal-bg)] text-[var(--btn-teal-text)]",
                    )}
                  >
                    {c.isActive ? "Pausar" : "Reactivar"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form
          onSubmit={handleCreate}
          className="split-card lg:col-span-5 p-6 flex flex-col gap-4 h-fit"
        >
          <h2 className="text-[16px] font-bold text-[var(--text-primary)] border-b border-[var(--border-color)] pb-3">
            Emitir cupón SaaS
          </h2>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="saas-cpn-code"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Código comercial *
            </label>
            <input
              id="saas-cpn-code"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="LATAM2026"
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="saas-cpn-type"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                Modalidad
              </label>
              <select
                id="saas-cpn-type"
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as SaasCouponDiscountType)
                }
                className="studio-control h-11 rounded-xl px-3 text-[13px]"
              >
                <option value="PERCENTAGE">Porcentaje (%)</option>
                <option value="FIXED_USD">Monto fijo (USD)</option>
              </select>
            </div>

            <div className="studio-field flex flex-col gap-1.5">
              <label
                htmlFor="saas-cpn-val"
                className="text-[12px] font-semibold text-[var(--text-primary)]"
              >
                {discountType === "PERCENTAGE" ? "Descuento (%)" : "Monto USD"}
              </label>
              <input
                id="saas-cpn-val"
                type="number"
                min={1}
                required
                value={rawVal}
                onChange={(e) => setRawVal(e.target.value)}
                className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] tabular-nums"
              />
            </div>
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="saas-cpn-max"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Tope de contrataciones (opcional)
            </label>
            <input
              id="saas-cpn-max"
              type="number"
              min={1}
              value={maxRedemptions}
              onChange={(e) => setMaxRedemptions(e.target.value)}
              placeholder="Sin límite"
              className="studio-control font-mono-tech h-11 rounded-xl px-3.5 text-[13px] tabular-nums"
            />
          </div>

          <div className="studio-field flex flex-col gap-1.5">
            <label
              htmlFor="saas-cpn-desc"
              className="text-[12px] font-semibold text-[var(--text-primary)]"
            >
              Campaña / Alianza
            </label>
            <input
              id="saas-cpn-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Programa aceleradoras LATAM"
              className="studio-control h-11 rounded-xl px-3.5 text-[13px]"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="obsidian-pressable mt-1 inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[var(--btn-teal-bg)] px-5 text-[13px] font-semibold text-[var(--btn-teal-text)] cursor-pointer disabled:opacity-50"
          >
            <Plus className="size-4" />
            <span>Crear cupón SaaS</span>
          </button>
        </form>
      </div>
    </SplitPageFrame>
  );
}
