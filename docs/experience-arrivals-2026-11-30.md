# Llegada a experiencias · Completion Report · 2026-11-30

## Alcance autorizado

Extensión localizada: agenda y registro de llegada a experiencias desde el Portal de la empresa y el detalle administrativo de la reservación. No es implementación del rediseño comercial propuesto anteriormente ni un nuevo motor de reservas.

- «Reservas y ventas»: día de la experiencia (hora del destino), búsqueda por folio o viajero, participantes, fecha/hora, estado y llegada.
- «Marcar llegó» exige una confirmación explícita. Conserva hora y nombre del responsable en la bitácora.
- «Escanear pase» lee el QR ya existente `VMX:<folio>`; busca solamente dentro de la empresa activa. El escaneo no registra una llegada automáticamente.
- Lecturas paginadas de 50 partidas; el servidor lee 51 para determinar la siguiente página.
- Las experiencias sin fecha/horario registrado se identifican como tales; no se inventa una salida.

## Autoridades y preservación

Familia afectada: operación del Portal / Workspace Engine, no una plantilla pública Premium. Persistencia: `concierge_orders`, `concierge_order_items`, `commerce_reservation_holds`, `commerce_departures` y la bitácora existente `concierge_order_events`. La llegada es un evento único por orden/partida; no se creó otra tabla ni modelo de reserva.

La autoridad pública, preview y presets del Experience Builder no cambiaron: no se editó ninguna plantilla, foto, contenido CMS, precio, política de reserva, ruta pública, mapa, Alux, Mi Viaje, header o footer. No hay nuevos enlaces públicos ni nueva ruta en el inventario.

Se corrigieron dos padres de rutas que ocultaban sus detalles: ventas y reservaciones administrativas ahora conservan su pantalla principal y permiten mostrar su detalle existente mediante `Outlet`. La comprobación de acceso a las ventas conserva el cliente al llamar su método RPC; antes fallaba al abrir las órdenes. El acceso móvil nuevo queda detrás de Reservaciones de mesa en el registro para no desplazar su prioridad.

## Permisos y reglas

- Empresa: mínimo viewer para leer; editor, manager o owner para registrar llegada, conforme a `has_business_access`.
- Administración: validación servidor mediante `is_admin`; lectura por orden del mismo panel compartido.
- Ni el viajero dueño de la reserva, ni una cuenta ajena, ni una persona sin sesión obtienen permisos de recepción por conocer el folio.
- Solo órdenes `paid` o `fulfilled`; canceladas, reembolsadas, pendientes y partidas canceladas no pueden marcar llegada.
- El bloqueo de la orden serializa confirmación y cancelaciones; el índice único impide duplicados por partida. Una segunda petición devuelve la llegada original.
- No se cambia estado, importe, pago, disponibilidad ni cupo al registrar llegada.

## Verificación realizada

- 9 pruebas unitarias de llegada y pases, 6 de configuración comercial y 2 del calendario público: 17 pruebas.
- Flujo autenticado empresarial: Zazil Tunich → reserva DEMO → Marcar llegó → Confirmar llegada → recargar → misma hora y responsable.
- Petición duplicada: `already_arrived=true`; consulta posterior: exactamente un evento.
- Reserva cancelada: sin botón en la pantalla y rechazo `reservation_not_confirmed` en el servidor.
- Cuenta temporal sin membresía: agenda y llegada rechazadas; anónimo: sin permiso para ejecutar ambos RPC.
- Administración: cuenta temporal administrativa → lista de reservas → folio DEMO → detalle → llegada y bitácora. El permiso temporal fue retirado: cero roles admin restantes para esa cuenta.
- Cámara simulada en Chromium: QR del pase DEMO leído, búsqueda exacta del folio y una única partida mostrada. No equivale a una prueba de cámara física en Safari.
- Cambio Zazil → Copalli → Reservas y ventas: no se muestran reservas de Zazil; enlace de vuelta a configuración conservado.
- Portal completo y detalle administrativo recorridos en 1440, 834, 430 y 390 px, sin errores de página ni desbordes. Capturas revisadas; formularios móviles corregidos para no comprimir el buscador.
- Typecheck y build automáticos OK; lint localizado e integridad de gobernanza comprobados al cierre.

## Demo Pack

- Folio: **ERL-DEMO-LLEGADAS-1130**, empresa Zazil Tunich, 2 participantes, 30 de noviembre de 2026 a las 10:00 (hora de Mérida).
- Datos explícitamente temporales; importe cero, sin pago real y sin apartado de cupo.
- Portal: `/portal/ventas-en-linea/ordenes`; elegir Zazil Tunich y fecha 2026-11-30, o buscar el folio.
- Administración: `/concierge/reservaciones/a1130000-0000-4000-8000-000000000001`.
- Estos caminos funcionan en la vista previa; la nueva pantalla pública exige publicar primero. No se proporcionan credenciales ni se crea una cuenta administrativa permanente.
- El ejemplo permanece hasta «Demo validada. Puedes eliminar los datos temporales.».

## Gates y pendientes

- Scope del delta: autorización explícita «Ok, autorizado» sobre recepción de experiencias; archivos limitados a funciones, panel compartido, rutas operativas existentes, navegación, pruebas, migración e informe.
- Preservation del delta: plantillas públicas/CMS sin cambios; Portal y detalle completos comprobados en los cuatro tamaños. Se conserva la consulta financiera existente y no se alteró ninguna reserva de cliente.
- Integridad del inventario: regenerada en la misma entrega.
- Mapa de dependencias y grafo de conocimiento: PASS. Cobertura de rutas global: falla por dos rutas previas, `api/public/signed.$.ts` y `taxi_.seguimiento.$token.tsx`, ajenas al delta; no se modificaron ni se creó una ruta nueva.
- Autorización global: no está en PASS; conserva revisiones históricas desactualizadas y autorizaciones superpuestas para `src/lib/workspace/definitions/index.ts`. No se actualizaron evidencias protegidas ni se forzó aprobación. Requiere reconciliación expresa del Founder.
- Pendientes: reconciliación de autorización y cobertura global previa, publicación manual, prueba física en iPhone/Safari y aceptación visual del Founder. El pase por experiencia con ambos logos y el resto de la propuesta comercial siguen fuera de esta entrega.

## Rollback

La extensión es aditiva y no reemplaza reservas. Para retirar la interfaz, restaurar únicamente los imports y llamadas del panel y el acceso de navegación; conservar eventos históricos. No deshacer los datos de clientes, no borrar la migración aplicada y no reescribir historial.