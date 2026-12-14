"use client";

import { useCallback, useEffect, useState } from "react";

export interface WishlistItemSnapshot {
  readonly productId: string;
  readonly productSlug: string;
  readonly variantId: string;
  readonly title: string;
  readonly variantTitle: string;
  readonly priceFormatted: string;
  readonly priceMinor: number;
  readonly imageUrl: string | null;
  readonly addedAt: string;
}

const WISHLIST_CHANGE_EVENT = "obsidian:wishlist-changed";

export function buildWishlistStorageKey(storeSlug: string): string {
  return `obsidian_wishlist_${storeSlug.trim().toLowerCase()}`;
}

export function readStoreWishlist(
  storeSlug: string,
): ReadonlyArray<WishlistItemSnapshot> {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(buildWishlistStorageKey(storeSlug));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoreWishlist(
  storeSlug: string,
  items: ReadonlyArray<WishlistItemSnapshot>,
): void {
  if (typeof window === "undefined") return;
  const key = buildWishlistStorageKey(storeSlug);
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(
      new CustomEvent(WISHLIST_CHANGE_EVENT, { detail: { storeSlug } }),
    );
  } catch {
    // Ignore storage quota restrictions
  }
}

export function toggleStoreWishlistItem(
  storeSlug: string,
  item: Omit<WishlistItemSnapshot, "addedAt">,
): { added: boolean; items: ReadonlyArray<WishlistItemSnapshot> } {
  const current = readStoreWishlist(storeSlug);
  const exists = current.some((x) => x.productId === item.productId);
  const next = exists
    ? current.filter((x) => x.productId !== item.productId)
    : [
        {
          ...item,
          addedAt: new Date().toISOString(),
        },
        ...current,
      ];
  writeStoreWishlist(storeSlug, next);
  return { added: !exists, items: next };
}

export function clearStoreWishlist(storeSlug: string): void {
  writeStoreWishlist(storeSlug, []);
}

export function useStoreWishlist(storeSlug: string) {
  const [items, setItems] = useState<ReadonlyArray<WishlistItemSnapshot>>([]);

  const sync = useCallback(() => {
    setItems(readStoreWishlist(storeSlug));
  }, [storeSlug]);

  useEffect(() => {
    sync();
    const handler = () => sync();
    window.addEventListener(WISHLIST_CHANGE_EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(WISHLIST_CHANGE_EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, [sync]);

  const toggle = useCallback(
    (item: Omit<WishlistItemSnapshot, "addedAt">) =>
      toggleStoreWishlistItem(storeSlug, item),
    [storeSlug],
  );

  const clear = useCallback(() => clearStoreWishlist(storeSlug), [storeSlug]);

  return {
    items,
    count: items.length,
    isSaved: (productId: string) =>
      items.some((x) => x.productId === productId),
    toggle,
    clear,
  };
}
