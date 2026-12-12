# Landing Premium · acabado móvil localizado

## Alcance y autoridad

Founder 2026-12-12 05:14 UTC autoriza el ajuste propuesto, PCA-2026-135. Familia `premium-seo-landing`; ruta `/l/landing-business-zazil-tunich`; CMS `page_compositions`; contrato `seo-landing-template`; adaptador `buildSeoLandingSurfaceVM`; autoridad `SeoLandingSurface`. Studio, preview y ruta pública usan `CompositionRenderer` y la misma autoridad. Se conserva el preset existente, sin insertar otra composición ni guardar datos.

## Delta

- «Ver experiencias» desplaza a la sección existente de experiencias de la empresa dentro de la landing. Sólo se promueve cuando la entidad es una empresa, su acción editorial es «Ver ficha completa» y existen experiencias enlazadas. Acciones personalizadas y otras familias permanecen intactas.
- El enlace original «Ver ficha completa» se conserva debajo, sin cambiar su dirección; Mi Viaje y Guardar permanecen.
- Logo real opcional reutiliza `BusinessLogo`, próximo al borde inferior de la foto sólo en celular; fotografía completa, sin recorte ni textos encima. Marca global y encabezado intactos.
- Las cuatro señales existentes se presentan completas en dos columnas en celular, sin desplazamiento lateral ni logos de premios inventados. Texto y estado de verificación CMS intactos.
- Menos espacio entre portada e identidad en celular. Cuerpo, mapa, Alux, galería, fotografías, horarios, contenido y orden editorial invariantes.

## Comprobación

Baseline y recorrido posterior de las ocho regiones en 1440/834/430/390, capturas de cada región y archivos comparables en `/tmp/browser/zazil-mobile-polish`. Botón principal desplaza a «Experiencias destacadas» en los cuatro tamaños; enlace a ficha sigue presente, sin desbordes. Textos, enlaces y medios del cuerpo idénticos antes/después. Ver más/menos abre y cierra en cuatro tamaños. No se publica ni se guardan datos. Pruebas de acciones y territorio: 13 PASS; contratos de landing con el comando propio `test:r1:cl`: 35 PASS. ESLint localizado PASS, compilación automática OK.

## Límites

No se autentica ni guarda una composición del Studio en esta entrega; paridad acreditada por la cadena compartida, no por una nueva sesión editorial. No se realiza reserva, compra ni se envía mensaje a Alux. Dispositivo físico y aceptación visual Founder pendientes. Founder 05:22 UTC autorizó reconocer sólo esta versión mediante dos adendas exactas de PCA-2026-063 y cierre de PCA-2026-134, sin futuras revisiones ni cambios de página. AGENTS.md ya excede su presupuesto: no se añade regla ni se condensan instrucciones ajenas.

Reconocimiento documental 05:22 UTC: inventario regenerado y control global de Governance PASS tras las adendas; 13 pruebas de acciones/territorio PASS y compilación OK. Route Inventory conserva los pendientes por `api/public/signed.$.ts` y `taxi_.seguimiento.$token.tsx`, anteriores y no modificados; no se declara PASS de ese control.

Rollback: restaurar exclusivamente los dos archivos de autoridad y la prueba a la revisión previa de esta entrega, sin tocar CMS ni publicación.