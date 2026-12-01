# Reservaciones de mesas · avisos y recordatorios

## Autorización y alcance
Founder autorizó el 1 de diciembre de 2026 la propuesta de avisos al viajero, empresa y Administración. Extensión localizada del sistema actual; no rediseño, nuevos motores de reserva, cambios de tarifa ni publicación.

Autoridad: BusinessSurface → TableBookingWidget; datos y plano existentes en restaurant_reservations y restaurant_booking_settings, RPC restaurant_public_slots/holds/book; Portal Agenda/Plano/Caja y página privada de gestión. CMS, preset, fotos, disponibilidad y Experience Builder no sustituidos.

Archivos autorizados: módulos de mesas y avisos, plantilla/registro de correo, gestión privada, selección contextual del Portal, callback autenticado e inventario de rutas; migración limitada a avisos internos y preservación de mesa, pruebas y documentación. El correo se envía síncronamente mediante el helper administrado; UNC conserva recibos, no se creó cola ni infraestructura de correo.

## Resultado
- Confirmación/solicitud inicial, cambios y cancelación: correo al cliente si lo proporciona (o al correo de su perfil cuando reservó con cuenta), correo al equipo con correo configurado, avisos internos y push por cuenta.
- Reservas pendientes nunca se presentan como confirmadas.
- Recordatorios: viajero 24 h y 2 h; empresa 30 min; Administración tras 15 min sin confirmación o por fallo. Los tiempos se evalúan sobre la fecha actual de la reserva, excluyendo canceladas, llegadas y pasadas; no se envían avisos atrasados al reservar de última hora.
- Identidad por revisión para cambios y por cita para recordatorios, envío administrado idempotente y reintentos de solicitudes fallidas acotados. No se evita ni reintenta la supresión del proveedor.
- WhatsApp sólo reutiliza Evolution/vmx y registra aceptación, no entrega/lectura. Solicitud ambigua queda pendiente para revisión, sin reenvío ciego; ninguna línea nueva conectada.
- Los enlaces seleccionan empresa y día en el Portal mediante membresías y la sesión administrativa existente; no dan permisos por URL.
- Cambio del viajero conserva Mesa 11 en la prueba real; si no está libre/cabe, el cambio se rechaza y la reserva previa queda intacta.

## Evidencia
- 33 pruebas de reglas de mesas/plano/avisos PASS (16 nuevas de tiempos, cancelación, última hora e identidades).
- Lint de código cambiado: cero errores; aviso no bloqueante de React Email. El registro de plantillas conserva tres any históricos fuera del delta.
- Última compilación automática: build OK; sin ejecución manual de compilación/typecheck.
- Integridad Governance PASS; inventario de rutas detecta dos rutas previas sin registrar: signed.$.ts y taxi_.seguimiento.$token.tsx. La nueva ruta sí está registrada. No se modificaron reconciliaciones históricas.
- Flujo real autenticado: DEMO MESA-59A98A, Copalli, 1 de diciembre 10:00, dos personas, Mesa 11/Terraza. Correo de alta, cambio a 10:30 y cancelación aceptados por el servicio (tres eventos enviados). Reserva cancelada para liberar el espacio, conservada como evidencia temporal; no borrarla sin validación explícita.
- Read-back en la agenda de Copalli de la misma reserva cancelada. Cero errores de página en el recorrido.
- Callback: sin credencial 401; credencial administrada y simulación 200, sin envíos. El mecanismo antiguo de autenticación de otros trabajos se dejó intacto.
- Push de la prueba: omitido por no haber suscripciones activas; no se certifica recepción en dispositivo. WhatsApp: sin línea conectada; no se simuló entrega.

## Preservación y pendientes
Ficha pública de Copalli recorrida antes/después en 1440, 834, 430 y 390: mismos enlaces, sin desbordes. Fotos editoriales sin cambios; las diferencias de imágenes observadas fueron iconos internos de Google Maps. La carga asíncrona del plano y errores de autorización Google en preview impiden certificar una comparación pixel-perfect completa. Los únicos cambios de presentación solicitados son el estado real de los avisos y la mesa/zona en la gestión privada. Header, footer, Alux, Mi Viaje y plantilla no rediseñados.

La programación administrada restaurant-reservation-notices (job 268, cada 5 min = 288 revisiones/día, hasta 5 min de demora) está creada y pausada: requiere publicar primero y activarla después para no consultar una ruta aún ausente en producción. Esta frecuencia puede incrementar el consumo Cloud; no se cambió el tamaño contratado.

Pendientes externos: publicación, activación posterior del horario, conectar la línea vmx existente, permisos push en dispositivos y recepción física de avisos. La aceptación de correo por el servicio no prueba lectura ni llegada a bandeja principal.

## Reversibilidad
Pausar el horario evita recordatorios. Los módulos mantienen los RPC de reserva y la autoridad de disponibilidad; revertir el delta de pantalla/correo no borra reservas. Para revertir funciones de datos, aplicar una migración inversa explícita, nunca borrar historial. Datos y planos existentes no se reemplazaron.
