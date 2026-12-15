# Especificación: 017 — Comercio con IA: Generador de Contenido, Asistente de Configuración, Análisis Predictivo y Recomendaciones
> **Estado:** APROBADO
> **Versión:** 1.0.0 | **Fecha:** 2026-12-15
> **Aprobado por:** Saimon (Tech Lead) | **Spec Agent sesión:** Fase 3 — Competencia Internacional (Épica 017)

---

## 1. Contexto y Motivación

La **Épica 017** dota a cada comercio de herramientas de **Inteligencia Comercial y Asistencia Operativa** aisladas por `store_id`: generación estructurada de descripciones de catálogo, puntos clave y briefs visuales de fotografía de estudio (`#AI-02`), un asistente de madurez y configuración basado en señales reales de la tienda (`#AI-01`), análisis predictivo de demanda por SKU con detección de riesgo de quiebre y reposición sugerida sin coma flotante (`#AI-03`), y un motor híbrido de recomendaciones (`CROSS_SELL`, `UPSELL`, `COMPLEMENTARY`) consultable desde el storefront.

**Pantallas cubiertas (`3` rutas bajo `/stores/[storeSlug]/ai/...`):**
- `/stores/[storeSlug]/ai` — Asistente Inteligente de Configuración (score `0–100` y lista accionable)
- `/stores/[storeSlug]/ai/copywriter` — Generador IA de Descripciones, SEO y Briefs Visuales + aplicación en 1 clic al catálogo
- `/stores/[storeSlug]/ai/forecast` — Análisis Predictivo de Demanda por SKU y Gestor de Recomendaciones

---

## 2. Requisitos Funcionales (Notación EARS)

### RF-01: Generación de contenido editorial/visual con cuota mensual por plan
> **Cuando** un administrador genera contenido para un producto en `/stores/[storeSlug]/ai/copywriter`, **el sistema debe** verificar que no exceda la cuota mensual del plan activo (`FREE: 5`, `STARTER: 50`, `PROFESSIONAL: 250`, `ENTERPRISE: 2000`), generar título, descripción, 3 highlights y brief visual adaptado al tono/idioma y permitir aplicarlo directamente al producto del mismo `store_id`.

### RF-02: Asistente inteligente de configuración basado en telemetría real
> **El sistema debe** evaluar 6 hitos reales del comercio (productos activos, impuestos, transportistas, dominios/SEO, inventario con existencias y reglas de recomendación) y calcular un índice de madurez `0–100` con enlaces directos de resolución.

### RF-03: Análisis predictivo de demanda en aritmética entera
> **El sistema debe** calcular por cada SKU la velocidad diaria en milésimas (`dailyVelocityMilli = floor(unitsSold30d * 1000 / 30)`), los días de cobertura de inventario, el nivel de riesgo (`CRITICAL`, `WARNING`, `HEALTHY`), la reposición sugerida a 30 días y los ingresos proyectados en unidades mínimas enteras (`minorUnits`).

### RF-04: Reglas de recomendación y endpoint público aislado
> **Cuando** se consultan recomendaciones para una tienda o producto en `/api/s/[storeSlug]/recommendations`, **el sistema debe** retornar únicamente productos `ACTIVE` del mismo `store_id`, priorizando las reglas `ai_recommendation_rules` activas.

---

## 3. Casos Borde

| ID | Escenario | Comportamiento esperado |
|----|-----------|-------------------------|
| RNF-01 | Aislamiento Multi-Tenant | Generaciones, reglas de recomendación y consulta pública filtran por `store_id` |
| CB-01 | Tienda excede la cuota mensual de generaciones IA de su plan | Rechazado con `429 AI_QUOTA_EXCEEDED` |
| CB-02 | Generación o aplicación sobre un `product_id` / `generation_id` de otra tienda | Rechazado con `404` sin revelar existencia |
| CB-03 | Regla de recomendación con `source_product_id === target_product_id` | Rechazada con `400 INVALID_RECOMMENDATION_PAIR` |
| CB-04 | Producto `DRAFT` o `ARCHIVED` vinculado a una regla pública | Excluido automáticamente de `/api/s/[storeSlug]/recommendations` |
