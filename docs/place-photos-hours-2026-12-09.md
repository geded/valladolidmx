# Lugares · fotos compartidas y horarios por día

## Alcance autorizado
Primera entrega de la corrección autorizada por Founder el 9 de diciembre de 2026, 02:01 UTC: fotos y horarios del editor de Lugares. PCA-2026-126. No se publica, no se cambian fichas, navegación, datos de lugares reales, permisos, esquema, cron ni contenidos editoriales.

## Resultado
- PlaceMediaPanel consume SinglePanel/GalleryPanel: carga directa, selección múltiple, encuadre, luz/color, ayuda de Alux para tamaño, buscar/crear, ajuste de foto anterior; Biblioteca permanece como opción.
- Upload Studio existente acepta un placeId validado; exige sesión, autoridad editorial y existencia del lugar. Para ese alcance se aplica validateUploadRights, se comprueba el archivo almacenado, checksum, actor de sesión y auditoría. Fotos documentales con declaración completa reciben acreditación; las IA/conceptuales quedan en Biblioteca sin reemplazar la foto real. Otros uploads Studio conservan borrador/revisión anterior.
- Original registrado nunca se elimina ante fallo de auditoría. Ajustes registran otro activo; no sobrescriben el anterior.
- Horarios valida con el contrato del servidor e identifica el día antes de enviar; sábado 21:00–17:00 rechazado, 09:00–17:00 permitido. No se habilitan horarios nocturnos ni se adivina la hora correcta.
- Horarios usa el respaldo local CMS/PWA compartido y conserva notas. Refrescar fotos no debe pisar cambios pendientes.

## Autoridades preservadas
Familia: premium-entity-place, PlacePremiumSurface; ruta /oriente-maya/{destino}/lugares/{slug}; preview existente y DTO público no modificados. Persistencia: points_of_interest, place_media, media_assets, place_hours y auditoría existentes. Ningún renderer, bucket, tabla ni editor paralelo.

## Pruebas
- 10 Vitest de horarios, respaldo y derechos PASS.
- 36 Bun de contrato CMS, permisos y coherencia territorial PASS.
- ESLint localizado PASS. Compilación automática build OK.
- Integridad de inventario Governance PASS; inventario regenerado.
- Ruta pública de Calzada y editor comprobados en 1440/834/430/390; textos y enlaces públicos iguales antes/después. Fotos cargadas y sin desborde en editor móvil 390. No se declara certificación visual humana de la plantilla completa ni Safari físico.
- Cuenta temporal de prueba editorial: sábado inválido muestra el error correspondiente, borrador se recupera tras recarga, horario corregido se guarda y se lee 09:00–17:00 desde UI y base.
- Subida de captura de referencia aportada por Founder exclusivamente a borrador DEMO interno: portada guardada, recarga y foto cargada; dos fotos en un lote de galería, ambas cargadas tras recargar. No representa un sitio turístico y no se publicó el lugar.
- Actor de foto y declaración comprobado en base: cuenta de prueba, no cuenta del Founder. Authenticated path: VERIFIED (upload y lectura). Guest path: no habilitado, requiere sesión; rechazo anónimo no ejercitado. Attempted-owner override: UNVERIFIED; el intento de instrumentación no modificó la petición serializada, no se declara superado.

## Demo Pack
- Borrador: /cms/lugares/41ddfe5b-cb45-4749-b30f-96d0e1312198/editar
- Nombre: DEMO · prueba fotos y horarios 09 diciembre.
- Horario: sábado 09:00–17:00; demás días cerrados, solo datos de prueba.
- Fotos: capturas de referencia, no fotografía turística.
- Reproducción: abrir borrador, cambiar sábado a 21:00–17:00, Guardar horarios, ver error; recargar conserva edición. Corregir a 09:00–17:00, guardar y recargar. Fotos → Subir/Añadir → encuadre → declarar derechos → confirmar → recargar.
- Retención: no eliminar datos DEMO sin validación Founder. La cuenta temporal puede no eliminarse automáticamente si las auditorías conservan referencias; no se alteran auditorías para forzar borrado.

## Controles pendientes
- Route Inventory falla por signed.$ y taxi_.seguimiento.$token preexistentes, fuera del delta.
- Product Authorization global falla al leer un JSON histórico mal formado (PCA-2026-125); no se reescribe autoridad histórica para forzar PASS.
- Root AGENTS.md sin espacio para nuevas notas; no se condensan reglas del usuario.
- Publicación, iPhone/Safari físico y aceptación visual humana pendientes.
- Siguiente entrega: simplificar datos de visita existentes y validar datos operativos completos en Alux; no se agregan campos ni se inventan horarios/precios en esta primera entrega.
