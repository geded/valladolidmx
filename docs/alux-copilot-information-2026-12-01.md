# Alux copiloto · Entrega 1: información compartida

Fecha: 2026-12-01 UTC / 2026-11-30 Valladolid. Carril A: Producto.

## Objetivo autorizado

Empezar el camino para que Alux apoye al viajero a descubrir, armar rutas y su propio viaje, y conduzca a dos salidas: expediente consentido para concierge humano o venta autorizada con enlaces oficiales. Esta primera historia prepara los datos; no conecta otro proveedor ni habilita acciones de cobro.

## Scope Gate

Delta localizado: `src/lib/experiences/experience-details.ts`, recuperación y catálogo canónico existentes de `src/lib/alux`, contexto/reglas/respuesta de WhatsApp empresarial existentes de `src/lib/crm/whatsapp`, sus pruebas y documentación.

Autoridades preservadas: catálogo CMS, `products.metadata.experience_details`, `business_menu_items`, navegación canónica, contratos de Alux, Arma tu viaje, CRM, cobro/órdenes existentes, RLS, cuotas y confirmaciones. No nuevas tablas, rutas, engines, proveedores ni superficies.

## Capacidad incorporada

- Alux lee los detalles que el editor guarda en la experiencia: inclusiones/exclusiones, pasos y tiempos, encuentro, idiomas, accesibilidad, edad/esfuerzo, requisitos, qué llevar, cancelación, confirmación, destacados y preguntas frecuentes pertinentes.
- Un mismo extractor sobre el contrato existente sirve a la recuperación pública (dock/chat/embed/WhatsApp territorial) y al WhatsApp propio de la empresa.
- Los hechos se priorizan por la pregunta (hasta cuatro fragmentos de hasta 600 caracteres); se conserva la pregunta original para distinguir «incluye» y «no incluye». Los fragmentos no se presentan como listas exhaustivas.
- El precio de venta continúa proviniendo de su autoridad comercial; las nuevas tarifas por edad no se convierten en una segunda autoridad de cobro en esta historia.
- El WhatsApp empresarial lee las opciones disponibles de su carta, normalizadas por el modelo compartido, y selecciona hasta 12 por la pregunta; conserva los precios propios sin afirmar existencias, reserva ni pago.
- El descubrimiento regional ya no omite Valladolid por su posición alfabética. Si una empresa mencionada identifica inequívocamente un destino publicado, se recupera ese territorio; nombres desconocidos no inventan territorio. La búsqueda es acotada y usa exclusivamente empresas publicadas y aprobadas.

## Problema confirmado durante la prueba real

Desde `/experiencias`, sin un destino abierto, Alux respondió inicialmente que no tenía Copalli y sugirió cafeterías de El Cuyo/Espita. La recuperación regional muestreaba los primeros siete destinos por orden alfabético y dejaba Valladolid fuera. Se corrigió dentro de la misma recuperación, sin tocar página, contexto de navegación ni reglas comerciales.

La repetición desde una sesión nueva devolvió 200 y mostró Copalli en Valladolid: «leche light como extra para tu bebida por un precio de referencia de $15 MXN», con su horario publicado. No creó pedido ni reserva, no se completó contacto ni se enviaron mensajes a una empresa.

## Verificación y Demo funcional

- 89 pruebas Bun: nueva selección de detalles y carta, productos en borrador excluidos, nombre/territorio, contratos de conversación, acciones propuestas, anti-inyección y prioridad comercial; 3 pruebas Vitest existentes de detalles. Total: **92 PASS**.
- ESLint localizado: sin errores. Compilación automática de la vista previa: comprobada en el registro disponible; sin ejecutar builds/typechecks manuales.
- Lectura real usando clave pública y permisos públicos: Copalli tiene 74 opciones; «Leche light», última opción de la carta, fue recuperada en el contexto empresarial con precio $15 MXN. También se comprobó Copalli en la recuperación pública. No usa claves privilegiadas en la validación.
- Playwright: consulta real desde `/experiencias`, respuesta leída por pantalla, sin errores de ejecución. No es una prueba del envío real por WhatsApp ni del nuevo cerebro.
- Catálogo `/experiencias` y ficha `/restaurante/copalli-cafe`: 1440, 834, 430 y 390 px; títulos correctos, fotografías cargadas, sin desborde horizontal. Capturas de inicio y pie guardadas en el entorno temporal de QA.
- No nuevo tipo de registro: se usa el catálogo real existente, sin sembrar ni reemplazar contenido editorial. Los detalles nuevos de experiencias se prueban con datos de contrato locales porque ninguna de las cinco experiencias públicas los tiene guardados todavía.

### Reproducción visible

1. Abrir la vista previa en `/experiencias`.
2. Abrir Alux una vez que cargue.
3. Preguntar: «¿En Copalli Café puedo pedir leche light como extra y cuál es su precio de referencia?».
4. Comprobar Copalli/Valladolid y precio de referencia $15 MXN; la tarjeta conserva la acción de Mi Viaje.
5. Para comprobar los datos de confianza por pantalla, un editor deberá completar y publicar una experiencia autorizada; esta entrega no escribe información inventada en el CMS.

## Preservation Gate

Ningún TSX, CSS, composición, preset, medio o ruta fue modificado. Home, catálogo, fichas, breadcrumb, header/footer, mapas, Alux y Mi Viaje mantienen su autoridad existente. Las lecturas ampliadas afectan los hechos y recomendaciones de Alux, no el diseño ni el contenido guardado. No hay diferencia visual introducida fuera de la respuesta conversacional esperada; no se certifica una auditoría visual global de todas las familias ni del Studio.

## Qué no está activado todavía

- No se cambió el modelo actual ni se importó el código de Zazil Tunich.
- No se habilitaron cobros, pagos, envíos automáticos, preventas ni expedientes nuevos. Tampoco se efectuó una compra, envío al concierge o persistencia de un viaje en esta validación.
- Las cinco experiencias todavía necesitan sus detalles de confianza, y los destinos sus fichas de entrenamiento y búsqueda preparada: contenido autorizado pendiente del editor.
- La siguiente historia deberá reutilizar las acciones y confirmaciones existentes para propuesta de ruta/viaje, expediente consentido y enlace oficial autorizado; control de etapas y revisión de respuestas adaptados, sin copiar políticas comerciales incompatibles de Zazil.
- WhatsApp real requiere la línea empresarial conectada y una conversación autorizada para probar el envío. Esta entrega comprueba la preparación del contexto, no la entrega de mensajes.
- Publicación y prueba física iPhone no realizadas.

## Rollback

Revertir únicamente los archivos de código de esta entrega mediante restauración desde el commit anterior, ejecutar las mismas pruebas y regenerar el inventario de gobernanza. No hay migraciones, contenido alterado ni datos comerciales que deshacer; conservar los registros de prueba de conversación y no borrar datos de clientes.

## Estado de gobernanza y cierre

Inventario regenerado: 2,879 artefactos, integridad PASS. El control completo de autorización de producto **no está en PASS**: detecta revisiones históricas desalineadas en manifiestos anteriores, permisos superpuestos de CRM (PCA-2026-113/PCA-2026-114) y ausencia de autorización exacta de algunos archivos de esta entrega. No se alteraron manifiestos, evidencias Founder, conciliaciones ni archivos ajenos para aparentar un PASS.

La implementación y prueba conversacional quedan en la vista previa; no se publica ni se considera cerrada para integración hasta resolver el alcance documental exacto y la reconciliación histórica con autorización del Founder. La prueba de detalles por pantalla también espera contenido editorial real. No se comienza la siguiente historia comercial mientras esta entrega no sea validada.