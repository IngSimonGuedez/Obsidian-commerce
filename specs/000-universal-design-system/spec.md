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
