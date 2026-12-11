"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, Search } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export type ObsidianSurfaceId = "overview" | "orders" | "studio" | "manifesto";

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigateSurface: (surface: ObsidianSurfaceId) => void;
}

interface CommandItem {
  id: string;
  coordinate: string;
  label: string;
  subtitle: string;
  onSelect: () => void;
}

/**
 * Instant (`0ms`) architectural `Ctrl + K` command palette.
 */
export function CommandPalette({
  open,
  onClose,
  onNavigateSurface,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items: CommandItem[] = useMemo(
    () => [
      {
        id: "overview",
        coordinate: ".01",
        label: "Panorama Ejecutivo",
        subtitle: "Composición editorial asimétrica, monolitos y horizonte analítico",
        onSelect: () => {
          onNavigateSurface("overview");
          onClose();
        },
      },
      {
        id: "orders",
        coordinate: ".02",
        label: "Registro de Órdenes",
        subtitle: "Libro mayor sin marcos, índice con guion y dossier lateral",
        onSelect: () => {
          onNavigateSurface("orders");
          onClose();
        },
      },
      {
        id: "studio",
        coordinate: ".03",
        label: "Estudio Editorial de Pieza",
        subtitle: "Losa elevada de grafito con inputs hairline y póster en vivo",
        onSelect: () => {
          onNavigateSurface("studio");
          onClose();
        },
      },
      {
        id: "manifesto",
        coordinate: ".04",
        label: "Manifiesto & Materia OBSIDIAN",
        subtitle: "Dirección de arte, paleta mineral copiable y espécimen tipográfico",
        onSelect: () => {
          onNavigateSurface("manifesto");
          onClose();
        },
      },
    ],
    [onClose, onNavigateSurface],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.subtitle.toLowerCase().includes(q) ||
        i.coordinate.includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Paleta rápida OBSIDIAN"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[14vh]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onClose();
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((i) =>
              filtered.length ? (i - 1 + filtered.length) % filtered.length : 0,
            );
          } else if (e.key === "Enter" && filtered[activeIndex]) {
            e.preventDefault();
            filtered[activeIndex].onSelect();
          }
        }}
        className="obsidian-elevated-slab w-full max-w-xl border border-[#343D49]"
      >
        <div className="flex items-center gap-3 border-b border-[var(--hairline-subtle)] px-5 py-4">
          <Search className="size-4 text-[#65707D] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Saltar a coordenada o módulo (.01, órdenes, estudio...)"
            className="w-full bg-transparent text-sm text-[#D9DEE5] placeholder:text-[#65707D] focus:outline-none"
          />
          <kbd className="font-mono-tech text-[11px] text-[#65707D]">ESC</kbd>
        </div>

        <ul className="divide-y divide-[var(--hairline-subtle)]">
          {filtered.length === 0 ? (
            <li className="py-10 text-center text-xs text-[#65707D]">
              Sin resultados para &ldquo;{query}&rdquo;
            </li>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                    className={cn(
                      "flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors cursor-pointer",
                      selected ? "bg-[#282F3A]/65" : "hover:bg-[#282F3A]/30",
                    )}
                  >
                    <div className="flex items-baseline gap-3.5 min-w-0">
                      <span className="font-mono-tech text-xs text-[#19C8C0]">
                        {item.coordinate}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm text-[#D9DEE5] truncate">{item.label}</p>
                        <p className="text-xs text-[#65707D] truncate">{item.subtitle}</p>
                      </div>
                    </div>
                    {selected && (
                      <CornerDownLeft
                        className="size-3.5 text-[#929CA9] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
