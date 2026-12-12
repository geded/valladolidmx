# Zazil Tunich · presentación Premium con datos reales

## Alcance autorizado

Founder 2026-12-12 04:35 UTC: adaptar la forma de la referencia Premium con los datos actuales, conservar el logo real y no perder funciones. Ampliación 04:40 UTC: revisar la versión móvil anterior. PCA-2026-134 delimita sólo `SeoLandingSurface`; no se crean rutas, modelos ni renderizadores. Las autorizaciones 132/133 quedan consumidas, sus historiales no se borran; una adenda exacta reconoce esta revisión en PCA-2026-063.

## Delta

- Portada integrada con transición suave sólo en escritorio; fotografía completa en móvil, título más protagonista y acciones con tokens oficiales.
- Franja de confianza sin tarjeta exterior, iconos ligeramente mayores y columnas editoriales sin divisores verticales. Orden CMS intacto.
- Experiencia principal con encuadre 5:4 y contraste semántico; textos, etiquetas y enlaces exactos.
- Alux se renderiza una sola vez bajo el cuerpo, con su mascota canónica completa y el mismo callback contextual.
- Header, logos, contratos, textos, fotos, horarios, coordenadas, mapa, galería, permisos, Mi Viaje, Guardar y analítica no se sustituyen. No hay escrituras CMS ni publicación.

## Autoridad y móvil

19.46 y PCA-2026-050/051 acreditan la familia y paridad; `CompositionRenderer` usa `buildSeoLandingSurfaceVM → SeoLandingSurface`. La ruta pública `/l/landing-business-zazil-tunich` y el lienzo del Studio consumen esa autoridad.

Se leyó FRV-02 bajo `docs/evidence/omxds-visual/rv0/founder-refs/` y la maqueta `/lovable/founder-zazil-premium-preview`. FRV-02 documenta una exploración histórica inmersiva; no equivale a permiso para importar sus datos o reconstruir la landing actual. La corrección posterior de fotografía completa se conserva en 390/430. La composición horizontal desktop se adapta a dos columnas tablet y una móvil, sin imponer cuatro columnas en teléfono.

## Evidencias y controles

- Antes/después completo en 1440/834/430/390: todas las fotografías cargadas, enlaces y medios editoriales exactos, texto visible equivalente, mapa y todas las secciones conservados; sin desbordes ni errores de página.
- Historia: Ver más abre, Ver menos cierra en cuatro tamaños.
- Studio con cuenta real Editor: landing seleccionada por id, portada y banda Alux dentro del iframe; sin guardar, aprobar ni publicar. El primer script buscó elementos fuera del iframe; se corrigió el script, no el editor.
- Alux: botón emite exactamente una señal `alux:open` con entidad Zazil Tunich y destino Valladolid. La apertura visible del panel conversacional no se confirmó; no se enviaron mensajes ni se cambió configuración.
- 44 pruebas de acciones/territorio y contratos de landing PASS; ESLint localizado PASS; compilación automática OK y Governance PASS.
- Route Inventory global falla por las rutas anteriores `api/public/signed.$.ts` y `taxi_.seguimiento.$token.tsx`; no se crearon ni modificaron en este delta. No se declara PASS global de ese control.
- Capturas y scripts en `/tmp/browser/zazil-preservation/`; capturas de fotos tomadas después de confirmar su carga.

## Reutilización y límites

El ajuste afecta la autoridad compartida de la familia `premium-seo-landing`, no otras familias. No se consultaron ni recorrieron todas las landings publicadas o cada idioma/estado sin medios. La paridad interna se acredita por la cadena compartida y el lienzo del editor; no se emitió un enlace de preview nuevo, pues generaría un snapshot.

Pendientes: aceptación visual Founder; publicación de aplicación y revisión física en teléfono; inventario global ajeno al delta. No se cambiaron datos reales. Rollback: restaurar exclusivamente `SeoLandingSurface` a sus bytes anteriores a PCA-2026-134, sin tocar CMS ni publicar automáticamente.
