# Plano: disponibilidad real y actualización · 2026-12-01

## Alcance y preservación
Corrección autorizada del mapa administrativo y del indicador Actualizar de Caja. Se conservan el plano guardado, mesas, zonas, dimensiones, marca, agenda, historial y todas las reservas; no se modifican pagos, políticas, permisos ni horarios. La ficha pública y el constructor conservan su autoridad de render, sin cambios de diseño.

## Causa y delta
- Administración coloreaba todas las reservas de estado activo, sin comparar sus horas. Ahora recibe `ends_at` en la lectura existente y filtra intervalos semiabiertos usando `floorReservationsDuring`.
- «Hora del plano» consulta el día seleccionado; por defecto sigue la hora local. Elegir una reserva vigente consulta su intervalo completo para asignarla. El historial continúa en Agenda, no bloquea mesas actuales.
- El público ya recibe disponibilidad anónima por horario desde `restaurant_public_tables` y el bloqueo del servidor. No se sustituyó esa autoridad ni se expusieron datos de huéspedes.
- Caja ya excluía reservas vencidas del plano. Actualizar ahora mantiene progreso visible como mínimo 600 ms, sin consultas adicionales ni alterar la velocidad de respuesta.

## Evidencia y controles
- 30 pruebas PASS: reglas de Caja, plano y reserva de mesas. Casos: reserva pasada, coincidencia de horario, límite exacto de término, futura fuera de intervalo, cancelada/terminada.
- Portal autenticado de Copalli, 30 de noviembre: la reserva 08:30–10:00 ocupa a las 09:00 y libera a las 10:00 y 19:34; datos reales leídos sin escrituras.
- Caja con PIN: giro visible durante consulta, estado de progreso y hora final comprobados.
- `/restaurante/copalli-cafe#reservar-mesa` redirige a la ficha territorial existente. Viajero anónimo elige 1 de diciembre: se leen 16 mesas libres; no se creó retención ni reserva.
- Caja, Portal y ficha pública revisados a 1440/834/430/390 px, sin desbordamiento. Comparativa de Caja antes/después conserva posiciones y dimensiones del plano; capturas de la misma mesa administrativa libre/reservada.
- Compilación automática OK; `git diff --check` PASS; lint con regla de formato desactivada: cero errores y dos advertencias históricas. El lint completo detecta formato histórico en los archivos compartidos; no se reescribieron secciones ajenas para reformatearlas.
- Inventario regenerado e integridad Governance PASS. No se modifican evidencias Founder protegidas. La cobertura global de rutas conserva pendientes previos fuera del alcance.

## Reproducción y reversibilidad
Portal → Copalli → Reservaciones de mesa → Plano y zonas: consultar el día y la hora. En Caja, Actualizar debe girar y terminar mostrando la hora. La agenda conserva el registro pasado sin colorear una mesa actualmente disponible.

No hay migración ni cambios de reservas; revertir únicamente los archivos de esta corrección restaura el comportamiento anterior. Prueba física de iPhone pendiente. Publicación se solicita con autorización del Founder; su resultado se registra en roadmap.