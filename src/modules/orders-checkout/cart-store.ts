"use client";

import { useCallback, useEffect, useState } from "react";

export interface StoredCartLine {
  readonly variantId: string;
  readonly quantity: number;
}

const CART_EVENT_NAME = "obsidian:cart-updated";

export function getStoreCartStorageKey(storeSlug: string): string {
  return `obsidian_cart:${storeSlug.trim().toLowerCase()}`;
}

export function readStoredCartLines(storeSlug: string): StoredCartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getStoreCartStorageKey(storeSlug));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is StoredCartLine =>
          Boolean(item) &&
          typeof item.variantId === "string" &&
          typeof item.quantity === "number" &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0,
      )
      .map((item) => ({
        variantId: item.variantId,
        quantity: Math.min(99, item.quantity),
      }));
  } catch {
    return [];
  }
}

export function writeStoredCartLines(
  storeSlug: string,
  lines: readonly StoredCartLine[],
): void {
  if (typeof window === "undefined") return;
  try {
    const key = getStoreCartStorageKey(storeSlug);
    if (lines.length === 0) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(lines));
    }
    window.dispatchEvent(
      new CustomEvent(CART_EVENT_NAME, { detail: { storeSlug } }),
    );
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function addVariantToStoredCart(
  storeSlug: string,
  variantId: string,
  deltaQuantity = 1,
  maxStock?: number,
): StoredCartLine[] {
  const current = readStoredCartLines(storeSlug);
  const existing = current.find((l) => l.variantId === variantId);
  const cap =
    typeof maxStock === "number" && maxStock > 0 ? Math.min(99, maxStock) : 99;

  let next: StoredCartLine[];
  if (existing) {
    next = current.map((l) =>
      l.variantId === variantId
        ? { ...l, quantity: Math.min(cap, l.quantity + deltaQuantity) }
        : l,
    );
  } else {
    next = [
      ...current,
      { variantId, quantity: Math.min(cap, Math.max(1, deltaQuantity)) },
    ];
  }

  writeStoredCartLines(storeSlug, next);
  return next;
}

/**
 * Multi-tenant reactive Shopping Cart hook isolated strictly by `storeSlug`.
 */
export function useStoreCart(storeSlug: string) {
  const [lines, setLines] = useState<StoredCartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setLines(readStoredCartLines(storeSlug));
    setHydrated(true);

    const handleSync = () => {
      setLines(readStoredCartLines(storeSlug));
    };

    window.addEventListener(CART_EVENT_NAME, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(CART_EVENT_NAME, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, [storeSlug]);

  const setQuantity = useCallback(
    (variantId: string, quantity: number) => {
      const current = readStoredCartLines(storeSlug);
      const next =
        quantity <= 0
          ? current.filter((l) => l.variantId !== variantId)
          : current.map((l) =>
              l.variantId === variantId
                ? { ...l, quantity: Math.min(99, Math.trunc(quantity)) }
                : l,
            );
      writeStoredCartLines(storeSlug, next);
      setLines(next);
    },
    [storeSlug],
  );

  const removeItem = useCallback(
    (variantId: string) => {
      const next = readStoredCartLines(storeSlug).filter(
        (l) => l.variantId !== variantId,
      );
      writeStoredCartLines(storeSlug, next);
      setLines(next);
    },
    [storeSlug],
  );

  const clearCart = useCallback(() => {
    writeStoredCartLines(storeSlug, []);
    setLines([]);
  }, [storeSlug]);

  const totalCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  return {
    lines,
    hydrated,
    totalCount,
    setQuantity,
    removeItem,
    clearCart,
  };
}
