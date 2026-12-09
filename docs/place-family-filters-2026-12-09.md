# Lugares · fila de familias clara para el viajero

## Alcance autorizado
Corrección autorizada por Founder el 9 de diciembre de 2026, 02:56 UTC («Si autorizado ambas»), sobre las dos opciones presentadas a las 02:56 UTC para la fila «Todos / Tangibles / Intangibles» del catálogo de Lugares:

1. Ocultar la fila cuando no aporta, es decir, cuando no existen lugares de las dos familias.
2. Nombrar las dos familias con palabras claras — «Lugares para visitar» y «Tradiciones y cultura viva» — sólo cuando existen las dos.

PCA-2026-128. Delta localizado sobre la fila de filtros. No se cambian plantillas, orden de secciones, contenido, fichas, datos de lugares, navegación, mapas, Alux, Mi Viaje, header, footer ni permisos.

## Resultado
- `placeFamilyFilterOptions()` (en `src/lib/places/place-taxonomy.ts`) decide la fila: con una sola familia devuelve lista vacía y la fila no se renderiza; con las dos devuelve «Todos» y las dos opciones con su conteo real.
- Etiquetas del viajero en `PLACE_ATTRACTION_FAMILY_DISCOVERY_LABELS`: tangible → «Lugares para visitar», intangible → «Tradiciones y cultura viva». `PLACE_ATTRACTION_FAMILY_LABELS` y `PLACE_ATTRACTION_FAMILY_PLURALS` siguen intactos para el Inventario de Atractivos y el CMS.
- `PlaceListingBody` renderiza la fila sólo con opciones y limpia el filtro activo si la fila deja de aportar, para que ningún lugar quede oculto por una selección invisible.
- El `aria-label` del grupo pasa de «Familia de atractivo» a «Filtrar lugares».

## Autoridades preservadas
Familia de superficie: catálogo territorial de Lugares (`TerritorialListingReviewSurface` → `PlaceListingBody`), rutas `/oriente-maya/{destino}/lugares` y `/lugares`. Buscador, destino, subzona, «Tipo de lugar», «Qué puedes descubrir», «Más filtros», mapa, tarjetas, breadcrumb, header y footer sin cambios. Taxonomías `place_types`, `place_categories` e `attraction_family` como datos: sin migración, sin nuevas tablas, sin presets. Lenguaje del CMS (`/cms/lugares`, editor de lugar) sin cambios.

## Pruebas
- 6 Vitest de `scripts/places-family-filter.test.ts` PASS: Valladolid de hoy (4 tangibles, 0 intangibles) sin fila; sólo intangibles sin fila; sin lugares sin fila; con las dos familias, las tres opciones con sus conteos; etiquetas sin la palabra «tangible» ni «intangible»; «Todos» con valor vacío.
- 15 Vitest existentes de lugares PASS (coherencia territorial 5, fotos y horarios 10).
- Navegador real, sin datos inventados: `/oriente-maya/valladolid/lugares` en 440×697 y 1440×900 y `/lugares` en 440×697: la fila ya no aparece, no quedan las palabras «Tangibles»/«Intangibles», el buscador y «Tipo de lugar» siguen presentes y las 4 fichas de Valladolid se muestran con un solo enlace cada una. Sin errores de ejecución.
- Comprobación con datos simulados (petición instrumentada en el navegador, dos lugares marcados como intangibles, sin tocar la base): la fila aparece con «Todos», «Lugares para visitar» y «Tradiciones y cultura viva» con sus conteos, y al elegir «Tradiciones y cultura viva» la lista se reduce. La discordancia de hidratación que mostró ese intento proviene de la instrumentación (el HTML del servidor se generó con los datos originales), no del cambio.

## Observaciones sin cambios
- La ficha pública de un lugar muestra «Familia de atractivo: Atractivo tangible» en sus datos esenciales (`place-public-contract.ts`). Es el mismo lenguaje técnico del Inventario de Atractivos, pero en otra superficie y no formaba parte de la autorización; queda pendiente de decisión del Founder.
- El conteo de «Todos» de esta fila suma todas las tarjetas del catálogo, incluidas las que no declaran familia, por lo que puede no coincidir con la suma de las dos opciones. Es el comportamiento previo de conteo por faceta de esta superficie; no se modificó.
- `Casa de los Venados` (borrador, familia intangible) haría visible la fila con los nombres nuevos al publicarse.

## Pendientes
Publicación, comprobación en iPhone físico y aceptación visual humana. La autorización global de producto sigue bloqueada por el JSON histórico mal formado de PCA-2026-125, ajeno a este delta.
