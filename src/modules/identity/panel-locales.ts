import type { SupportedPanelLocale } from "@/shared/db/schema";

export const SUPPORTED_PANEL_LOCALES: readonly {
  readonly code: SupportedPanelLocale;
  readonly label: string;
}[] = [
  { code: "es-419", label: "Español (Latinoamérica)" },
  { code: "es-ES", label: "Español (España)" },
  { code: "pt-BR", label: "Português (Brasil)" },
  { code: "en-US", label: "English (International)" },
] as const;
