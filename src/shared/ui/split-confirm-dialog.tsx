"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/shared/ui/button";
import { HairlineInput } from "@/shared/ui/form-controls";

export interface SplitConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  entityLabel: string;
  consequence: string;
  confirmationPhrase: string;
  confirmButtonLabel?: string;
}

/**
 * Asymmetrical 2-zone Decision Slab for destructive SaaS operations
 * (store suspension, paid order cancellation, plan downgrade) with intentional phrase friction.
 */
export function SplitConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  entityLabel,
  consequence,
  confirmationPhrase,
  confirmButtonLabel = "Ejecutar acción",
}: SplitConfirmDialogProps) {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    if (!open) {
      setTyped("");
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const unlocked =
    typed.trim().toUpperCase() === confirmationPhrase.trim().toUpperCase();

  return (
    <AnimatePresence>
      {open && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="split-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[var(--scrim-overlay)]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="obsidian-elevated-slab relative z-10 grid w-full max-w-2xl grid-cols-1 md:grid-cols-12 border border-obsidian-blue-gray"
          >
            {/* Left Architectural Impact Zone (1px Bronze Accent Border) */}
            <div className="md:col-span-5 flex flex-col justify-between gap-6 border-b md:border-b-0 md:border-r border-[var(--frame-amber)] bg-obsidian-deep/85 p-7">
              <div className="flex flex-col gap-3">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-obsidian-amber">
                  Acción Irreversible
                </span>
                <h2
                  id="split-confirm-title"
                  className="text-2xl font-light leading-snug tracking-[-0.025em] text-obsidian-smoke"
                >
                  {title}
                </h2>
              </div>

              <div className="border-t border-[var(--hairline-subtle)] pt-4">
                <p className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-obsidian-muted">
                  Entidad afectada
                </p>
                <p className="mt-1 text-sm font-medium text-obsidian-smoke">
                  {entityLabel}
                </p>
              </div>
            </div>

            {/* Right Intentional Friction & Confirmation Column */}
            <div className="md:col-span-7 flex flex-col justify-between gap-6 p-7">
              <div className="flex flex-col gap-5">
                <p className="text-sm leading-relaxed text-obsidian-secondary">
                  {consequence}
                </p>

                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="confirm-phrase-input"
                    className="text-xs text-obsidian-muted"
                  >
                    Escribe{" "}
                    <strong className="font-mono-tech text-obsidian-amber">
                      {confirmationPhrase}
                    </strong>{" "}
                    para desbloquear la ejecución:
                  </label>
                  <HairlineInput
                    id="confirm-phrase-input"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    placeholder={confirmationPhrase}
                    autoComplete="off"
                    className="font-mono-tech tracking-widest uppercase"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <Button variant="architectural" onClick={onClose}>
                  Cancelar
                </Button>
                <Button
                  variant="amber-line"
                  disabled={!unlocked}
                  onClick={() => {
                    onConfirm();
                    onClose();
                  }}
                >
                  {confirmButtonLabel}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
