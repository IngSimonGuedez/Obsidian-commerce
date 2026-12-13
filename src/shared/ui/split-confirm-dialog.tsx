"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ShieldAlert } from "lucide-react";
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
 * Split Enterprise 2-zone confirmation modal (`#161A1C` Dark Impact Zone + `#FFFFFF` Action Zone)
 * with intentional phrase confirmation friction for irreversible operations.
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
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-[var(--scrim-overlay)]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            className="relative z-10 grid w-full max-w-2xl grid-cols-1 md:grid-cols-12 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-[var(--shadow-modal)]"
          >
            {/* Left Dark Impact Zone (#161A1C) */}
            <div className="md:col-span-5 flex flex-col justify-between gap-6 bg-[var(--bg-header)] text-white p-7">
              <div className="flex flex-col gap-3">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E97870]/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#F9A49E]">
                  <ShieldAlert className="size-3.5" aria-hidden="true" />
                  Acción Irreversible
                </span>
                <h2
                  id="split-confirm-title"
                  className="text-[22px] font-bold leading-snug tracking-[-0.025em] text-white"
                >
                  {title}
                </h2>
              </div>

              <div className="border-t border-[var(--border-dark)] pt-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#858E91]">
                  Entidad afectada
                </p>
                <p className="mt-1 text-[14px] font-semibold text-white">
                  {entityLabel}
                </p>
              </div>
            </div>

            {/* Right Clean Confirmation Column */}
            <div className="md:col-span-7 flex flex-col justify-between gap-6 bg-[var(--bg-card)] p-7">
              <div className="flex flex-col gap-5">
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {consequence}
                </p>

                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="confirm-phrase-input"
                    className="text-[12px] text-[var(--text-secondary)]"
                  >
                    Escribe{" "}
                    <strong className="font-mono-tech text-[var(--accent-coral-text)]">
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

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <Button variant="architectural" size="sm" onClick={onClose}>
                  Cancelar
                </Button>
                <Button
                  variant="teal"
                  size="sm"
                  disabled={!unlocked}
                  className={
                    unlocked
                      ? "bg-[var(--accent-coral)] hover:bg-[#D6635B] text-white"
                      : undefined
                  }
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
