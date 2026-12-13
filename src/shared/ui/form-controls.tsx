"use client";

import React from "react";
import { ChevronDown, Upload } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface HairlineFieldProps {
  label: string;
  htmlFor: string;
  index?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Split Enterprise form field wrapper with crisp WCAG AA labels and error messaging.
 */
export function HairlineField({
  label,
  htmlFor,
  index,
  error,
  children,
  className,
}: HairlineFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]"
      >
        {index && (
          <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
            {index}
          </span>
        )}
        <span>{label}</span>
      </label>
      {children}
      {error && (
        <p role="alert" className="text-[12px] font-medium text-[var(--accent-coral-text)]">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Clean Split Enterprise input using `16px` on mobile (`text-base sm:text-sm`)
 * to prevent iOS Safari auto-zoom, with rounded frame and teal focus ring.
 */
export const HairlineInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3.5 text-base sm:text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:border-[var(--accent-teal)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--bg-subtle)] disabled:opacity-70",
        className,
      )}
      {...props}
    />
  );
});

HairlineInput.displayName = "HairlineInput";

export interface HairlineSelectOption {
  value: string;
  label: string;
}

export interface HairlineSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: HairlineSelectOption[];
}

/**
 * Native select styled cleanly across Split, Dark, and Eye-Care atmospheres.
 */
export function HairlineSelect({
  options,
  className,
  ...props
}: HairlineSelectProps) {
  return (
    <div className="relative flex items-center">
      <select
        className={cn(
          "h-11 w-full appearance-none rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] pl-3.5 pr-9 text-base sm:text-[13px] text-[var(--text-primary)] transition-colors duration-150 focus:border-[var(--accent-teal)] focus:outline-none cursor-pointer disabled:cursor-not-allowed disabled:bg-[var(--bg-subtle)] disabled:opacity-70",
          className,
        )}
        {...props}
      >
        {options.map((opt) => (
          <option
            key={opt.value}
            value={opt.value}
            className="bg-[var(--bg-card)] text-[var(--text-primary)]"
          >
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 size-4 text-[var(--text-muted)]"
        aria-hidden="true"
      />
    </div>
  );
}

/**
 * Clean rounded textarea with live character count.
 */
export function HairlineTextarea({
  id,
  value,
  onChange,
  maxLength = 600,
  placeholder,
  disabled = false,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <textarea
        id={id}
        rows={3}
        maxLength={maxLength}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full resize-none rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3.5 py-2.5 text-base sm:text-[13px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent-teal)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--bg-subtle)] disabled:opacity-70"
      />
      <div className="flex justify-end">
        <span className="font-mono-tech text-[11px] text-[var(--text-muted)] tabular-nums">
          {value.length} / {maxLength}
        </span>
      </div>
    </div>
  );
}

/**
 * Split Enterprise pill switch matching the Reference Products table toggle.
 */
export function ArchitecturalToggle({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className="inline-flex min-h-9 items-center gap-3 text-left cursor-pointer group"
    >
      <span
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-150",
          checked ? "bg-[var(--accent-teal)]" : "bg-[var(--border-strong)]",
        )}
      >
        <span
          className={cn(
            "inline-block size-3.5 rounded-full bg-white shadow-xs transition-transform duration-150",
            checked ? "translate-x-[18px]" : "translate-x-[3px]",
          )}
        />
      </span>
      <span className="text-[13px] font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-teal)] transition-colors">
        {label}
      </span>
    </button>
  );
}

/**
 * Clean media upload frame.
 */
export function ArchitecturalMediaFrame({
  fileName,
  onAttachSample,
}: {
  fileName: string | null;
  onAttachSample: (name: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-4 py-3.5">
      <div className="flex items-center gap-3 min-w-0">
        <Upload
          className="size-4 text-[var(--accent-teal)] shrink-0 stroke-[1.75]"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-[var(--text-primary)] truncate">
            {fileName ?? "Lámina principal sin adjuntar (WEBP / PNG · máx. 5MB)"}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Iluminación recomendada · proporción 4:5
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onAttachSample("monolith-edition-01.webp")}
        className="shrink-0 rounded-full bg-[var(--accent-teal-soft)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--accent-teal-text)] hover:opacity-85 cursor-pointer"
      >
        {fileName ? "Reemplazar" : "Cargar lámina"}
      </button>
    </div>
  );
}
