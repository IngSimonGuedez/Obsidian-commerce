"use client";

import React from "react";
import { AlertCircle, Check, ChevronDown, Upload } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface FormSectionProps {
  title: string;
  description?: string;
  tone?: "default" | "teal" | "amber" | "ink";
  surface?: "clean" | "inset";
  badge?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Architectural form fieldset group replacing flat, endless stacked inputs
 * with calm visual hierarchy and disciplined tonal zones.
 */
export function FormSection({
  title,
  description,
  tone = "default",
  surface = "clean",
  badge,
  children,
  className,
}: FormSectionProps) {
  const dotClass =
    tone === "teal"
      ? "bg-[var(--accent-teal)]"
      : tone === "amber"
        ? "bg-[#D99B52]"
        : tone === "ink"
          ? "bg-[var(--bg-header)]"
          : "bg-[var(--border-input-hover)]";

  return (
    <div
      className={cn(
        "flex flex-col gap-5",
        surface === "inset" &&
          "rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input-well)] p-5 sm:p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-color)]/80 pb-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span
              className={cn("size-2 shrink-0 rounded-full", dotClass)}
              aria-hidden="true"
            />
            <h3 className="text-[13.5px] font-bold tracking-[-0.015em] text-[var(--text-primary)]">
              {title}
            </h3>
          </div>
          {description ? (
            <p className="pl-4 text-[12px] text-[var(--text-secondary)]">
              {description}
            </p>
          ) : null}
        </div>
        {badge ? <div className="shrink-0">{badge}</div> : null}
      </div>

      {children}
    </div>
  );
}

export interface HairlineFieldProps {
  label: string;
  htmlFor: string;
  index?: string;
  hint?: string;
  badge?: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Tactile Split Enterprise form field wrapper with high-contrast labels,
 * optional semantic badges, helpful caption hint, and accessible error alerts.
 */
export function HairlineField({
  label,
  htmlFor,
  hint,
  badge,
  required,
  error,
  children,
  className,
}: HairlineFieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={htmlFor}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]"
        >
          <span>{label}</span>
          {required ? (
            <span
              className="size-1.5 rounded-full bg-[var(--accent-teal)]"
              title="Campo obligatorio"
              aria-hidden="true"
            />
          ) : null}
        </label>

        {badge ? (
          <span className="rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono-tech text-[10px] font-medium text-[var(--text-secondary)]">
            {badge}
          </span>
        ) : null}
      </div>

      {children}

      {hint && !error ? (
        <p className="text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--accent-coral-text)]"
        >
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

export interface HairlineInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  inputSize?: "md" | "lg";
  leadingIcon?: React.ReactNode;
}

/**
 * Recessed Slate-Well input (`studio-control`) using `16px` on mobile
 * (`text-base sm:text-[13.5px]`) to prevent iOS Safari auto-zoom, illuminating
 * to crisp white with deep teal ring on focus.
 */
export const HairlineInput = React.forwardRef<HTMLInputElement, HairlineInputProps>(
  ({ className, inputSize = "md", leadingIcon, ...props }, ref) => {
    const heightClass = inputSize === "lg" ? "h-12 text-base sm:text-[15px] font-semibold" : "h-11 text-base sm:text-[13.5px]";

    if (leadingIcon) {
      return (
        <div className="relative flex items-center">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 flex items-center justify-center text-[var(--text-secondary)]"
          >
            {leadingIcon}
          </span>
          <input
            ref={ref}
            className={cn(
              "studio-control w-full rounded-xl pl-10 pr-3.5",
              heightClass,
              className,
            )}
            {...props}
          />
        </div>
      );
    }

    return (
      <input
        ref={ref}
        className={cn("studio-control w-full rounded-xl px-3.5", heightClass, className)}
        {...props}
      />
    );
  },
);

HairlineInput.displayName = "HairlineInput";

export interface PrefixedInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  prefixText?: string;
  suffixText?: string;
  leadingIcon?: React.ReactNode;
}

/**
 * Integrated prefix/suffix capsule input (e.g. `/products/`, `.localhost:3000`, `%`)
 * sharing a unified recessed control surface and coordinated `:focus-within` halo.
 */
export const PrefixedInput = React.forwardRef<HTMLInputElement, PrefixedInputProps>(
  ({ className, prefixText, suffixText, leadingIcon, disabled, ...props }, ref) => {
    return (
      <div
        className={cn(
          "studio-control flex h-11 w-full items-stretch overflow-hidden rounded-xl",
          disabled && "opacity-72 cursor-not-allowed",
        )}
      >
        {prefixText ? (
          <span
            className={cn(
              "shrink-0 items-center gap-1.5 border-r border-[var(--border-input)]/70 bg-[var(--bg-subtle)] px-3 font-mono-tech text-[11.5px] font-medium text-[var(--text-secondary)] select-none",
              suffixText ? "hidden sm:inline-flex" : "inline-flex",
            )}
          >
            {leadingIcon}
            <span>{prefixText}</span>
          </span>
        ) : null}

        <input
          ref={ref}
          disabled={disabled}
          className={cn(
            "min-w-0 flex-1 bg-transparent px-3.5 text-base sm:text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--placeholder-ink)] focus:outline-none disabled:cursor-not-allowed",
            className,
          )}
          {...props}
        />

        {suffixText ? (
          <span className="inline-flex shrink-0 items-center border-l border-[var(--border-input)]/70 bg-[var(--bg-subtle)] px-3 font-mono-tech text-[11.5px] font-semibold text-[var(--text-secondary)] select-none">
            {suffixText}
          </span>
        ) : null}
      </div>
    );
  },
);

PrefixedInput.displayName = "PrefixedInput";

export interface HairlineSelectOption {
  value: string;
  label: string;
}

export interface HairlineSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: HairlineSelectOption[];
}

/**
 * Recessed Slate-Well select with framed chevron slot across Split, Dark, and Eye-Care.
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
          "studio-control h-11 w-full appearance-none rounded-xl pl-3.5 pr-11 text-base sm:text-[13.5px] font-medium cursor-pointer",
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
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2 flex size-7 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)]/90 text-[var(--text-secondary)]"
      >
        <ChevronDown className="size-3.5" />
      </span>
    </div>
  );
}

/**
 * Tactile recessed textarea with visual capacity meter.
 */
export function HairlineTextarea({
  id,
  value,
  onChange,
  maxLength = 600,
  rows = 3,
  placeholder,
  disabled = false,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
}) {
  const ratio = maxLength > 0 ? value.length / maxLength : 0;
  const barTone =
    ratio > 0.92
      ? "bg-[var(--accent-coral)]"
      : ratio > 0.72
        ? "bg-[#D99B52]"
        : "bg-[var(--accent-teal)]";

  return (
    <div className="flex flex-col gap-2">
      <textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="studio-control w-full resize-y rounded-xl px-3.5 py-3 text-base sm:text-[13.5px] leading-relaxed"
      />
      <div className="flex items-center justify-end gap-2.5">
        <div className="h-1 w-16 overflow-hidden rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)]">
          <div
            className={cn("h-full transition-all duration-200", barTone)}
            style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }}
          />
        </div>
        <span className="font-mono-tech text-[11px] text-[var(--text-secondary)] tabular-nums">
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
  description,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label: string;
  description?: string;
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
          "relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full transition-colors duration-150",
          checked ? "bg-[var(--accent-teal)]" : "bg-[var(--border-input-hover)]",
        )}
      >
        <span
          className={cn(
            "inline-block size-4 rounded-full bg-white shadow-xs transition-transform duration-150",
            checked ? "translate-x-[21px]" : "translate-x-[3px]",
          )}
        />
      </span>
      <span className="flex flex-col">
        <span className="text-[13px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-teal-text)] transition-colors">
          {label}
        </span>
        {description ? (
          <span className="text-[11.5px] text-[var(--text-secondary)]">
            {description}
          </span>
        ) : null}
      </span>
    </button>
  );
}

/**
 * Visual 4-bar password strength gauge for registration & credential rotation forms.
 */
export function PasswordStrengthMeter({ password }: { password: string }) {
  const hasMinLength = password.length >= 8;
  const hasMixedCase = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const hasDigitOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);
  const hasLongPassphrase = password.length >= 12;

  const score =
    password.length === 0
      ? 0
      : [hasMinLength, hasMixedCase, hasDigitOrSymbol, hasLongPassphrase].filter(
          Boolean,
        ).length;

  const meta =
    score === 0
      ? { label: "Mínimo 8 caracteres", tone: "text-[var(--text-secondary)]", bar: "bg-[var(--border-color)]" }
      : score === 1
        ? { label: "Básica", tone: "text-[var(--accent-coral-text)]", bar: "bg-[var(--accent-coral)]" }
        : score === 2
          ? { label: "Aceptable", tone: "text-[var(--accent-peach-text)]", bar: "bg-[#D99B52]" }
          : score === 3
            ? { label: "Sólida", tone: "text-[var(--accent-teal-text)]", bar: "bg-[var(--accent-teal)]" }
            : { label: "Robusta", tone: "text-[var(--accent-green-text)]", bar: "bg-[var(--accent-green)]" };

  return (
    <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-input-well)] p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-medium text-[var(--text-secondary)]">
          Fortaleza de clave
        </span>
        <span className={cn("font-semibold", meta.tone)}>{meta.label}</span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={cn(
              "h-1.5 rounded-full transition-colors duration-200",
              score >= step ? meta.bar : "bg-[var(--border-input)]/45",
            )}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-secondary)]">
        <span className={cn("inline-flex items-center gap-1", hasMinLength && "text-[var(--accent-teal-text)] font-medium")}>
          <Check className="size-3" aria-hidden="true" />
          8+ caracteres
        </span>
        <span className={cn("inline-flex items-center gap-1", hasMixedCase && "text-[var(--accent-teal-text)] font-medium")}>
          <Check className="size-3" aria-hidden="true" />
          Mayúsculas y minúsculas
        </span>
        <span className={cn("inline-flex items-center gap-1", hasDigitOrSymbol && "text-[var(--accent-teal-text)] font-medium")}>
          <Check className="size-3" aria-hidden="true" />
          Número o símbolo
        </span>
      </div>
    </div>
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
    <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-input)] bg-[var(--bg-input)] px-4 py-3.5">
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
