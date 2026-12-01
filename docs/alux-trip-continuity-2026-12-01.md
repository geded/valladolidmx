# Alux · continuidad, perfil y revisión del viaje

## Alcance autorizado
Corrección localizada del recorrido auditado, ampliada por el Founder a las 05:14 UTC para invitar al registro y al perfil completo. No cambia el cerebro de Alux, modelos, precios, pagos, reservas, cron, permisos, CMS ni publicaciones.

Autoridades preservadas: TourismAluxPanel → AluxFloatingTrigger → AluxConverseChat; TripPlannerSurface en ruta directa y composición `vmx.surface.trip-planner`; AnonymousTravelDraft / travel_plans.meta; TripBriefForm → promotePlanToCase → cc_case_create_from_plan. No se sustituye el CompositionRenderer ni se modifican composiciones editoriales.

## Reparaciones
- El contexto del banner llega al chat como datos acotados sin autoridad para modificar reglas.
- Destino explorado, etapa declarada, fechas y GPS autorizado permanecen separados. La respuesta declarada no vuelve a ofrecerse como pregunta en el banner.
- Origen y posición de lectura se conservan en el puente de navegación existente; el planificador publicado respeta el destino recibido y la revisión permite volver a la ficha.
- Selecciones, desmarcados y notas saneadas se guardan en el viaje existente. La importación tras registro conserva esos campos y la revisión los muestra en el resumen formal.
- Solicitar un concierge desde Alux abre la revisión existente, no ejecuta un envío. Sin cuenta ofrece registro; con perfil incompleto ofrece el editor existente. Los datos personales no se envían al modelo por esta conexión.
- La promoción prepara todas las paradas, no sólo 20; añade el resumen formal como solicitud del expediente en el mismo RPC para no depender del enriquecimiento opcional. Conserva referencias y horarios.

## Evidencia
- Prueba autenticada en 390 px: nota «Sin prisas» guardada y leída después de recargar; Copalli → Alux → solicitud de ayuda humana → Mi Viaje, vista Concierge → preferencias visibles → volver a Copalli y posición de lectura restaurada. Contexto y etapa presentes en la petición; sin errores de JavaScript.
- Preferencias temporales restauradas al finalizar. No se envió ningún expediente, reserva ni pago del usuario.
- Prueba anónima: invitación «Crear mi cuenta y perfil» abre /auth con retorno a /cuenta/perfil; no se crea cuenta durante la prueba.
- Izamal, Copalli y planificador completos comparados antes/después en 1440/834/430/390: mismos títulos y cantidad de imágenes, sin desbordes ni errores. La composición publicada lleva «Seguir descubriendo» a Izamal cuando ese es el destino recibido. Capturas en /tmp/browser/alux-repair.
- Pruebas de continuidad, contrato, recuperación y recomendaciones; lint localizado y compilación automática revisados.

## Límites y pendientes
- No se certifica todavía recepción humana de un expediente real con más de 20 paradas: la preparación completa está probada con 35; el envío del viaje real del usuario no se ejecutó.
- Constructor autenticado y Safari/iPhone físico no se certifican en este lote; no hay cambios de árbol, fotos, marca, orden ni geometría de las plantillas turísticas.
- Nuevo cerebro, publicación y aceptación visual humana pendientes. Las conciliaciones documentales históricas siguen protegidas: no se actualizan para forzar autorización global.

## Reversibilidad
Restaurar los archivos funcionales de este lote a su versión anterior devuelve el recorrido previo. Campos opcionales del viaje no requieren migración y pueden quedar almacenados sin afectar lectores anteriores. No existe cambio de datos editoriales o servicios que revertir.