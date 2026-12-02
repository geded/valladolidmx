# Filtros del catálogo · 2026-12-02

## Diagnóstico confirmado y límites
En Chromium móvil de pruebas, las cuatro categorías respondían y mostraban 5/2/2/1 experiencias. Los resultados estaban debajo de la pantalla del usuario; tocar una categoría no los acercaba y no cambiaba la URL. La selección se perdía tras una recarga. Además, «Ver todas las experiencias» borraba el destino territorial. No se reprodujo un bloqueo de toques en un iPhone instalado físico y no se atribuye a Safari o al service worker sin esa evidencia.

«Cenotes y naturaleza» aquí filtra experiencias comerciales de ese tema; no es el listado territorial de todos los cenotes.

## Corrección y autoridades preservadas
- La categoría pública deriva de `tema` y los demás criterios de `filtros`, validados y acotados; navegación y recarga recuperan la búsqueda.
- Tocar categoría acerca los resultados existentes, respetando reducción de movimiento.
- Limpiar filtros conserva `destino`; cambiar el destino explícitamente conserva los criterios seleccionados.
- Se conserva `ExperiencesListingSurface`, `CategoryNavGrid`, búsqueda, fotos, orden, header/footer, Alux, Mi Viaje, mapas y datos CMS. Sin nuevo catálogo ni sistema de filtros.
- Fuente: lectura pública existente y composición publicada `experiencias`; bloque Studio/preview `vmx.listing.premium-g5` y revisión `g4-experience-listing-premium-preview` siguen usando la misma superficie. Studio conserva estado local; no se publicaron borradores.
- Archivos autorizados: superficie de experiencias, validador de búsqueda y utilidades del contrato; documentación y pruebas. PCA-2026-124 registra la solicitud actual, sin reconciliar aprobaciones anteriores.

## Evidencia
- 5 pruebas Vitest de persistencia, limpieza, validación y tema; 5 pruebas Bun de lecturas públicas: PASS.
- Playwright en 1440, 834, 430 y 390 px: Cenotes → 2 resultados, recarga → 2; duración queda en URL y tras recarga; Todas mantiene Valladolid; Limpiar mantiene Valladolid y devuelve 5; Atrás recupera filtros. Sin errores JavaScript observados.
- Capturas por segmentos de toda la página antes/después, incluyendo footer, bajo `/tmp/browser/catalog-filters/`; misma geometría y presentación. Mapas/medios remotos pueden variar entre capturas.
- Revisión de controles compartidos y páginas: Inicio, Oriente Maya, Valladolid, hoteles, restaurantes, lugares, cenotes y Qué hacer. Los enlaces de CategoryNavGrid son enlaces reales o botones con onSelect; los selectores visibles de los listados respondieron. Esto no certifica cada combinación de cada listado ni persistencia universal de sus filtros.
- Lint de archivos modificados PASS; build automático OK. No se ejecutó compilación manual.
- Scope autorizado por la solicitud; Preservation funcional y visual revisada en las cuatro anchuras. Aceptación humana y prueba física pendientes.

## Pendiente
Publicación y confirmación en Safari/PWA iPhone físico; no se publicó sin autorización. Governance completo aún señala discrepancias históricas y el inventario de rutas reporta `api/public/signed.$.ts` y `taxi_.seguimiento.$token.tsx` sin entradas preexistentes. No se modificaron esas rutas ni sus aprobaciones. Inventario de artefactos regenerado en este cambio.