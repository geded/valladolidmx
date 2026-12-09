# Ficha de lugar · familia con el nombre del viajero

## Alcance autorizado
Corrección autorizada por Founder el 9 de diciembre de 2026, 03:02 UTC, al responder la pregunta «Ficha de lugar» con la opción **Nombrarla igual que la fila**: mostrar «Lugares para visitar» o «Tradiciones y cultura viva» en lugar de la palabra técnica.

PCA-2026-129. Delta localizado sobre la línea de familia de los datos esenciales de la ficha pública de Lugares. No se cambian plantillas, orden de secciones, contenido, medios, fichas de otros tipos, navegación, mapas, Alux, Mi Viaje, header, footer ni permisos.

## Resultado
- `src/lib/places/place-public-contract.ts` toma el nombre de la familia de `PLACE_ATTRACTION_FAMILY_DISCOVERY_LABELS` (tangible → «Lugares para visitar», intangible → «Tradiciones y cultura viva»), las mismas etiquetas que ya usa la fila del catálogo desde PCA-2026-128.
- La línea pasa a titularse **«Categoría»** en lugar de «Familia de atractivo». La clave interna `attraction-family` y el orden de los datos esenciales no cambian.
- `PLACE_ATTRACTION_FAMILY_LABELS` y `PLACE_ATTRACTION_FAMILY_PLURALS` siguen intactos: el Inventario de Atractivos, el listado `/cms/lugares` y el editor de lugar conservan «Atractivo tangible» / «Atractivo intangible».

## Autoridades preservadas
Familia de superficie: ficha pública de Lugares (`PlacePremiumSurface` vía `adaptPlaceToPremiumSurface`), ruta `/oriente-maya/{destino}/lugares/{slug}` y su preview. Hero, galería, rutas, mapa, recomendaciones, accesibilidad, breadcrumb, SEO y footer sin cambios. `attraction_family` sigue siendo metadata declarada de una sola fuente: sin migración, sin nuevas tablas, sin presets. Lenguaje del CMS sin cambios.

## Pruebas
- 5 Vitest de `scripts/place-card-family-label.test.ts` PASS: tangible → «Lugares para visitar»; intangible → «Tradiciones y cultura viva»; la línea se llama «Categoría»; ningún dato esencial contiene «tangible» ni «intangible»; el Inventario conserva sus nombres oficiales.
- 26 pruebas existentes PASS: fila de familias (6), coherencia territorial (5), fotos y horarios (10) y contrato público de Lugares (20 casos del archivo `scripts/omxds/q2d-b/place-public-connection.contract.test.ts`, ejecutado aparte).
- Navegador real sobre la ficha publicada de la Calzada de los Frailes, en móvil y escritorio: la línea muestra «Categoría» con «Lugares para visitar» y las demás tarjetas de datos esenciales quedan igual.
- Comprobación con datos simulados de un lugar intangible (DTO instrumentado en la prueba, sin tocar la base): la ficha muestra «Tradiciones y cultura viva».

## Observaciones sin cambios
- El listado `/cms/lugares` y el editor de lugar siguen diciendo «Familia de atractivo» y «Atractivo tangible / intangible». Es el lenguaje oficial del Inventario de Atractivos en una superficie administrativa y no formaba parte de esta autorización.
- La fila del catálogo sólo aparece cuando existen lugares de las dos familias; la ficha siempre muestra su categoría, porque en una ficha no hay nada que filtrar.

## Pendientes
Publicación, comprobación en iPhone físico y aceptación visual humana. La autorización global de producto sigue bloqueada por el JSON histórico mal formado de PCA-2026-125, ajeno a este delta.
