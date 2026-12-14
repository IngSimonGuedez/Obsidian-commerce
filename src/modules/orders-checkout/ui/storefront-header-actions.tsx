"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Heart, ShoppingBag, User } from "lucide-react";
import { useStoreWishlist } from "@/modules/marketing/wishlist-store";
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
  const { count: wishlistCount } = useStoreWishlist(storeSlug);
  const [buyerFirstName, setBuyerFirstName] = useState<string | null>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const prevCountRef = useRef(totalCount);

  useEffect(() => {
    if (totalCount > prevCountRef.current) {
      setPulseKey((k) => k + 1);
    }
    prevCountRef.current = totalCount;
  }, [totalCount]);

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
        href={`/s/${storeSlug}/wishlist`}
        aria-label={`Favoritos (${wishlistCount})`}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 text-[12px] font-medium transition-opacity hover:opacity-90"
      >
        <Heart className="size-3.5" aria-hidden="true" />
        <span className="tabular-nums">{wishlistCount}</span>
      </Link>

      <Link
        href={
          buyerFirstName
            ? `/s/${storeSlug}/account`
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
        className="obsidian-pressable inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12px] font-bold"
      >
        <ShoppingBag className="size-3.5" aria-hidden="true" />
        <motion.span
          key={pulseKey}
          initial={
            pulseKey > 0
              ? { transform: "scale(1.28)" }
              : { transform: "scale(1)" }
          }
          animate={{ transform: "scale(1)" }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          data-testid="header-cart-count"
          className="inline-block tabular-nums"
        >
          {totalCount}
        </motion.span>
      </Link>
    </div>
  );
}
