# Regreso desde el selector territorial

## Alcance autorizado
Corrección del selector compartido y la memoria de navegación existente. La ampliación del Founder pide un regreso visible que recuerde la experiencia y el destino originales.

## Resultado
- El selector guarda referencias de salida por destino durante 30 minutos, limitadas a 20 destinos por sesión.
- Al volver consulta el resolver público existente: no traslada una experiencia a otro territorio ni evita validar su publicación.
- Desde otro destino muestra un enlace con nombre de ficha y destino original; se omite si el resolver ya no encuentra la ficha pública.
- No cambia renderer, preset, DTO, contenido CMS, tarifas, roles, datos ni el nuevo cerebro de Alux.

## Evidencia
Ruta real: `/oriente-maya/valladolid/cenotes/zazil-tunich/cena-romantica-en-cenote`.

Playwright: experiencia → El Cuyo → recarga → Valladolid vuelve a la experiencia en 1440, 834 y 430 px; en 390 px el enlace visible devuelve a la misma experiencia. Recarga posterior mantiene la ficha; sin errores de ejecución o desbordes. Capturas y recorrido de todas las secciones en `/tmp/browser/destination-return/`; comparación de la ficha antes/después sin cambio de diseño. Las pruebas se realizaron en el sandbox, no en Safari físico.

20 pruebas PASS: 6 de regreso y recordatorio, 14 territoriales. Lint sin errores (un aviso preexistente); build automático OK; integridad de inventario PASS tras regeneración.

El control documental de autorizaciones falla por revisiones históricas desalineadas, incluyendo dependencias y archivos generados anteriores a este delta; sus evidencias no se modifican ni se declara PASS global. No publicado; aceptación visual humana pendiente. Sin nueva tabla, perfil ni datos demo porque se utiliza una experiencia publicada existente.

Rollback: restaurar exclusivamente el selector y session-context desde el commit anterior y regenerar el inventario, sin alterar el CMS.