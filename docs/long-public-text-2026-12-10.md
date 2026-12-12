# Descripciones públicas y «Ver más» · 2026-12-10

## Corrección autorizada

- La landing descartaba todos los bloques posteriores a los primeros cuatro: quedaba el título Historia sin su narración. Ahora conserva todos los bloques del CMS y los presenta mediante el `ExpandableText` existente, con 12 líneas iniciales, «Ver más» y «Ver menos».
- Las autoridades públicas de Inicio, destinos, región, fichas de lugares y experiencias, catálogos, bloques oficiales de portada/sección/promociones, tarjetas y Surface Kit reutilizan ese mismo control para descripciones largas. Se conserva el número original de líneas donde había un recorte; los cuerpos editoriales nuevos usan límites locales de 4, 6 u 8 líneas.
- La landing también aplica el control a detalles descriptivos de confianza, características, datos de visita y Alux.
- Los títulos, etiquetas cortas, precios, horarios, direcciones, enlaces, límites de tarjetas y expansores existentes de preguntas frecuentes/reseñas no se sustituyen. No se modifica contenido CMS ni se publica.

## Autoridad y preservación

Se modifica cada autoridad existente, sin crear otro renderer, plantilla o componente. La landing mantiene `CompositionRenderer → buildSeoLandingSurfaceVM → SeoLandingSurface`; constructor, vista previa y ruta pública consumen la misma superficie. Mapas, imágenes, orden, conexiones de Alux/Mi Viaje y metadatos permanecen intactos. No se modifica código histórico retirado.

## Verificación

- Landing real `/l/landing-business-zazil-tunich`: expansión/contracción en 390, 430, 834 y 1440; Historia, El Cenote Museo y El recorrido del Xibalbá visibles completos al expandir. Todas las demás regiones conservan sus textos; sin errores de página ni desbordes.
- 11 páginas: Inicio, Valladolid, Hoteles, Restaurantes, Casas de vacaciones, Lugares, Eventos, Experiencias, Rutas, ficha territorial Zazil y landing. 30 recorridos iniciales completos; 20 recorridos repetidos de las páginas que se interrumpieron durante las actualizaciones o por selectores de prueba. Todos los recorridos repetidos responden 200, sin errores ni desbordes. Los catálogos con textos cortos no muestran un botón innecesario.
- Descripción larga de prueba en el DOM del catálogo de restaurantes, sin escritura en CMS: abrir, leer completo y cerrar en los cuatro tamaños; conserva la URL. La prueba no acredita un guardado editorial ni se presenta como tal.
- 9 pruebas de acciones/territorio y 35 de contratos de landing PASS; compilación automática OK; `git diff --check` sin errores.
- Capturas de secciones y recorridos bajo `/tmp/browser/history-text/`. Las capturas tomadas antes de que cargaran fotografías sólo acreditan estructura; no acreditan por sí mismas la carga final de cada imagen.

## Pendientes

- Founder autorizó «Reconocer esta versión» el 2026-12-12 a las 04:16 UTC: 59 adendas reconocen las huellas exactas de 27 archivos de PCA-2026-133. Los manifiestos originales y los controles futuros permanecen intactos.
- Verificación inicial: 44 pruebas PASS; integridad Governance PASS y ninguna revisión pendiente de los archivos de PCA-2026-133.
- Founder autorizó cerrar los otros registros el 2026-12-12 a las 04:22 UTC («Ok entonces autorizado»): 22 adendas adicionales para las versiones exactas de los 12 archivos pendientes. Governance completo PASS. En esta conciliación sólo se modificaron registros, inventario y seguimiento documental, no páginas ni datos; no se repitió la revisión visual previa.
- Publicar la aplicación y aceptación visual en el teléfono físico del Founder. No se publicó automáticamente.
- La prueba cubre autoridades y páginas representativas, no cada registro publicado, idioma o variante guardada. No modifica ni acredita los flujos autenticados de expedientes, pagos o documentos.