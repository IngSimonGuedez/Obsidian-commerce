# Especificación: 000 — Dirección de Arte y Frontend Universal ("OBSIDIAN — Dark Cinematic Art Direction")
> **Estado:** APROBADO (v2.0 — Rediseño Art-Directed)
> **Versión:** 2.0.0 | **Fecha:** 2026-12-10
> **Aprobado por:** Saimon (Tech Lead)

---

## 1. Contexto y Dirección Artística

Se descarta por completo cualquier apariencia de plantilla SaaS convencional (cajas redondeadas repetitivas, brillos neón, píldoras chillonas) y se adopta **OBSIDIAN — Dark Cinematic Art Direction**: minimalismo oscuro cinematográfico, composición editorial asimétrica, geometría escultural tonal (`#181B20`, `#20242B`, `#282F3A`, `#343D49`), tipografía expresiva (`Manrope` + `Instrument Serif` + `Geist Mono`) y acentos sumamente contenidos (`#19C8C0` Turquesa Controlado y `#D6A36F` Ámbar Suave).

---

## 2. Requisitos Funcionales y Compositivos (Notación EARS)

### RF-01: Identidad cromática mineral e iluminación ambiental mate
> **El sistema debe** construir profundidad mediante planos tonales (`#13161B` → `#181B20` → `#20242B` → `#282F3A`), arcos esculturales SVG de gran escala y caída de luz ambiental direccional sin emplear negro `#000000`, neón ni bordes brillantes.

### RF-02: Composiciones diferenciadas por pantalla (Anti-Plantilla)
> **Cuando** el usuario cambia entre las superficies del sistema (`.01 Panorama`, `.02 Registro de Órdenes`, `.03 Estudio de Producto`, `.04 Manifiesto OBSIDIAN`), **el sistema debe** presentar una arquitectura compositiva propia para cada tarea:
- **`.01 Panorama`:** Hero editorial asimétrico directamente sobre el lienzo + 3 monolitos tonales con onda al pie + curva analítica con selector subrayado (`30D`) + hilo vertical de actividad + cierre con medidor radial, contador tipográfico y panel arquitectónico monocromo.
- **`.02 Órdenes`:** Encabezado de libro mayor con métricas desnudas sobre el fondo, índice de filtro con guion editorial (`— Todas`), tabla sin cajas con puntos sutiles de estado y *Dossier* lateral interactivo al seleccionar una orden.
- **`.03 Estudio de Producto`:** Formulario sobre **losa elevada de grafito (`#20242B`) con campos *bottom-hairline*** (sin rectángulos de input) frente a una previsualización editorial en vivo enmarcada en `1px` bronce/ámbar `#D6A36F`.
- **`.04 Manifiesto OBSIDIAN`:** Pliego editorial con numerales monumentales `01 / 02` en relieve tonal, muestras minerales interactivas y espécimen tipográfico.

### RF-03: Navegación arquitectónica y búsqueda instantánea `Ctrl + K`
> **Cuando** el usuario navega por la barra lateral o pulsa `Ctrl + K`, **el sistema debe** indicar la sección activa mediante un filete vertical preciso de `2px` en `#19C8C0` y abrir la paleta de comandos en `0ms` con soporte completo de teclado.

### RF-04: Motor global de tres atmósferas visuales (`obsidian`, `light`, `eyecare`) en todo el sistema
> **Cuando** el usuario conmuta la atmósfera visual desde cualquier pantalla del SaaS (Autenticación `#018`–`#022`, Portafolio `/stores` `#026`, Onboarding `/onboarding` `#027`, Panel del Comerciante `/stores/[storeSlug]/*` `#028`–`#092`, Paleta `Ctrl + K` o Laboratorio `/design-system`), **el sistema debe** aplicar instantáneamente en `0ms` y persistir sin parpadeo SSR (`localStorage` + atributo `<html data-theme="...">`) una de las tres paletas minerales calibradas bajo contraste WCAG AA (`>= 4.5:1`), sin emplear filtros CSS `filter: sepia()` que degraden fotografías o rompan `position: fixed`:
- **`obsidian` (Oscuro Cinematográfico — predeterminado):** Carbón profundo `#181B20`, grafito `#20242B`, blanco humo `#D9DEE5`, turquesa `#19C8C0` y ámbar `#D6A36F`.
- **`light` (Claro Arquitectónico — Galería de Alabastro):** Piedra alabastro `#F3F5F7` (nunca blanco clínico deslumbrante), losas de papel `#FBFCFD`, tinta obsidiana `#161A20`, verde mineral profundo `#0B7A75` y bronce bruñido `#945D27`.
- **`eyecare` (Protector de Vista — Pergamino Mineral sin Luz Azul):** Travertino cálido `#EAE2D3` con reducción del canal azul en todas las superficies, vitela `#F2ECE1`, tinta sepia-sombra `#26211B`, textos secundarios teñidos del mismo matiz cálido (`#52483C` / `#6B5F50`), jade botánico `#126E63` y ocre siena `#8C5620`.
