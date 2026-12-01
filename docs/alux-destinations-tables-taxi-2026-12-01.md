# Alux · destinos, mesas y llegada

## Alcance autorizado

Extensión localizada de la información que recibe Alux: identificar empresas y productos publicados entre destinos y orientar a las reservas de mesa y Taxi Alux existentes. No activar otro modelo, publicar, reservar, cobrar, pedir taxis ni modificar información editorial.

Archivos funcionales: `src/lib/alux/converse-priority.ts`, `converse-retrieval.server.ts`, `catalog-prompt.server.ts`, `converse.functions.ts`; pruebas existentes de información compartida y reglas del directorio Alux. Sin nuevas tablas, rutas, superficies, proveedores ni motores.

## Cambios

- La búsqueda acotada por nombre publicado incluye productos y empresas aunque haya otro destino abierto. Se conserva el destino activo y se etiqueta el territorio real de cada opción adicional.
- Los nombres duplicados en varios destinos no resuelven un territorio por adivinación; las coincidencias exigen palabras completas y significativas.
- Cuando se pregunta por mesas, la capacidad autorizada de reservar y su enlace `#reservar-mesa` aparecen antes de la carta; no se afirma disponibilidad sin consultar fecha/hora ni una reserva completada.
- La orientación de llegada para empresas con coordenadas publicadas remite a Cómo llegar y Taxi en la ficha. Los hechos conservan salida GPS autorizada, destino real, comprobación de servicio/conductores, cuenta para solicitar y efectivo al conductor. No se cambió la cotización ni se calculó una ruta dentro del chat.
- Dock y catálogo conversacional público reciben instrucciones consistentes para combinar destinos, orientar estas acciones y sugerir guardar en Arma tu viaje con confirmación.

## Verificación

- **69 pruebas PASS**, incluyendo recuperación de una empresa en Izamal con Valladolid activo, nombres de productos entre territorios, ambigüedad y palabras completas, y regresión de grounding/permisos.
- Compilación automática **OK**. ESLint funcional localizado sin errores con la regla de formato desactivada; el formato completo conserva diferencias anteriores y nuevas, no se acredita un lint integral.
- Recorrido público real en 440 × 697: desde `/experiencias`, preguntar por Copalli desde Izamal → Alux identifica Valladolid y permite abrir `/oriente-maya/valladolid/restaurantes/copalli-cafe#reservar-mesa` → cerrar Alux → formulario de mesa visible → botón Taxi abre `/taxi` con coordenadas reales de Copalli y retorno a su ficha.
- Taxi informa que no hay conductores disponibles y espera ubicación del viajero; no se concedió un GPS ficticio ni se pidió un taxi. El formulario de mesa indica que terminó el horario del día. No se creó reserva, retención, pago, pedido o expediente.
- La primera respuesta calificó la distancia como «corta» sin un cálculo; ese calificativo no constituye una ruta verificada. Las siguientes respuestas, solicitando no inventar distancia/precio, orientaron al flujo de transporte sin dar cifras. La validación completa de respuestas del nuevo cerebro sigue pendiente.

## Preservación y controles

Ningún TSX, CSS, composición, preset, imagen, ruta, CMS, permiso, pago o horario programado modificado. Se preservan plantillas públicas, Studio, header/footer, breadcrumb, mapas, Alux y Mi Viaje. Se inspeccionaron los encabezados existentes de Home y Experiencias; no se modificó SEO. No hay delta visual de plantilla que comparar; no se certifica una auditoría global del Studio o de todas las familias.

Inventario de gobernanza regenerado e integridad **PASS**. El control de autorización documental **no está en PASS**: conserva revisiones históricas desalineadas y permisos superpuestos, y señala ausencia de autorización exacta para archivos de esta extensión. No se alteraron conciliaciones ni manifiestos para aparentar autorización.

El mapa en localhost muestra su alternativa de lista por restricciones del servicio de mapas; no se acredita trazado real de carretera en esta prueba. El enlace y destino del taxi sí se comprobaron. No se publicó ni se activó el nuevo cerebro; publicación/cierre esperan resolución documental y validación del Founder.

## Reproducción y rollback

Abrir `/experiencias` en celular, abrir Alux y preguntar «Estoy en Izamal. ¿Copalli Café está en Valladolid? Quiero reservar mesa y saber cómo llegar en Taxi Alux. No me des distancia ni precio si no están calculados». Abrir Copalli, cerrar Alux y comprobar Reservar mesa y Taxi, sin completar acciones reales.

Para deshacer, restaurar únicamente los archivos de esta entrega desde el commit anterior y regenerar el inventario. No hay migraciones ni datos comerciales que revertir. Los detalles editoriales pendientes de experiencias y las acciones comerciales del nuevo cerebro pertenecen a la entrega anterior/siguiente, no se consideran completados aquí.