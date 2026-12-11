# Especificación: 004 — Panel del Comerciante: Core, Configuración, Seguridad y Soporte
> **Estado:** BORRADOR
> **Versión:** 1.0.0 | **Fecha:** 2026-12-06
> **Aprobado por:** — | **Spec Agent sesión:** Pendiente de refinamiento

---

## 1. Contexto y Motivación

Establece el contenedor principal (*shell*) del **Panel del Propietario de la Tienda**, su barra lateral agrupada en **10 secciones profesionales**, el **Dashboard de métricas ejecutivas**, las notificaciones operativas, la configuración fiscal/general de la tienda, la seguridad de cuenta y el canal directo de tickets de soporte hacia el equipo SaaS.

**Páginas del Catálogo Maestro cubiertas en MVP:**
- `#028` Panel principal · `#029` Notificaciones · `#063` Configuración general · `#067` Impuestos · `#090` Mis solicitudes de soporte · `#091` Perfil de usuario · `#092` Seguridad y sesiones.

---

## 2. Objetivos

- [ ] Implementar el layout del panel del comerciante con navegación jerárquica de 10 secciones, selector rápido de tienda y estado del plan.
- [ ] Mostrar en el Dashboard (`#028`): ventas totales, ingresos netos, pedidos pendientes, productos más vendidos, clientes nuevos, tasa de conversión, gráfica temporal y comparación frente al período anterior.
- [ ] Permitir configurar los datos comerciales, moneda base, zona horaria e impuestos jurisdiccionales (ej. IVA/IGV/ITBMS incluidos o adicionados al precio).
- [ ] Proveer gestión de perfil, sesiones activas y apertura/seguimiento de tickets de soporte (`#090`).

---

## 3. Fuera de Alcance (Diferido a Fase 2)

- Bitácora extendida de actividad reciente (`#030`), centro de ayuda documental (`#089`) y preferencias granulares por canal (`#093`).

---

## 4. Actores

| Actor | Descripción | Permisos |
|-------|-------------|----------|
| Propietario de Tienda (`StoreOwner`) | Titular del comercio activo | Lectura de KPIs y edición completa de ajustes de su tienda |

---

## 5. Requisitos Funcionales (Notación EARS)

### RF-01: Visualización de KPIs comparativos en el Dashboard (`#028`)
> **Cuando** el comerciante accede a `/dashboard` y selecciona un rango temporal (hoy, 7 días, 30 días, mes actual), **el sistema debe** calcular y mostrar ventas totales, ingresos netos, pedidos pendientes, clientes nuevos, top productos y variación porcentual respecto al período equivalente inmediato anterior exclusivamente para su `store_id`.

**Criterios de aceptación:**
- [ ] Una tienda recién creada sin pedidos muestra estados vacíos guiados (*onboarding checklist*) en lugar de errores o `NaN%`.

### RF-02: Configuración general y tributaria (`#063`, `#067`)
> **Cuando** el comerciante actualiza su configuración fiscal (nombre legal, identificación tributaria NIT/RFC/RUC/RUT, tasa de impuesto y modalidad "impuesto incluido en el precio" vs "sumado en checkout"), **el sistema debe** validar y aplicar dicha regla a las cotizaciones futuras del carrito.

**Criterios de aceptación:**
- [ ] Los pedidos históricos ya cerrados conservan de forma inmutable la tasa con la que fueron cobrados.

### RF-03: Creación de solicitudes de soporte (`#090`)
> **Cuando** el comerciante envía un ticket desde `/support/tickets`, **el sistema debe** vincular automáticamente su `user_id` y `store_id`, asignarle estado `OPEN` y hacerlo visible en la bandeja del Superadministrador (`#130`).

**Criterios de aceptación:**
- [ ] El comerciante puede responder y consultar el historial de mensajes únicamente de sus propios tickets.

---

## 6. Requisitos No Funcionales

| ID | Requisito | Métrica Concreta |
|----|-----------|-----------------|
| RNF-01 | Tiempo de carga del Dashboard | Respuesta agregada de KPIs en < 400ms para tiendas de hasta 50,000 pedidos |
| RNF-02 | Diseño adaptable | Navegación lateral colapsable operable desde móvil, tablet y escritorio |

---

## 7. Casos Borde y Escenarios de Error

| ID | Escenario | Comportamiento esperado del sistema |
|----|-----------|-------------------------------------|
| CB-01 | Intento de cambiar la moneda base de una tienda que ya registra pedidos pagados | El sistema advierte y bloquea el cambio directo (o exige confirmación explícita preservando moneda histórica por pedido) |
| CB-02 | Revocación de sesiones en `#092` | Invalida inmediatamente todas las sesiones remotas salvo la sesión actual activa |

---

## 8. Dependencias con otras Features

- **Depende de:** `001-platform-foundation` y `003-auth-and-onboarding`.
- **Es prerrequisito de:** `005`, `006`, `007`, `008` y `009`.

---

## 9. Preguntas Abiertas (Para sesión con Spec Agent)

- [ ] ¿Se permitirá cambiar la moneda principal de la tienda después de haber recibido el primer pedido real, o quedará bloqueada hasta activar multimoneda en Fase 2?
