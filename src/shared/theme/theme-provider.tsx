"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Toaster } from "sonner";

export type VisualAtmosphereMode = "obsidian" | "light" | "eyecare";

export const VISUAL_MODE_STORAGE_KEY = "obsidian_visual_mode";

export interface MineralSwatchSpec {
  name: string;
  hex: string;
  role: string;
}

export interface VisualAtmosphereDefinition {
  id: VisualAtmosphereMode;
  shortLabel: string;
  fullLabel: string;
  description: string;
  colorScheme: "dark" | "light";
  swatches: readonly MineralSwatchSpec[];
}

export const VISUAL_ATMOSPHERE_CATALOG: Record<
  VisualAtmosphereMode,
  VisualAtmosphereDefinition
> = {
  obsidian: {
    id: "obsidian",
    shortLabel: "Oscuro",
    fullLabel: "Oscuro OBSIDIAN",
    description: "Carbón mineral cinematográfico (#181B20) y contraste silencioso.",
    colorScheme: "dark",
    swatches: [
      { name: "Carbón Profundo", hex: "#181B20", role: "Base ground · nunca negro puro" },
      { name: "Grafito", hex: "#20242B", role: "Monolitos y losas elevadas" },
      { name: "Azul Pizarra", hex: "#282F3A", role: "Luz ambiental direccional" },
      { name: "Gris Azulado", hex: "#343D49", role: "Hairlines y trazos activos" },
      { name: "Gris Medio", hex: "#4C5560", role: "Coordenadas y ejes discretos" },
      { name: "Blanco Humo", hex: "#D9DEE5", role: "Titulares y cifras principales" },
      { name: "Texto Secundario", hex: "#9AA4B1", role: "Lectura editorial WCAG AA" },
      { name: "Turquesa Controlado", hex: "#19C8C0", role: "Señal precisa de foco (<5%)" },
      { name: "Ámbar Suave", hex: "#D6A36F", role: "Contrapunto cálido y marcos 1px" },
    ],
  },
  light: {
    id: "light",
    shortLabel: "Claro",
    fullLabel: "Claro Arquitectónico",
    description: "Galería de alabastro (#F3F5F7), papel técnico y bronce bruñido.",
    colorScheme: "light",
    swatches: [
      { name: "Alabastro Mineral", hex: "#F3F5F7", role: "Lienzo galería · cero blanco clínico" },
      { name: "Papel Arquitectónico", hex: "#FBFCFD", role: "Losas elevadas y monolitos" },
      { name: "Piedra Caliza", hex: "#E1E6EC", role: "Planos activos y relieves sutiles" },
      { name: "Trazo Pizarra Claro", hex: "#C4CDD8", role: "Hairlines estructurales 1px" },
      { name: "Acero Medio", hex: "#94A0AE", role: "Divisores y bordes activos" },
      { name: "Tinta Obsidiana", hex: "#161A20", role: "Titulares y cifras principales" },
      { name: "Grafito Editorial", hex: "#434D5B", role: "Lectura secundaria WCAG AA" },
      { name: "Teal Mineral Profundo", hex: "#0B7A75", role: "Señal operativa AA (5.2:1)" },
      { name: "Bronce Bruñido", hex: "#945D27", role: "Acento serif y marcos 1px" },
    ],
  },
  eyecare: {
    id: "eyecare",
    shortLabel: "Protector",
    fullLabel: "Protector de Vista",
    description: "Pergamino travertino cálido (#EAE2D3) con reducción de luz azul.",
    colorScheme: "light",
    swatches: [
      { name: "Pergamino Travertino", hex: "#EAE2D3", role: "Lienzo cálido · baja emisión azul" },
      { name: "Vitela Natural", hex: "#F2ECE1", role: "Losas de lectura prolongada" },
      { name: "Lino Arena", hex: "#D8CEBC", role: "Superficies de descanso ocular" },
      { name: "Trazo Arcilla", hex: "#C1B49E", role: "Hairlines orgánicos de 1px" },
      { name: "Piedra Sepia", hex: "#9A8C76", role: "Bordes y coordenadas suaves" },
      { name: "Tinta Sombra Cálida", hex: "#26211B", role: "Lectura sin deslumbramiento" },
      { name: "Nogal Tostado", hex: "#52483C", role: "Texto secundario teñido al matiz" },
      { name: "Jade Botánico", hex: "#126E63", role: "Foco calmado sin pico azul" },
      { name: "Ocre Siena", hex: "#8C5620", role: "Contrapunto editorial cálido" },
    ],
  },
};

export const VISUAL_MODE_ORDER: readonly VisualAtmosphereMode[] = [
  "obsidian",
  "light",
  "eyecare",
];

export function isVisualAtmosphereMode(value: unknown): value is VisualAtmosphereMode {
  return value === "obsidian" || value === "light" || value === "eyecare";
}

/**
 * Synchronous pre-hydration script injected into `<head>` so SSR pages never flash
 * dark before switching to `light` or `eyecare`.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${VISUAL_MODE_STORAGE_KEY}";var v=localStorage.getItem(k);var m=(v==="light"||v==="eyecare"||v==="obsidian")?v:"obsidian";var r=document.documentElement;r.setAttribute("data-theme",m);r.style.colorScheme=(m==="obsidian"?"dark":"light");}catch(e){}})();`;

function applyAtmosphereToDom(mode: VisualAtmosphereMode): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", mode);
  root.style.colorScheme = VISUAL_ATMOSPHERE_CATALOG[mode].colorScheme;
}

interface VisualAtmosphereContextValue {
  mode: VisualAtmosphereMode;
  definition: VisualAtmosphereDefinition;
  setMode: (next: VisualAtmosphereMode) => void;
  cycleMode: () => void;
}

const VisualAtmosphereContext = createContext<VisualAtmosphereContextValue | null>(
  null,
);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<VisualAtmosphereMode>(() => {
    if (typeof document !== "undefined") {
      const attr = document.documentElement.getAttribute("data-theme");
      if (isVisualAtmosphereMode(attr)) return attr;
    }
    return "obsidian";
  });

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(VISUAL_MODE_STORAGE_KEY);
      const resolved: VisualAtmosphereMode = isVisualAtmosphereMode(stored)
        ? stored
        : "obsidian";
      setModeState(resolved);
      applyAtmosphereToDom(resolved);
    } catch {
      applyAtmosphereToDom("obsidian");
    }

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === VISUAL_MODE_STORAGE_KEY &&
        isVisualAtmosphereMode(event.newValue)
      ) {
        setModeState(event.newValue);
        applyAtmosphereToDom(event.newValue);
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setMode = useCallback((next: VisualAtmosphereMode) => {
    setModeState(next);
    applyAtmosphereToDom(next);
    try {
      window.localStorage.setItem(VISUAL_MODE_STORAGE_KEY, next);
    } catch {
      // Ignore restricted storage environments
    }
  }, []);

  const cycleMode = useCallback(() => {
    setModeState((current) => {
      const idx = VISUAL_MODE_ORDER.indexOf(current);
      const next = VISUAL_MODE_ORDER[(idx + 1) % VISUAL_MODE_ORDER.length];
      applyAtmosphereToDom(next);
      try {
        window.localStorage.setItem(VISUAL_MODE_STORAGE_KEY, next);
      } catch {
        // Ignore restricted storage environments
      }
      return next;
    });
  }, []);

  const value = useMemo<VisualAtmosphereContextValue>(
    () => ({
      mode,
      definition: VISUAL_ATMOSPHERE_CATALOG[mode],
      setMode,
      cycleMode,
    }),
    [mode, setMode, cycleMode],
  );

  return (
    <VisualAtmosphereContext.Provider value={value}>
      {children}
    </VisualAtmosphereContext.Provider>
  );
}

/**
 * Safe hook returning the active visual atmosphere; falls back gracefully in isolated unit tests
 * if rendered outside `<ThemeProvider>` while still updating `<html data-theme="...">`.
 */
export function useVisualAtmosphere(): VisualAtmosphereContextValue {
  const ctx = useContext(VisualAtmosphereContext);
  const [fallbackMode, setFallbackMode] = useState<VisualAtmosphereMode>("obsidian");

  const setFallback = useCallback((next: VisualAtmosphereMode) => {
    setFallbackMode(next);
    applyAtmosphereToDom(next);
    try {
      window.localStorage.setItem(VISUAL_MODE_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  }, []);

  const cycleFallback = useCallback(() => {
    setFallbackMode((curr) => {
      const idx = VISUAL_MODE_ORDER.indexOf(curr);
      const next = VISUAL_MODE_ORDER[(idx + 1) % VISUAL_MODE_ORDER.length];
      applyAtmosphereToDom(next);
      try {
        window.localStorage.setItem(VISUAL_MODE_STORAGE_KEY, next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  if (ctx) return ctx;

  return {
    mode: fallbackMode,
    definition: VISUAL_ATMOSPHERE_CATALOG[fallbackMode],
    setMode: setFallback,
    cycleMode: cycleFallback,
  };
}

/**
 * Theme-reactive Sonner Toaster synchronized with the active visual atmosphere.
 */
export function ObsidianToaster() {
  const { definition } = useVisualAtmosphere();

  return (
    <Toaster
      theme={definition.colorScheme}
      position="bottom-right"
      toastOptions={{
        style: {
          background: "var(--obsidian-graphite)",
          border: "1px solid var(--hairline-strong)",
          color: "var(--obsidian-smoke)",
        },
      }}
    />
  );
}
