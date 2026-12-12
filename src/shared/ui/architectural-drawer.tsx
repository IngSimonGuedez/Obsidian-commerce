"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface ArchitecturalDrawerProps {
  open: boolean;
  onClose: () => void;
  coordinate?: string;
  title: string;
  editorialNote?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Slide-over monolithic graphite slab anchored by a 1px warm amber meridian edge.
 * Uses Emil Kowalski's drawer deceleration curve `[0.32, 0.72, 0, 1]` and Escape dismissal.
 */
export function ArchitecturalDrawer({
  open,
  onClose,
  coordinate = ".D1",
  title,
  editorialNote,
  footer,
  children,
  className,
}: ArchitecturalDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 flex justify-end"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            onClick={onClose}
            className="absolute inset-0 bg-[var(--scrim-overlay)]"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
            className={cn(
              "obsidian-elevated-slab relative z-10 flex h-full w-full max-w-[460px] flex-col justify-between border-l border-[var(--frame-amber)]",
              className,
            )}
          >
            {/* Header with architectural coordinate */}
            <div className="flex items-start justify-between gap-4 border-b border-[var(--hairline-subtle)] px-7 pt-7 pb-6">
              <div className="flex flex-col gap-1.5">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-obsidian-amber">
                  {coordinate} / Panel Lateral
                </span>
                <h2 className="text-2xl font-light tracking-[-0.025em] text-obsidian-smoke">
                  {title}
                </h2>
                {editorialNote && (
                  <p className="font-editorial italic text-lg text-obsidian-amber">
                    {editorialNote}
                  </p>
                )}
              </div>

              <button
                type="button"
                aria-label="Cerrar panel lateral"
                onClick={onClose}
                className="flex size-10 shrink-0 items-center justify-center border border-obsidian-blue-gray text-obsidian-secondary hover:border-obsidian-turquoise hover:text-obsidian-smoke transition-colors cursor-pointer"
              >
                <X className="size-4 stroke-[1.5]" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-7 py-6">{children}</div>

            {/* Sticky Architectural Action Footer */}
            {footer && (
              <div className="border-t border-[var(--hairline-subtle)] bg-obsidian-deep/75 px-7 py-5">
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
