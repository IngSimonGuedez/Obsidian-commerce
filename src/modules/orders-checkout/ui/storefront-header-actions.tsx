"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, User } from "lucide-react";
import { useStoreCart } from "@/modules/orders-checkout/cart-store";

export function StorefrontHeaderActions({
  storeSlug,
  accentColor,
  accentTextColor,
}: {
  storeSlug: string;
  accentColor: string;
  accentTextColor: string;
}) {
  const { totalCount } = useStoreCart(storeSlug);
  const [buyerFirstName, setBuyerFirstName] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/s/${storeSlug}/account/me`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return;
        const name = data?.buyer?.fullName;
        if (typeof name === "string" && name.trim()) {
          setBuyerFirstName(name.trim().split(" ")[0] ?? null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [storeSlug]);

  return (
    <div className="flex items-center gap-2">
      <Link
        href={
          buyerFirstName
            ? `/s/${storeSlug}/account/orders`
            : `/s/${storeSlug}/account/login`
        }
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 text-[12px] font-medium transition-opacity hover:opacity-90"
      >
        <User className="size-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">
          {buyerFirstName ?? "Mi cuenta"}
        </span>
      </Link>

      <Link
        href={`/s/${storeSlug}/cart`}
        aria-label={`Carrito de compras (${totalCount})`}
        style={{
          backgroundColor: accentColor,
          color: accentTextColor,
        }}
        className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-bold transition-opacity hover:opacity-90"
      >
        <ShoppingBag className="size-3.5" aria-hidden="true" />
        <span data-testid="header-cart-count" className="tabular-nums">
          {totalCount}
        </span>
      </Link>
    </div>
  );
}
