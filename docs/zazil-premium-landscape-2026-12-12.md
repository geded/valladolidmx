# Landing Premium · composición en teléfono horizontal

## Alcance y autoridad

Founder 2026-12-12 05:36 UTC autoriza dejar más Premium la landing después de señalar que Safari horizontal con «Versión de PC» no mostraba el degradado. PCA-2026-136. Familia `premium-seo-landing`; ruta `/l/landing-business-zazil-tunich`; CMS `page_compositions`; autoridad compartida `SeoLandingSurface`. Studio, preview interna y ruta pública consumen `CompositionRenderer`; no se crea otra plantilla ni se guardan datos.

## Delta

- La composición editorial 42/58 y su degradado existentes se activan también con orientación horizontal y al menos 740 px de ancho. Comprende Safari con viewport de 980 px y teléfonos horizontales de 844 px.
- La fotografía conserva `object-contain`, su URL, texto alternativo, prioridad de carga y dimensiones; no se recorta.
- La vista vertical de 390/430 px y la tableta vertical de 834 px conservan foto arriba, identidad debajo y degradado oculto.
- Se compacta ligeramente el espacio interno de la identidad sólo en horizontal; no cambian tipografía global, colores, logo, encabezado, textos, acciones ni secciones.

## Preservación

Contenido CMS, orden editorial, «Ver experiencias», «Ver ficha completa», Mi Viaje, Guardar, señales de confianza, experiencias, información de visita, mapa, Alux, galería y enlaces permanecen en la misma autoridad. Sin datos, publicación, logos inventados, cambios en otras familias ni reconstrucción.

## Comprobación

Baseline y recorrido posterior en 1440x1000, 980x430, 844x390, 834x1112, 430x932 y 390x844. En los tres tamaños anchos el degradado está visible y la foto queda a la derecha del título; en los tres verticales el degradado permanece oculto y la foto completa arriba. Las ocho regiones fueron capturadas por tamaño en `/tmp/browser/zazil-landscape-premium`; logo y foto esperados hasta carga completa. Sin desbordes ni errores de ejecución o consola.

«Ver experiencias» desplaza a «Experiencias destacadas» en los seis tamaños; «Ver ficha completa» conserva su enlace y Mi Viaje está visible. «Ver más / Ver menos» abre y cierra en los seis tamaños. Pruebas: 13 de acciones/territorio y 35 de contratos de landing, 48 PASS. ESLint localizado PASS y compilación automática OK.

Governance: PCA-2026-135 consumido tras su entrega; PCA-2026-136 autoriza este delta. Adenda exacta `MOBILE-PREMIUM-003` encadena la revisión previamente reconocida con la actual, sin aceptar futuras revisiones. Inventario regenerado en la misma entrega.

## Límites y rollback

No se autenticó el Studio ni se guardó una composición; la paridad se acredita por la cadena compartida `CompositionRenderer` ya existente. No se realizaron reservas, compras, envíos a Alux, cambios de datos ni publicación. Falta aceptación visual en el teléfono físico. Route Inventory conserva los dos pendientes previos `api/public/signed.$.ts` y `taxi_.seguimiento.$token.tsx`, ajenos a este delta.

Rollback: restaurar exclusivamente `SeoLandingSurface.tsx` y su regla local a la revisión anterior, junto con su adenda exacta; no tocar CMS, datos ni publicación.
