# Alux · recorrido por viajero y conexión con Inteligencia

## Alcance autorizado
Founder, 2026-12-02 05:19/05:20 UTC: conservar el recorrido por viajero en Monitor e Inteligencia y completar la conexión y los controles. Delta sobre las autoridades existentes; sin nuevas tablas, migraciones, roles, publicación, rediseño o envío del viaje real.

## Conexión completada
- Las señales autenticadas de página, sesión y Alux pasan por `ingestVisitorEvent`; el servidor reemplaza la identidad declarada por la cuenta verificada. Distintos dispositivos de una cuenta comparten sujeto; una cuenta no puede atribuir sus eventos a otra.
- Los eventos anónimos previos permanecen anónimos e inmutables; no se reatribuyen retrospectivamente ni se mezclan con una selección o una reserva.
- `traveler_memory_projection` continúa siendo el único resumen por cuenta. El sincronizador ya no guarda únicamente al iniciar sesión: guarda cambios con espera breve y deduplicación, reintenta al reconectar y recupera intereses en otro dispositivo.
- El resumen agrega claves acotadas de fichas exploradas, por separado de los elementos guardados. Lectura y expediente usan el mismo resumen local/remoto; no se sincronizan URLs, cronología detallada, GPS o contacto al modelo.
- La memoria local recuerda su cuenta propietaria y se limpia al cambiar de cuenta o cerrar sesión; la hidratación de identidad no borra la memoria durante una recarga de la misma cuenta.
- Personalización pausada se respeta desde la cuenta y omite la exploración en el expediente. El handoff incorpora la proyección propia a «Memoria territorial» mediante el RPC existente, después de la confirmación del viajero.
- Inteligencia mantiene sus permisos administrativos. La cuenta usada para probar tiene roles editor/viajero, no admin: ahora ve un aviso de acceso en vez de romper los paneles al recibir 403. No se concedieron roles.

## Verificación
- 107 pruebas PASS: identidad, misma cuenta entre dispositivos, limpieza entre cuentas, compatibilidad de resúmenes existentes, intereses frente a elecciones, personalización, caducidad, handoff y navegación territorial.
- Lint de archivos modificados: sin errores; `git diff --check` PASS. Compilación automática observada: OK.
- Sesión real: Copalli → revisión de Mi Viaje; ficha consultada visible como «no seleccionada ni reservada». Segundo contexto de navegador sin memoria copiada: el mismo interés se recuperó desde la cuenta. Lectura de Cloud confirmó una ficha explorada y cuatro territorios en su proyección.
- Navegación repetida en 1440/834/430/390: Valladolid → cenotes nuevos → ficha → atrás/recarga; experiencias → producto → regreso; cambio a Izamal; menú/pie contextual; Alux vuelve al destino propio de producto. Sin errores de página ni desbordes.
- Se conservan las autoridades de plantillas, las fotografías, header/footer, calendario, taxi, marca y navegación aprobados. No se editaron estilos de fichas públicas en este lote.

## Controles que no están en PASS
- Integridad de gobernanza y dependencias: PASS (advertencias/gaps preexistentes).
- Scope: manifiesto PCA-2026-123 documenta el delta exacto, sin archivos no autorizados ni permisos ambiguos; el gate completo sigue fallando por conciliaciones históricas de versiones ajenas al delta (bun.lock, archivos CRM, formularios, rutas y otros). No se cambiaron sus hashes ni aprobaciones para ocultar el fallo.
- Inventario de rutas: faltan las rutas preexistentes `src/routes/api/public/signed.$.ts` y `src/routes/taxi_.seguimiento.$token.tsx`. No se añadieron rutas en este lote.
- No se acreditó una nueva visita real en el monitor publicado: preview/robots están excluidos por la regla de medición. La atribución se probó con tests concretos y la proyección sí se comprobó mediante navegación autenticada y lectura posterior.
- No se verificó la lectura de estadísticas como administrador: la cuenta disponible no tiene ese rol. No se alteraron permisos para probarla.
- No se envió ningún expediente, reserva, solicitud de taxi ni pago. Recepción humana y Safari/iPhone físico permanecen pendientes; no se publicaron cambios.

## Demo reproducible sin envío
1. Entrar como viajero en `/oriente-maya/valladolid/restaurantes/copalli-cafe`.
2. Abrir `/cuenta/mi-viaje?vista=concierge` y revisar «Fichas consultadas (no seleccionadas ni reservadas)».
3. Entrar con la misma cuenta en otro dispositivo y abrir la revisión; Copalli debe recuperarse sin agregarlo al viaje.
4. Cambiar de cuenta o cerrar sesión; no debe aparecer la memoria de la cuenta anterior.
5. Sólo un administrador abre `/cms/visitor-intel` para estadísticas reales. No pulsar enviar para esta prueba.

## Reversibilidad
Restaurar los archivos del lote desde el commit anterior; la proyección existente admite resúmenes antiguos porque `exploredEntities` es opcional con valor vacío al leer. No hay cambio de esquema ni eventos históricos reescritos.