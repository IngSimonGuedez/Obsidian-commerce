"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Heart,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import type { BuyerAccountPortalPayload } from "@/modules/marketing/marketing.service";
import { useStoreWishlist } from "@/modules/marketing/wishlist-store";
import { addVariantToStoredCart } from "@/modules/orders-checkout/cart-store";
import type { StorefrontThemeConfig } from "@/modules/storefront/theme-config";
import { cn } from "@/shared/lib/cn";

/**
 * `#099` Public Buyer Wishlist Page (`/s/[storeSlug]/wishlist`).
 * Strictly isolated per `storeSlug` (`RF-04`).
 */
export function StorefrontWishlistView({
  storeSlug,
  storeName,
  theme,
}: {
  storeSlug: string;
  storeName: string;
  theme: StorefrontThemeConfig;
}) {
  const { items, toggle, clear } = useStoreWishlist(storeSlug);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-12 flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/10 pb-6">
        <div>
          <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.03em]">
            Piezas guardadas en favoritos
          </h1>
          <p
            style={{ color: theme.palette.textSecondary }}
            className="mt-1 text-[14px]"
          >
            Tu selección personal en {storeName} ({items.length} piezas).
          </p>
        </div>

        {items.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              clear();
              toast.success("Lista de favoritos vaciada");
            }}
            className="rounded-full border border-black/15 px-4 py-1.5 text-[12px] font-semibold cursor-pointer"
          >
            Vaciar favoritos
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div
          style={{ backgroundColor: theme.palette.cardBg }}
          className="rounded-2xl border border-black/10 p-12 text-center flex flex-col items-center gap-3"
        >
          <Heart className="size-8 opacity-45" />
          <h2 className="text-[17px] font-bold">
            Aún no tienes piezas en favoritos
          </h2>
          <p
            style={{ color: theme.palette.textSecondary }}
            className="max-w-md text-[13.5px]"
          >
            Explora el catálogo y pulsa «Guardar en favoritos» en cualquier ficha para conservar tus piezas preferidas.
          </p>
          <Link
            href={`/s/${storeSlug}/catalog`}
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="obsidian-pressable mt-2 inline-flex h-10 items-center rounded-full px-5 text-[13px] font-bold"
          >
            Explorar catálogo
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.productId}
              style={{ backgroundColor: theme.palette.cardBg }}
              className="rounded-2xl border border-black/10 overflow-hidden flex flex-col justify-between"
            >
              <div>
                {item.imageUrl ? (
                  <Link href={`/s/${storeSlug}/products/${item.productSlug}`}>
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="aspect-square w-full object-cover"
                    />
                  </Link>
                ) : null}
                <div className="p-5">
                  <Link
                    href={`/s/${storeSlug}/products/${item.productSlug}`}
                    className="text-[16px] font-bold hover:underline"
                  >
                    {item.title}
                  </Link>
                  <p
                    style={{ color: theme.palette.textSecondary }}
                    className="mt-0.5 text-[12.5px]"
                  >
                    {item.variantTitle}
                  </p>
                  <p className="mt-2 text-[18px] font-bold tabular-nums">
                    {item.priceFormatted}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-black/10 p-4">
                <button
                  type="button"
                  onClick={() => {
                    addVariantToStoredCart(storeSlug, item.variantId, 1);
                    toast.success(`"${item.title}" movido al carrito.`);
                  }}
                  style={{
                    backgroundColor: theme.palette.accent,
                    color: theme.palette.accentText,
                  }}
                  className="obsidian-pressable inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-[12.5px] font-bold cursor-pointer"
                >
                  <ShoppingBag className="size-3.5" />
                  <span>Mover a la bolsa</span>
                </button>
                <button
                  type="button"
                  aria-label={`Quitar ${item.title}`}
                  onClick={() => toggle(item)}
                  className="inline-flex size-9 items-center justify-center rounded-full border border-black/15 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function BuyerAccountSubnav({
  storeSlug,
  active,
  theme,
}: {
  storeSlug: string;
  active: "profile" | "orders" | "addresses";
  theme: StorefrontThemeConfig;
}) {
  const tabs = [
    {
      id: "profile",
      label: "Mi perfil y puntos",
      href: `/s/${storeSlug}/account`,
      icon: User,
    },
    {
      id: "orders",
      label: "Mis pedidos",
      href: `/s/${storeSlug}/account/orders`,
      icon: Package,
    },
    {
      id: "addresses",
      label: "Direcciones guardadas",
      href: `/s/${storeSlug}/account/addresses`,
      icon: MapPin,
    },
  ] as const;

  return (
    <nav
      aria-label="Secciones de cuenta del comprador"
      className="flex flex-wrap items-center gap-2"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isCurrent = tab.id === active;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            style={
              isCurrent
                ? {
                    backgroundColor: theme.palette.accent,
                    color: theme.palette.accentText,
                  }
                : {
                    backgroundColor: theme.palette.cardBg,
                    color: theme.palette.textPrimary,
                  }
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-4 py-2 text-[12.5px] font-semibold"
          >
            <Icon className="size-3.5" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * `#106` Public Buyer Profile & Loyalty Portal (`/s/[storeSlug]/account`).
 */
export function StorefrontBuyerAccountView({
  initialPortal,
  theme,
}: {
  initialPortal: BuyerAccountPortalPayload;
  theme: StorefrontThemeConfig;
}) {
  const router = useRouter();
  const [portal, setPortal] = useState(initialPortal);
  const [fullName, setFullName] = useState(initialPortal.buyer.fullName);
  const [phone, setPhone] = useState(initialPortal.buyer.phone ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/s/${portal.buyer.storeSlug}/account/portal`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName, phone }),
        },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error?.message ?? "No se pudo actualizar.");
      }
      setPortal(payload);
      toast.success("Datos de comprador actualizados");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1100px] px-5 py-12 flex flex-col gap-8">
      <div className="flex flex-col gap-4 border-b border-black/10 pb-6">
        <BuyerAccountSubnav
          storeSlug={portal.buyer.storeSlug}
          active="profile"
          theme={theme}
        />
        <div>
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.03em]">
            Hola, {portal.buyer.fullName}
          </h1>
          <p
            style={{ color: theme.palette.textSecondary }}
            className="mt-1 text-[14px]"
          >
            Cuenta aislada de comprador en {portal.buyer.storeName} ·{" "}
            {portal.buyer.email}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveProfile}
          style={{ backgroundColor: theme.palette.cardBg }}
          className="lg:col-span-7 rounded-2xl border border-black/10 p-6 flex flex-col gap-4"
        >
          <h2 className="text-[17px] font-bold">Datos personales</h2>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="buyer-fullname"
              className="text-[12px] font-semibold"
            >
              Nombre completo
            </label>
            <input
              id="buyer-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="buyer-phone" className="text-[12px] font-semibold">
              Teléfono de contacto para entregas
            </label>
            <input
              id="buyer-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+57 300 000 0000"
              className="h-11 rounded-xl border border-black/15 bg-transparent px-3.5 text-[13.5px]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="obsidian-pressable mt-2 inline-flex h-10 w-fit items-center rounded-full px-6 text-[13px] font-bold cursor-pointer disabled:opacity-50"
          >
            {saving ? "Guardando..." : "Actualizar perfil"}
          </button>
        </form>

        <aside
          style={{ backgroundColor: theme.palette.cardBg }}
          className="lg:col-span-5 rounded-2xl border border-black/10 p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Award className="size-5" />
              <h2 className="text-[17px] font-bold">
                Resumen y fidelización
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-4 border-y border-black/10 py-4">
              <div>
                <p
                  style={{ color: theme.palette.textSecondary }}
                  className="text-[12px]"
                >
                  Puntos disponibles
                </p>
                <p className="mt-1 text-[26px] font-bold tabular-nums">
                  {portal.buyer.loyaltyPointsBalance}
                </p>
              </div>
              <div>
                <p
                  style={{ color: theme.palette.textSecondary }}
                  className="text-[12px]"
                >
                  Compras acumuladas
                </p>
                <p className="mt-1 text-[20px] font-bold tabular-nums">
                  {portal.buyer.totalSpentFormatted}
                </p>
              </div>
            </div>

            <p
              style={{ color: theme.palette.textSecondary }}
              className="text-[12.5px] leading-relaxed"
            >
              {portal.loyaltyProgram.isEnabled
                ? `Cada ${portal.loyaltyProgram.redemptionPointsStep} puntos equivalen a ${portal.loyaltyProgram.redemptionDiscountFormatted} de beneficio en esta tienda.`
                : "El comercio mantiene tu historial de pedidos activo en esta cuenta."}
            </p>
          </div>

          <Link
            href={`/s/${portal.buyer.storeSlug}/account/addresses`}
            className="inline-flex items-center gap-1.5 text-[13px] font-bold hover:underline"
          >
            <MapPin className="size-4" />
            <span>
              Gestionar libreta de direcciones ({portal.buyer.savedAddresses.length})
            </span>
          </Link>
        </aside>
      </div>
    </div>
  );
}

/**
 * `#109` Buyer Saved Delivery Addresses Book (`/s/[storeSlug]/account/addresses`).
 */
export function StorefrontBuyerAddressesView({
  initialPortal,
  theme,
}: {
  initialPortal: BuyerAccountPortalPayload;
  theme: StorefrontThemeConfig;
}) {
  const router = useRouter();
  const [portal, setPortal] = useState(initialPortal);
  const [label, setLabel] = useState("Casa");
  const [recipientName, setRecipientName] = useState(
    initialPortal.buyer.fullName,
  );
  const [phone, setPhone] = useState(initialPortal.buyer.phone ?? "");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [countryCode, setCountryCode] = useState("CO");
  const [isDefault, setIsDefault] = useState(true);
  const [busy, setBusy] = useState(false);

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/s/${portal.buyer.storeSlug}/account/portal`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label,
            recipientName,
            phone,
            addressLine1,
            city,
            region,
            countryCode,
            isDefault,
          }),
        },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error?.message ?? "No se pudo guardar la dirección.",
        );
      }
      setPortal(payload);
      setAddressLine1("");
      toast.success("Dirección de entrega guardada");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(addressId: string) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/s/${portal.buyer.storeSlug}/account/portal?addressId=${encodeURIComponent(addressId)}`,
        { method: "DELETE" },
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error?.message ?? "No se pudo eliminar.");
      }
      setPortal(payload);
      toast.success("Dirección eliminada");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1100px] px-5 py-12 flex flex-col gap-8">
      <div className="flex flex-col gap-4 border-b border-black/10 pb-6">
        <BuyerAccountSubnav
          storeSlug={portal.buyer.storeSlug}
          active="addresses"
          theme={theme}
        />
        <div>
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.03em]">
            Direcciones de entrega guardadas (`#109`)
          </h1>
          <p
            style={{ color: theme.palette.textSecondary }}
            className="mt-1 text-[14px]"
          >
            Agiliza tus próximas compras en {portal.buyer.storeName} con tu dirección principal predefinida.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          style={{ backgroundColor: theme.palette.cardBg }}
          className="lg:col-span-7 rounded-2xl border border-black/10 overflow-hidden h-fit"
        >
          <div className="border-b border-black/10 px-6 py-4 font-bold">
            Libreta activa ({portal.buyer.savedAddresses.length})
          </div>

          {portal.buyer.savedAddresses.length === 0 ? (
            <p
              style={{ color: theme.palette.textSecondary }}
              className="px-6 py-12 text-center text-[13.5px]"
            >
              Aún no has guardado direcciones en esta tienda.
            </p>
          ) : (
            <ul className="divide-y divide-black/10 text-[13.5px]">
              {portal.buyer.savedAddresses.map((addr) => (
                <li
                  key={addr.id}
                  className="p-6 flex items-start justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{addr.label}</span>
                      {addr.isDefault ? (
                        <span
                          style={{
                            backgroundColor: theme.palette.accent,
                            color: theme.palette.accentText,
                          }}
                          className="rounded-full px-2.5 py-0.5 text-[10.5px] font-bold"
                        >
                          Principal
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 font-medium">{addr.recipientName}</p>
                    <p style={{ color: theme.palette.textSecondary }}>
                      {addr.addressLine1} · {addr.city}, {addr.region} (
                      {addr.countryCode})
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label={`Eliminar ${addr.label}`}
                    onClick={() => handleDelete(addr.id)}
                    className={cn(
                      "inline-flex size-8 items-center justify-center rounded-full border border-black/15 cursor-pointer",
                      busy && "opacity-50",
                    )}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form
          onSubmit={handleAddAddress}
          style={{ backgroundColor: theme.palette.cardBg }}
          className="lg:col-span-5 rounded-2xl border border-black/10 p-6 flex flex-col gap-3.5 h-fit"
        >
          <h2 className="text-[16.5px] font-bold border-b border-black/10 pb-3">
            Agregar dirección
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              aria-label="Etiqueta de dirección"
              placeholder="Etiqueta (Casa, Estudio)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="h-10 rounded-xl border border-black/15 bg-transparent px-3 text-[13px]"
            />
            <input
              type="text"
              required
              aria-label="Destinatario"
              placeholder="Nombre destinatario"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="h-10 rounded-xl border border-black/15 bg-transparent px-3 text-[13px]"
            />
          </div>

          <input
            type="text"
            required
            aria-label="Dirección principal"
            placeholder="Calle, número, apartamento..."
            value={addressLine1}
            onChange={(e) => setAddressLine1(e.target.value)}
            className="h-10 rounded-xl border border-black/15 bg-transparent px-3 text-[13px]"
          />

          <div className="grid grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              aria-label="Ciudad"
              placeholder="Ciudad"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-10 rounded-xl border border-black/15 bg-transparent px-3 text-[13px]"
            />
            <input
              type="text"
              required
              aria-label="Departamento o región"
              placeholder="Región"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="h-10 rounded-xl border border-black/15 bg-transparent px-3 text-[13px]"
            />
            <input
              type="text"
              maxLength={2}
              required
              aria-label="Código país ISO"
              placeholder="CO"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
              className="h-10 rounded-xl border border-black/15 bg-transparent px-3 font-mono-tech text-[13px]"
            />
          </div>

          <input
            type="tel"
            aria-label="Teléfono de entrega"
            placeholder="Teléfono (opcional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-10 rounded-xl border border-black/15 bg-transparent px-3 text-[13px]"
          />

          <label className="inline-flex items-center gap-2 text-[12.5px] font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="size-4"
            />
            <span>Marcar como dirección predeterminada</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentText,
            }}
            className="obsidian-pressable mt-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-5 text-[13px] font-bold cursor-pointer disabled:opacity-50"
          >
            <Plus className="size-4" />
            <span>Guardar dirección</span>
          </button>
        </form>
      </div>
    </div>
  );
}
