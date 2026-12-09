# Zazil Tunich · preparación de la landing · 2026-12-09

## Alcance y autoridad

Primera landing priorizada por el Founder. Extensión localizada de conexiones, no rediseño.
Composición real `landing-business-zazil-tunich` (id `6e610c9b-c6d1-41c8-9525-db994fe31a9b`), borrador desde septiembre; familia `premium-seo-landing`, render `SeoLandingSurface` mediante `CompositionRenderer` tanto en Studio como en preview y `/l/{slug}`. Entidad vinculada `business:e4588636-bb44-4b13-8c08-f29b2026c76f`.

La composición antigua `biz-zazil-tunich` no es la landing promocional vigente. La ficha territorial `/oriente-maya/valladolid/cenotes/zazil-tunich` conserva su autoridad empresarial; no se reemplaza por una landing ni por la maqueta `/lovable/founder-zazil-premium-preview`.

## Entrega de conexiones

- Los controles existentes Guardar y Mi Viaje ahora reutilizan `FavoriteButton` y `AddToTravelPlanButton`, sobre la entidad CMS, sin otro viaje ni persistencia.
- No se pasa la URL relativa de medios conceptuales a los snapshots: el contrato de viaje exige URL absoluta y rechazaba la persistencia completa al recargar.
- Los clics de la superficie usan `emitPageSignal` y el identificador de la entidad, sin otra sonda ni datos personales. El monitor global ya clasifica `/l/*` como `landing_seo`. Preview y robots siguen excluidos por `isMeasurableVisit`.
- Alux ya transmitía entidad y destino; se verificó su selección Zazil Tunich / Valladolid y el resumen oficial de Google al abrirlo. No se afirma haber probado toda la recuperación de contenido ni una conversación completa.

## Faltantes antes de publicación

1. **Medios:** portada, portada móvil, oferta, territorio y galería todavía apuntan al lote conceptual `landing-demo-2026-09-05`. En navegador la portada escritorio llegó a cargar, pero la móvil y otros medios fallan; reemplazar desde CMS por fotos reales acreditadas. No se generaron ni subieron imágenes.
2. **Horarios:** la landing afirma 09:00–17:00 todos los días, pero `business_hours` no tiene filas para la empresa. No usar ese texto como disponibilidad real; completar/validar horario con el operador y sincronizar contenido editorial.
3. **Ubicación:** la landing guarda 20.7167, -88.2500; las dos ubicaciones CMS consultadas indican 20.8415917219258, -88.0109170846558. Debe usar la ubicación real de la ficha y revisar tiempos/distancias, no estimarlos desde texto antiguo.
4. **Experiencia desactualizada:** «Nado en el Cenote Sagrado» usa `/nado-en-cenote`, que muestra «Producto no disponible». Su id ahora corresponde a `inframundo-maya`, nombre «visita al inframundo maya». Actualizar texto/enlace desde CMS, sin inventar contenido.
5. **Afirmaciones editoriales:** «primer ... del mundo», INAH, arqueología, 90 minutos, siete tiempos, restricciones y tiempos de traslado siguen en la composición histórica; requieren evidencia del operador antes de presentarse como hechos verificados.
6. **SEO:** título/descripcion específicos, URL definitiva, política canonical entre landing y ficha, foto de compartir absoluta acreditada y contenido visible deben revisarse tras cerrar lo anterior. El CMS hoy marca oculto para Google; no se activó indexación.
7. **Monitor:** conexión de código preservada; aceptación de eventos reales sólo verificable en host oficial publicado, sin navegador automatizado. No se contaminó el monitor con visitas QA.
8. **Compra/reserva:** tres enlaces de experiencias llegan a fichas reales; no se creó reserva ni pago. Validar el flujo comercial autorizado de cada experiencia antes de anunciar disponibilidad en la landing.

## Evidencias y controles

- 7 pruebas Vitest de identidad y medios de las acciones PASS; 35 pruebas existentes `test:r1:cl` PASS.
- Viaje anónimo real: Guardar + Agregar a Mi Viaje, recarga y lectura de ambos estados activos, sin datos simulados ni filas remotas. Apertura de Alux con selección correcta y resumen oficial, sin errores de página.
- Preview de la composición real comparada a 1440/834/430/390, sin desborde horizontal; sección, orden y contenido conservados. Diferencia autorizada: controles activos y confirmación de selección. No se acredita preservación de fotos rotas ni aceptación visual humana.
- Ficha comercial y tres productos abren; enlace de nado falla y enlace actual `/inframundo-maya` abre. No se tocaron fichas públicas ni otras landings.
- Compilación automática OK. Integridad, dependencias, conocimiento y Product Authorization PASS. Con autorización Founder del 2026-12-09 se añadieron dos adendas exactas a PCA-2026-063 para las revisiones de `SeoLandingSurface.tsx` y `seo-landing-surface-vm.ts`; los manifiestos originales quedaron intactos y no se aceptan revisiones futuras. Inventario de gobernanza regenerado; `governance:check` PASS.
- Publicación no realizada. Copalli y otras landings diferidas hasta validar esta primera.

## Rollback

Restaurar únicamente los dos archivos de código modificados a la revisión previa mediante el historial de código; ningún dato CMS fue modificado. No eliminar la composición ni productos reales.