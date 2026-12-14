"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LogOut, Package, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import type { AuthenticatedBuyerProfile } from "@/modules/customers/customers.service";
import {
  formatOrderStatusBadge,
  formatProviderLabel,
} from "@/modules/orders-checkout/ui/merchant-orders-view";
import type { StorefrontThemeConfig } from "@/modules/storefront/theme-config";
import { HEADING_FONT_CLASSES } from "@/modules/storefront/ui/storefront-shell";
import { cn } from "@/shared/lib/cn";

/**
 * `#103` Buyer Registration & `#104` Buyer Login Form scoped strictly to `storeSlug` (`RF-03`).
 */
export function StorefrontBuyerAuthForm({
  storeSlug,
  storeName,
  mode,
  theme,
}: {
  storeSlug: string;
  storeName: string;
  mode: "login" | "register";
  theme: StorefrontThemeConfig;
}) {
  const router = useRouter();
  const headingFont = HEADING_FONT_CLASSES[theme.typography.headingFont];

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    try {
      setBusy(true);
      const endpoint =
        mode === "register"
          ? `/api/s/${storeSlug}/account/register`
          : `/api/s/${storeSlug}/account/login`;

      const payload =
        mode === "register"
          ? { fullName, email, phone, password }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(
          json?.error?.message ?? "No fue posible autenticar tu cuenta.",
        );
        return;
      }

      toast.success(
        mode === "register"
          ? "Cuenta creada y pedidos vinculados."
          : "Bienvenido de vuelta.",
      );
      router.push(`/s/${storeSlug}/account/orders`);
      router.refresh();
    } catch {
      setErrorMsg("Error de conexión con la tienda.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-5 py-14">
      <form
        onSubmit={handleSubmit}
        style={{ backgroundColor: theme.palette.cardBg }}
        className="rounded-2xl border border-black/10 p-7 sm:p-8 flex flex-col gap-5"
      >
        <div className="flex flex-col gap-1.5">
          <span
            style={{ color: theme.palette.accent }}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em]"
          >
            <ShieldCheck className="size-3.5" />
            <span>Cuenta exclusiva en {storeName}</span>
          </span>
          <h1 className={cn("text-[26px] font-bold tracking-[-0.025em]", headingFont)}>
            {mode === "register" ? "Crear cuenta de comprador" : "Iniciar sesión"}
          </h1>
          <p
            style={{ color: theme.palette.textSecondary }}
            className="text-[13px] leading-relaxed"
          >
            {mode === "register"
              ? "Si ya compraste como invitado con este correo, vincularemos automáticamente tus pedidos previos (CB-04)."
              : "Consulta el estado de tus compras y agiliza tus próximos pedidos."}
          </p>
        </div>

        {errorMsg ? (
          <p
            role="alert"
            className="rounded-xl bg-[#FCECEB] px-3.5 py-2.5 text-[12.5px] font-medium text-[#8C2D27]"
          >
            {errorMsg}
          </p>
        ) : null}

        {mode === "register" ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="buyer-name" className="text-[12px] font-semibold">
              Nombre y apellido *
            </label>
            <input
              id="buyer-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Valentina Mendoza"
              className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px]"
            />
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="buyer-email" className="text-[12px] font-semibold">
            Correo electrónico *
          </label>
          <input
            id="buyer-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="cliente@dominio.com"
            className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px]"
          />
        </div>

        {mode === "register" ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="buyer-phone" className="text-[12px] font-semibold">
              Teléfono (opcional)
            </label>
            <input
              id="buyer-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+57 310 000 0000"
              className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px]"
            />
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="buyer-pass" className="text-[12px] font-semibold">
            Contraseña {mode === "register" ? "(mín. 8 caracteres) *" : "*"}
          </label>
          <input
            id="buyer-pass"
            type="password"
            required
            minLength={mode === "register" ? 8 : 1}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px]"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          style={{
            backgroundColor: theme.palette.accent,
            color: theme.palette.accentText,
          }}
          className="h-11 w-full rounded-full px-6 text-[13.5px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {mode === "register" ? (
            <UserPlus className="size-4" />
          ) : null}
          <span>
            {busy
              ? "Procesando…"
              : mode === "register"
                ? "Crear mi cuenta"
                : "Entrar a mi cuenta"}
          </span>
        </button>

        <p
          style={{ color: theme.palette.textSecondary }}
          className="text-center text-[12.5px]"
        >
          {mode === "register" ? (
            <>
              ¿Ya tienes cuenta en esta tienda?{" "}
              <Link
                href={`/s/${storeSlug}/account/login`}
                style={{ color: theme.palette.accent }}
                className="font-bold hover:underline"
              >
                Inicia sesión
              </Link>
            </>
          ) : (
            <>
              ¿Aún no tienes cuenta?{" "}
              <Link
                href={`/s/${storeSlug}/account/register`}
                style={{ color: theme.palette.accent }}
                className="font-bold hover:underline"
              >
                Crear cuenta gratis
              </Link>
            </>
          )}
        </p>
      </form>
    </div>
  );
}

/**
 * `#107` Authenticated Buyer Orders Portal (`/s/[storeSlug]/account/orders`).
 */
export function StorefrontBuyerOrdersPortal({
  storeSlug,
  buyer,
  orders,
  theme,
}: {
  storeSlug: string;
  buyer: AuthenticatedBuyerProfile;
  orders: ReadonlyArray<{
    readonly id: string;
    readonly orderNumber: string;
    readonly lookupToken: string;
    readonly status: string;
    readonly paymentStatus: string;
    readonly fulfillmentStatus: string;
    readonly totalFormatted: string;
    readonly paymentProvider: string;
    readonly trackingNumber: string | null;
    readonly createdAt: string;
  }>;
  theme: StorefrontThemeConfig;
}) {
  const router = useRouter();
  const headingFont = HEADING_FONT_CLASSES[theme.typography.headingFont];

  async function handleLogout() {
    await fetch(`/api/s/${storeSlug}/account/logout`, { method: "POST" });
    toast.success("Sesión cerrada en esta tienda.");
    router.push(`/s/${storeSlug}`);
    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-[1100px] px-5 sm:px-8 py-10 flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/10 pb-6">
        <div>
          <span
            style={{ color: theme.palette.accent }}
            className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.14em]"
          >
            Portal del Comprador · #107
          </span>
          <h1 className={cn("mt-1 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em]", headingFont)}>
            Hola, {buyer.fullName}
          </h1>
          <p
            style={{ color: theme.palette.textSecondary }}
            className="text-[13px]"
          >
            {buyer.email} · {orders.length}{" "}
            {orders.length === 1 ? "pedido registrado" : "pedidos registrados"}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/15 px-4 text-[12.5px] font-semibold cursor-pointer hover:bg-black/5"
        >
          <LogOut className="size-3.5" />
          <span>Cerrar sesión</span>
        </button>
      </div>

      {orders.length === 0 ? (
        <div
          style={{ backgroundColor: theme.palette.cardBg }}
          className="rounded-2xl border border-black/10 p-12 text-center flex flex-col items-center gap-3"
        >
          <Package className="size-8 opacity-50" />
          <p className="text-[16px] font-bold">
            Aún no tienes pedidos en esta tienda
          </p>
          <Link
            href={`/s/${storeSlug}/catalog`}
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="mt-1 inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[12.5px] font-bold"
          >
            <span>Explorar catálogo</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          {orders.map((ord) => {
            const badge = formatOrderStatusBadge(ord.status);
            return (
              <article
                key={ord.id}
                style={{ backgroundColor: theme.palette.cardBg }}
                className="rounded-2xl border border-black/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono-tech text-[15px] font-bold">
                      {ord.orderNumber}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        badge.className,
                      )}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p
                    style={{ color: theme.palette.textSecondary }}
                    className="text-[12.5px]"
                  >
                    {new Date(ord.createdAt).toLocaleDateString("es-419")} ·{" "}
                    {formatProviderLabel(ord.paymentProvider)}
                    {ord.trackingNumber
                      ? ` · Guía: ${ord.trackingNumber}`
                      : ""}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <span className="text-[16px] font-bold tabular-nums">
                    {ord.totalFormatted}
                  </span>
                  <Link
                    href={`/s/${storeSlug}/orders/${encodeURIComponent(ord.orderNumber)}?token=${encodeURIComponent(ord.lookupToken)}`}
                    style={{
                      backgroundColor: theme.palette.accent,
                      color: theme.palette.accentText,
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] font-bold"
                  >
                    <span>Seguimiento</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
