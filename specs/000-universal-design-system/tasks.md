# Tareas: 000 — Sistema de Diseño y Frontend Universal
> **Plan de referencia:** [`specs/000-universal-design-system/plan.md`](plan.md)
> **Inicio:** 2026-12-06 | **Estado:** COMPLETADO (13/13)

---

## Progreso General

```text
Total:       13 tareas
Completadas: 13
En curso:    0
Pendientes:  0
```

---

## Bloque 1: Infraestructura Frontend y Tokens CSS

- [x] **T-01** — Configurar Next.js (App Router), TypeScript estricto, Tailwind CSS v4, Vitest y sistema de tokens `Obsidian Cobalt & Solar Gold` (Dark default + Light Mode)
  - **Archivos creados:** `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `src/app/globals.css`, `src/shared/lib/cn.ts`, `src/shared/theme/theme-provider.tsx`

---

## Bloque 2: Kit Universal de Componentes UI

- [x] **T-02** — Implementar primitivos y componentes compuestos (`Button`, `StatusBadge`, `KpiGlowCard`, `SlidingTabs`, `FormControls`, `Charts`, `OrdersTable`, `CommandPalette`)
  - **Archivos creados:** `src/shared/ui/*.tsx`

---

## Bloque 3: App Shell y Página Interactiva de Prueba UI

- [x] **T-03** — Construir `MerchantShell` (Sidebar de 10 secciones + Topbar `Ctrl+K` + Sol/Luna) y el Laboratorio Interactivo (`Kit de Componentes UI` + simuladores vivos de `Dashboard`, `Pedidos` y `Nuevo Producto`)
  - **Archivos creados:** `src/shared/layout/merchant-shell.tsx`, `src/shared/showcase/design-system-showcase.tsx`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/design-system/page.tsx`

---

## Bloque 4: Validación, Tests Automatizados y Auditoría

- [x] **T-04** — Ejecutar tests unitarios/integración UI en Vitest (`4/4 passed`) y validar `tsc --noEmit` (`0 errors`)
  - **Archivos creados:** `tests/unit/universal-ui.test.tsx`, `tests/setup.ts`

---

## Bloque 5: Motor Global de 3 Atmósferas Visuales (`obsidian`, `light`, `eyecare`)

- [x] **T-05** — Implementar tokens semánticos `@theme inline` WCAG AA para Modo Oscuro OBSIDIAN, Modo Claro Arquitectónico y Modo Protector de Vista (pergamino cálido sin luz azul), hidratación sin parpadeo SSR, control `AtmosphericModeSwitcher` con teclado (`radiogroup`), integración en las 14+1 vistas del sistema + `Ctrl + K` + `Toaster`, limpieza de colores fijos y suite de tests automatizados
  - **Archivos afectados:** `src/app/globals.css`, `src/app/layout.tsx`, `src/shared/theme/theme-provider.tsx`, `src/shared/ui/atmospheric-mode-switcher.tsx`, `src/modules/merchant-admin/ui/*`, `src/modules/identity/ui/auth-monolith-stage.tsx`, `src/modules/tenants/ui/*`, `src/shared/layout/merchant-shell.tsx`, `src/shared/showcase/design-system-showcase.tsx`, `src/shared/ui/{charts,command-palette,form-controls,architectural-drawer,split-confirm-dialog}.tsx`, `tests/unit/visual-modes.test.tsx`

---

## Bloque 6: Rediseño Integral — Modern Enterprise Split Dashboard (`#161A1C` Header + `#FFFFFF` Workspace)

- [x] **T-06** — Reemplazar `DESIGN.md`, tokens globales (con `Split Estándar` como tema predeterminado + `Oscuro` + `Protector de Vista`), fuente `Inter`, `MerchantWorkspaceShell` (barra horizontal oscura con muesca `▼` y desplegable compacto de 10 módulos), Dashboard `#028` (resumen financiero oscuro + 4 KPIs superpuestos + gráficas duales) y Catálogo `#031`–`#037` (rail de categorías teal, tabla limpia, estudio, variantes y Kardex) validado con `impeccable` + `emil-design-eng` + `web-design-guidelines`
  - **Validación ejecutada:** `tsc --noEmit` (0 errores), Vitest (`14/14` archivos · `53/53` tests) y `next build` limpio (`42` rutas) preservando PostgreSQL, APIs y las 20 piezas demo

- [x] **T-07** — Completar Fase 2 del rediseño Split Enterprise + correcciones UX/errores: migrar las 6 vistas restantes del comerciante (`#029`, `#063`, `#067`, `#090`, `#091`, `#092`), Auth (`#018`–`#022`), Portafolio (`/stores` `#026`) y Onboarding (`/onboarding` `#027`); añadir click-outside en popovers del shell, toggle de publicación directo (`PATCH`) en `#031`, manejo `catch` de red en formularios y pulido Split Enterprise en `form-controls`, `SplitConfirmDialog` y `ArchitecturalDrawer`
  - **Validación ejecutada:** `tsc --noEmit` (0 errores), Vitest (`14/14` archivos · `54/54` tests) y `next build` limpio (`42` rutas)

- [x] **T-08** — Convertir navegación del comerciante a **Sidebar Lateral Permanente (`248px`, `#161A1C`)** con los 10 módulos desplegables y acento teal lateral, conservando el **Header Superior Oscuro (`76px`, `#161A1C`)** con búsqueda `Ctrl + K`, selector de tienda, switcher de 3 atmósferas, notificaciones y menú de perfil
  - **Archivos afectados:** `src/modules/merchant-admin/ui/merchant-workspace-shell.tsx`, `DESIGN.md`

- [x] **T-09** — Elevar dirección artística anti-plantilla en todo el sistema (`impeccable` + `emil-design-eng`): rediseñar Sidebar lateral por capítulos con scroll oscuro al borde izquierdo (eliminando la línea blanca de Windows entre sidebar y `<main>`), dar materialidad tonal al lienzo (`#F3F5F7` vs `#FFFFFF`) y dotar a cada pantalla (`#026`, `#028`, `#029`, `#031`–`#037`, `#063`, `#067`, `#090`–`#092`, `/s/[storeSlug]`) de composición visual propia (cinta de vitrina, vista rápida, barra diagnóstica de almacén, comprobante fiscal perforado, simulador tributario proporcional, pase de operador y hero asimétrico con collage real)
  - **Validación ejecutada:** `tsc --noEmit` (`0` errores), Vitest (`17/17` archivos · `62/62` tests) y `next build` limpio (`55` rutas)

- [x] **T-10** — Rediseño integral del sistema de formularios y jerarquía cromática (`impeccable` + WCAG AA): pozos de entrada tonales (`--bg-input` / `--border-input` -> iluminación `--bg-input-focus` con aro teal), contraste solidificado `--btn-teal-bg`/`--btn-teal-text` (>= `4.8:1` en las 3 atmósferas), agrupación por `FormSection`, cápsulas `PrefixedInput`, `PasswordStrengthMeter`, selector visual `Físico`/`Digital` con medallones en `#032`/`#033` `ProductPieceStudio`, además de `#018`–`#022`, `#027`, `#034`, `#037`, `#056`–`#062`, `#063`, `#067` y `#090`–`#092`
  - **Validación ejecutada:** `tsc --noEmit` (`0` errores), Vitest (`17/17` archivos · `62/62` tests) y `next build` limpio (`55` rutas)

- [x] **T-11** — Compactación del shell superior y adaptación lumínica del sidebar por modo: unificar el fondo exacto `--bg-header` entre topbar y `.split-hero-surface` eliminando gradientes dispares, reducir padding vertical de `SplitPageFrame` y `ProductPieceStudio`, convertir `AtmosphericModeSwitcher` (`variant="compact"`) en un único botón icono rotativo, y aplicar superficie clara piedra (`--bg-sidebar: #E6EAEE` en Split / `#E4DCC8` en Protector / `#0D1012` en Oscuro) con cápsula activa carbón e iconos adaptativos
  - **Validación ejecutada:** `tsc --noEmit` (`0` errores), Vitest (`17/17` archivos · `63/63` tests) y `next build` limpio (`55` rutas)

- [x] **T-12** — Reemplazo total de láminas vectoriales demo por 20 fotografías reales de estudio (`640×640` PNG optimizados en `public/demo-catalog/piece-01.png`–`piece-20.png` mediante generación fotorrealista para piezas `01–10, 12, 14, 15` y curaduría Pexels verificada visualmente para `11, 13, 16–20`), más sustitución del marcador geométrico SVG en la Escena `.03` de `design-system-showcase.tsx` por fotografía real de producto (`/demo-catalog/piece-01.png`)
  - **Validación ejecutada:** `tsc --noEmit` (`0` errores), Vitest (`17/17` archivos · `63/63` tests) y `next build` limpio (`21/21` páginas estáticas)

- [x] **T-13** — Notificaciones superiores calibradas (`ObsidianToaster` en `top-center` con cápsula carbón/espresso, borde perimetral tintado e icono semántico conforme a `impeccable`) e integración del motor de animaciones aceleradas en compositor GPU bajo las skills gratuitas `better-motion`, `improve-animations`, `find-animation-opportunities`, `animate` y `choreograph` (cascada orgánica en KPIs, trazo vivo en sparklines, popovers anclados al origen, acordeón lateral fluido, morph del selector de tema, pulso de bolsa en tienda, `MotionConfig reducedMotion="user"` y supresión anti-smear al cambiar tema)
  - **Validación ejecutada:** `tsc --noEmit` (`0` errores), Vitest (`22/22` archivos · `81/81` tests) y `next build` limpio
