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
 * Split Enterprise slide-over drawer (`#161A1C` Dark Header + Clean White Body)
 * using Emil Kowalski's deceleration curve `[0.32, 0.72, 0, 1]` and Escape dismissal.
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
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            onClick={onClose}
            className="absolute inset-0 bg-[var(--scrim-overlay)]"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.26, ease: [0.32, 0.72, 0, 1] }}
            className={cn(
              "relative z-10 flex h-full w-full max-w-[460px] flex-col justify-between border-l border-[var(--border-color)] bg-[var(--bg-card)] shadow-[var(--shadow-modal)]",
              className,
            )}
          >
            {/* Dark Carbon Drawer Header */}
            <div className="flex items-start justify-between gap-4 bg-[var(--bg-header)] text-white px-7 pt-6 pb-5 border-b border-[var(--border-dark)]">
              <div className="flex flex-col gap-1">
                <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.14em] text-[#858E91]">
                  {coordinate} · Panel Lateral
                </span>
                <h2 className="text-[22px] font-bold tracking-[-0.025em] text-white">
                  {title}
                </h2>
                {editorialNote && (
                  <p className="text-[12px] text-[#98A2A6]">{editorialNote}</p>
                )}
              </div>

              <button
                type="button"
                aria-label="Cerrar panel lateral"
                onClick={onClose}
                className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-dark)] bg-[var(--bg-header-secondary)] text-[#C8D0D3] hover:text-white transition-colors cursor-pointer"
              >
                <X className="size-4 stroke-[1.75]" aria-hidden="true" />
              </button>
            </div>

            {/* Clean Scrollable Workspace Body */}
            <div className="flex-1 overflow-y-auto px-7 py-6">{children}</div>

            {footer && (
              <div className="border-t border-[var(--border-color)] bg-[var(--bg-subtle)] px-7 py-4">
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
