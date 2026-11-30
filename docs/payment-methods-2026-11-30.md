# Formas de pago · 2026-11-30

## Alcance implementado
- Administración → Pagos: activar efectivo, tarjeta de débito/crédito en línea y transferencia, individualmente o combinadas. Datos bancarios privados en la configuración existente; borrador local por cuenta.
- Checkout existente: elección única y acción correspondiente. Tarjeta requiere activación y credenciales Stripe; efectivo sigue pendiente hasta recepción; transferencia muestra datos/folio/importe y permite subir PDF/JPG/PNG privado hasta 5 MB.
- Detalle de reservación del concierge: ver comprobante, rechazar con motivo o aceptar tras comprobar abono completo; actor, hora y decisión quedan en la bitácora existente. El viajero no acepta su propio comprobante; decisión idempotente bajo bloqueo de la orden.
- Tres migraciones aditivas aplicadas: comprobantes en bitácora, intento Stripe con identidad verificada y bloqueo de solicitudes de efectivo cuando está apagado.

## Preservación y evidencia
- Conservados proveedores, órdenes, importes, comisiones, reglas de empresas, pases, navegación y plantillas. No cuenta Stripe nueva, datos bancarios inventados, cargos ni publicación.
- 26 pruebas PASS: 20 reglas/pase/offline y 6 permisos/efectivo/revisión. Lint localizado sin errores y compilación automática OK.
- Pagos con cuenta temporal administrativa: tres opciones, rechazo de banco incompleto, conservación de borrador al recargar y tarjeta pendiente sin Stripe. 1440/834/430/390 sin desbordamiento ni errores de página.
- Detalle de reserva DEMO ERL-DEMO-LLEGADAS-1130 leído con cuenta autorizada; no ofrece aceptar pago sin comprobante. No se modifica esa reserva.
- MCP de Zazil confirmó efectivo, tarjeta y transferencia diferenciados, pagos conciliados y pendientes. No expone subida/revisión de comprobantes; la copia accesible del proyecto no contiene ese flujo. No se atribuye a Zazil una implementación no observada.

## Pendientes, sin certificación de cierre
- Datos bancarios autorizados solicitados al Founder; no se almacenaron datos ficticios. Transferencia permanece apagada.
- Stripe no configurado; tarjeta permanece apagada. No se verifica un cargo real o de prueba.
- Subida → revisión → aceptación con abono real no ejercitada: requiere banco configurado y una reserva del viajero. Pruebas de handler no sustituyen ese recorrido.
- No se cambiaron permisos de la cuenta del Founder (traveler/editor); para configurar se requiere una cuenta administrativa autorizada.
- Integridad Governance PASS; autorización de producto global bloqueada por manifiestos exactos y evidencia histórica. No se actualizan reconciliaciones protegidas ni se afirma PASS global.
- Publicación y aceptación visual del Founder/iPhone físico pendientes.

## Reversibilidad
Mantener efectivo activo y apagar tarjeta/transferencia desde Pagos. Los pagos y comprobantes previamente registrados no se borran; el equipo puede acreditar efectivo recibido antes del cambio. Las migraciones añaden funciones/guardas sin eliminar historia.