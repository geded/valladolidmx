# Aviso de actualización sin estado detenido · 2026-12-12

## Alcance autorizado

PCA-2026-137. Corregir únicamente el aviso global «Nueva versión disponible» que podía quedar permanentemente en «Actualizando…». No se modificaron la landing, contenidos, datos, permisos, publicación ni el mecanismo oficial de activación y recarga.

## Regla revisada en toda la aplicación

Cuando la aplicación ya está actualizada, el aviso debe desaparecer; si una activación no puede continuar, la acción debe volver a estar disponible.

- `src/components/discovery/UpdateBanner.tsx`: única interfaz encontrada para actualizar la versión de la aplicación. Antes activaba el progreso sin leer el resultado; corregida.
- `src/routes/__root.tsx`: monta ese mismo aviso global y solicita comprobaciones al recuperar visibilidad. Conservado.
- `src/pwa/register-sw.ts`: detecta la versión, informa si existe un worker pendiente, activa la actualización y recarga de forma controlada. Devolvía correctamente `false` cuando no había nada que activar; conservado.
- `src/pwa/unsaved-work.ts`: protege los borradores antes de recargar y difiere la activación automática cuando hace falta. Conservado.
- `public/pwa-skipwaiting.js`: receptor oficial de la activación en el worker. Conservado.
- No hay otra pantalla, tarea programada ni función de base de datos que presente o complete este aviso. Otros textos «Actualizando…» localizados en caja y CMS pertenecen a recargar datos operativos, no a actualizar la versión de la aplicación.

## Corrección

- Si `applyPendingUpdate()` confirma que no había una versión pendiente, el aviso se cierra y restablece su estado.
- Cuando llega `pwa:update-applied`, el aviso se cierra porque ya cumplió su finalidad; la recarga sigue gobernada por el ciclo oficial.
- Un error de activación o 12 segundos sin la recarga controlada reactivan «Actualizar ahora» para permitir reintentar.
- Una nueva señal de versión disponible restablece un intento anterior detenido.

## Verificación

- 7 pruebas nuevas del estado del aviso: versión al día, activación aceptada, versión aplicada, fallo/reintento y nueva versión después de un intento detenido.
- 24 pruebas PWA existentes: versión publicada, copia anterior, recuperación de fotos y apertura instalada. Total: 31 PASS.
- ESLint localizado sin errores ni advertencias; `git diff --check` PASS.
- Navegador real sobre `/l/landing-business-zazil-tunich`, 390 × 844: aviso visible al recibir la señal; se cierra tras pulsar cuando no hay actualización pendiente; vuelve a aparecer con otra señal y se cierra al aplicarse. Sin errores de ejecución.

## Preservación y pendientes

La landing, sus fotografías, degradado, acciones, Alux, Mi Viaje y demás superficies no fueron modificados. Tampoco cambiaron datos. Founder autorizó a las 12:21 UTC reconocer únicamente esta corrección; la adenda exacta de PCA-2026-059 registra su huella actual sin permitir cambios futuros. Compilación, sincronización documental, integridad de inventario y autorización de producto PASS. La corrección está en la vista previa del código, pero la comprobación del ciclo completo con worker instalado requiere publicar y probar en el iPhone físico; no se publicó en esta entrega.
