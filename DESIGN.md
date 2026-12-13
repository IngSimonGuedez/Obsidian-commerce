---
name: "OBSIDIAN — Modern Enterprise Split Dashboard"
description: "Split Dark Header (#161A1C) + Clean White Workspace (#FFFFFF) with overlapping KPI cards, restrained Teal (#0787A4) / Coral (#E97870) / Peach (#F6D4B5) data signals, and 3 calibrated visual atmospheres."
colors:
  page-frame: "#D8DADD"
  workspace-white: "#FFFFFF"
  header-charcoal: "#161A1C"
  header-surface: "#202526"
  surface-subtle: "#F8F9F9"
  text-primary: "#171B1D"
  text-secondary: "#5B6468"
  text-muted: "#6C767A"
  text-inverse: "#FFFFFF"
  accent-teal: "#0787A4"
  accent-teal-soft: "#E5F4F6"
  accent-coral: "#E97870"
  accent-coral-soft: "#FCECEB"
  accent-peach: "#F6D4B5"
  border-default: "#ECEEEF"
  border-dark: "#2E3436"
typography:
  display:
    fontFamily: "Inter, Manrope, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Inter, Manrope, system-ui, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Inter, Manrope, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.55
  mono:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  pill: "9999px"
---

## Overview

**OBSIDIAN — Modern Enterprise Split Dashboard** pairs a focused **deep charcoal command header (`#161A1C`)** with a crisp, high-legibility **clean white workspace (`#FFFFFF`)**. Rather than neon gradients or heavy dark-on-dark slabs, visual authority comes from the sharp tonal split between header and workspace, **four white KPI cards straddling the header transition**, clean `1px #ECEEEF` borders, and disciplined data color semantics.

## Color Strategy (65% White · 25% Charcoal · 7% Cool Gray · 3% Data Accents)

- **Default Atmosphere (`light` — Split Estándar):** `#161A1C` top header, `#FFFFFF` workspace and cards, `#D8DADD` subtle outer frame, `#ECEEEF` dividers, `#171B1D` ink.
- **Full Dark Atmosphere (`obsidian` — Oscuro Completo):** `#111416` header, `#161A1C` workspace, `#1D2225` cards, `#2B3236` borders, calibrated high-contrast `#1CA9C9` teal & `#F08A82` coral.
- **Eye-Care Atmosphere (`eyecare` — Protector de Vista):** `#23201C` warm espresso header, `#F4EFE4` low-blue-light linen workspace, `#FAF7F0` vellum cards, `#E3DACB` warm borders, `#0B7489` jade-teal & `#D0635B` warm coral.
- **Semantic Accents:**
  - **Teal (`#0787A4` / soft `#E5F4F6`):** Positive trends, primary operational data, active category filter pill, published toggle, primary chart line.
  - **Coral (`#E97870` / soft `#FCECEB`):** Negative deltas, returns, out-of-stock warnings, secondary comparison chart line, delete icon.
  - **Peach (`#F6D4B5` / soft `#FDF3E7`):** Tertiary analytics breakdown (wholesale/processing/total value highlight).

## Layout & Navigation

- **Horizontal Dark Top Navbar (`76px`, `#161A1C`):** `OBSIDIAN` brand mark on left; 5 primary horizontal links (`Dashboard`, `Productos`, `Pedidos`, `Analítica`, `Configuración`) where the active tab sits inside a recessed `#202526` pill with a bottom pointer caret (`▼`); compact `10 Módulos` dropdown revealing all 10 SaaS sections; right utility cluster (`Ctrl + K`, 3-atmosphere switcher, Store selector pill, Notifications bell with coral count badge, Operator avatar menu).
- **Split Transition Overlap:** Hero dark band displays financial metrics or page title + primary white pill CTA (`+ Nueva pieza`), while 4 white KPI cards (`rounded-[16px]`) overlap the dark-to-white seam (`-mt-14`) with soft `0 2px 12px rgba(20,30,35,0.04)` elevation.
- **Contextual White Left Rail:** Product catalog uses a `240px` white `Categorías` filter card (solid `#0787A4` active item); Orders and Analytics use a `240px` structured `Filtros` card.

## Motion & Craft Guardrails (`impeccable` + `emil-design-eng` + `web-design-guidelines`)

- Keyboard shortcuts (`Ctrl + K`) open in `0ms` with zero entrance animation.
- Buttons carry subtle tactile press feedback (`scale(0.98)`) with `150ms cubic-bezier(0.23, 1, 0.32, 1)`.
- Dropdowns and popovers animate from their trigger (`transform-origin: top`).
- All numeric figures, SKUs, prices, and percentages use `tabular-nums`.
- Zero neon glow, zero glassmorphism blur clutter, zero decorative 3D blobs, zero SVG background clutter.
