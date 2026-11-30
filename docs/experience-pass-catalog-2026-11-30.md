# Pase y portada del catálogo de experiencias · 2026-11-30

## Alcance y resultado

Extensión localizada autorizada: pase con marca de Valladolid.mx y empresa operadora, detalle de horario/participantes/punto de encuentro y política vigente; conexión del catálogo real al constructor y portada propia mediante el selector compartido. No rediseño, no nuevos motores, tablas ni rutas.

El pago con tarjeta **no está habilitado**: faltan conexión del proveedor y decisión del Founder sobre Stripe integrado. Se conservan la integración previa, los precios, pagos, reservas, políticas y horarios. La página de retorno ahora muestra pendiente hasta que la orden esté pagada o cumplida; retornar desde un proveedor no acredita un pago.

## Autoridad editorial y preservación

- Público: `/experiencias` → `ExperiencesListingSurface` → DTO de productos publicados.
- Constructor y preview: bloque guardado `vmx.listing.premium-g5`, familia experiencias, adaptado a la misma superficie y lectura pública; sin reemplazar el árbol.
- Portada: campo existente `hero_media_url` en `page_compositions`, seleccionado por `AutoInspector` → `MediaPickerDialog`; conserva ALT, créditos, naturaleza, revisión y encuadre. Solo revisión publicada se lee públicamente.
- Composición `experiencias` estaba vacía en borrador, sin revisión publicada; se conectó desde el botón del Studio. El guardado se leyó de nuevo tras recargar. No se publicó.
- Se eligió temporalmente una foto ya aprobada de biblioteca para comprobar selección y recuperación; luego se quitó solo la referencia, conservando el activo. Portada final del borrador vacía para que el Founder elija; el público conserva su foto anterior.
- Header, footer, breadcrumb, marca CMS, mapas, Alux, Mi Viaje, catálogo, filtros y enlaces públicos se preservaron; otras familias de listados no cambiaron.

## Pase y límites

Reutiliza `getConciergeOrder` con lectura opcional de detalles, `commerce_order_booking` y `scheduled_for`, empresa y ubicación de productos, logo aprobado en `business_media`, y políticas CMS existentes. Ningún logo o dato faltante se inventa. Se muestra explícitamente **política vigente**: no es una instantánea histórica del contrato de compra.

La copia local del documento conserva los detalles sin identificadores de pago; usa la persistencia existente y su limpieza de sesión. Imágenes siguen dependiendo de la caché de medios existente: no se garantiza descarga de logos nuevos sin señal. No se cambió la validación administrativa de llegada ni el QR `VMX:<folio>`.

## Verificación

- Reserva DEMO existente `ERL-DEMO-LLEGADAS-1130`, 2 participantes, 30 de noviembre 10:00 America/Merida; no cobro real ni cupo apartado.
- Pase: `/cuenta/documentos/a1130000-0000-4000-8000-000000000001?doc=voucher`, sesión del Founder; ambos logos, horario, recepción Zazil y política de cancelación observados. Cuatro anchos 1440/834/430/390 sin overflow ni errores de página.
- Constructor: `/cms/experience-builder?page=experiencias&mode=visual`; conectar → portada → seleccionar foto aprobada → guardar → recargar → misma referencia → quitar referencia temporal. Selector muestra Subir nueva imagen y Buscar fotos con Alux. No se generó una imagen ni se probaron nuevas subidas en esta entrega.
- Catálogo: texto normalizado y enlaces iguales a baseline en cuatro tamaños; buscador visible, sin desbordes. Desplazamiento a resultados observado en móviles; escritorio sin cambio de scroll observado.
- 28 pruebas Vitest y 9 Bun PASS; se ejecutaron por separado tras identificar suites `bun:test` incompatibles con Vitest.
- Lint de módulos nuevos PASS; rutas revisadas sin regla de formato global. No se reformatearon archivos históricos completos.
- Build automático OK e integridad de Governance PASS; inventario regenerado. Autorización global y cobertura de rutas conservan deudas históricas fuera del delta.

## Pendientes

Conectar cobro y validar pago/confirmación de cupos end-to-end; aprobación visual, publicación manual y Safari/iPhone físico. Reapertura sin red no certificada en Vite (no tiene la copia de HTML de la PWA publicada); persistencia de detalles offline cubierta por prueba, no se afirma una prueba completa de PWA.

## Rollback

Restaurar solo adaptadores, lectura opcional del pase y conexión editorial incorporados en este commit; no borrar activos, orden DEMO, reservas ni historial. El bloque del catálogo está en borrador y no altera al sitio publicado.