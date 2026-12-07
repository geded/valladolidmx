# Alux · perfil progresivo y seguimiento

## Alcance autorizado
Puntos 1, 2 y 6 de la propuesta, autorización Founder 7 diciembre 2026 18:50 UTC. Extensión localizada de Alux, no rediseño. Autoridad: AluxConverseChat compartido por /alux y el dock de todas las fichas; perfil existente profiles/traveler_profiles, sin otro CRM ni persistencia. No se alteran CMS, presets, plantillas, mapas, header/footer, precios, reservas o cerebro.

## Implementado
- Una pregunta a la vez: contacto/permiso WhatsApp, país, fechas exactas, presupuesto, intereses, personas y estilo; nombre si falta. Cuenta registrada obligatoria, oculto en modos operativos.
- Seis idiomas en preguntas, opciones y consentimiento; prioriza idioma declarado del perfil.
- Guardar teléfono no obliga a autorizar WhatsApp; checkbox sin aceptación implícita. Registro de consentimiento por autoridad existente y fecha del servidor. «Ahora no» salta la pregunta en esta sesión y permite seguir conversando.
- Respuestas enviadas exclusivamente al perfil, no al modelo ni al historial; modifica sólo el campo respondido. No envía WhatsApp, expediente ni crea prospectos automáticamente.

## Verificación y Demo Pack
- 16 pruebas Vitest (10 nuevas + 6 existentes), lint localizado y compilación automática PASS.
- Cuenta temporal de prueba: /alux → teléfono internacional, guardar sin aceptar WhatsApp → recargar → mismo teléfono y checkbox desmarcado → aceptar permiso → país México → 10–12 febrero 2027 → medio → cenotes → 4 personas → familiar → recargar, ninguna pregunta repetida.
- Lecturas protegidas de Alux y /cuenta/perfil confirman teléfono, país y consentimiento con fecha; presupuesto e intereses visibles en editor. No se contactó a ningún viajero real ni se enviaron mensajes de seguimiento.
- Capturas antes/después en /tmp/browser/traveler-followup, 1440/834/430/390; página completa preservada fuera del control autorizado, sin desbordes ni errores de ejecución. No se sustituyó renderer ni composición editorial.
- Integridad de inventario PASS. Scope documentado PCA-2026-125; gate global de autorización falla por revisiones históricas y permisos superpuestos, no se fuerza PASS ni se cambian huellas históricas.

## Pendientes y límites
1. Recordatorio 24 h con lo explorado y llamado a pedir propuesta es reactivación comercial, no confirmación operativa: no puede enviarse con correo administrado de la app. Se requiere servicio de correo comercial y consentimiento/condiciones de envío; no se creó cron ni cola.
2. Detectado en /cuenta/perfil: la respuesta contiene los datos correctos pero nombre/teléfono/país aparecen vacíos en algunos controles. Alux sí recupera el perfil completo. No se modificó esa pantalla por alcance; evitar guardar el editor vacío hasta corregir su hidratación.
3. No publicado; aceptación visual humana, Safari/PWA iPhone físico y conciliación histórica pendientes. Nuevo cerebro sigue sin cambios.

## Reversión
Retirar AluxProfileQuestion del punto de conexión en AluxConverseChat y reponer enlace anterior; función nueva no se invoca. Ninguna migración ni cambios de reglas de negocio que revertir; datos guardados permanecen en el perfil del viajero.