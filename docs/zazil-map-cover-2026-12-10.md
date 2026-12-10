# Landing Zazil Tunich · mapa y portada · 2026-12-10

## Alcance autorizado

PCA-2026-132. Corregir dos regresiones visibles en `/l/landing-business-zazil-tunich`: el bloque «Dónde está» mostraba una fotografía en lugar del mapa y la portada recortaba la imagen en celular. La sustitución de medios conceptuales había reemplazado también el medio territorial; no fue una decisión de diseño.

## Qué se modificó

- `SeoLandingSurface`: cuando el bloque territorial tiene coordenadas, presenta siempre el `StaticMap` oficial con su pin; una foto editorial ya no puede sustituir el mapa. La portada usa `object-contain` y altura natural en móvil para mostrar la fotografía completa.
- `seo-landing-surface-vm`: entrega las coordenadas editoriales al mismo renderizador usado por Studio, vista previa y ruta pública.
- Contenido de la composición `landing-business-zazil-tunich`: sólo `latitude = 20.8415917219258` y `longitude = -88.0109170846558`, copiados de la ubicación principal CMS de la empresa `zazil-tunich`. Se guardó y publicó por el flujo editorial con la cuenta administradora; revisión `acf824e6-6f3f-4849-97b2-001ba2605a2f`.
- Prueba `scripts/seo-landing-territory.test.ts`: fija las coordenadas reales y el comportamiento fail-closed cuando no existen.

## Qué se preservó

Plantilla, orden de secciones, textos, dirección, distancias editoriales existentes, fotografías, ofertas, navegación, header/footer, Alux, Mi Viaje, SEO, permisos y demás landings. La otra composición publicada con mapa (`biz-zazil-tunich`) no tiene coordenadas ni medio y conserva su fallback. No se cambiaron otras familias de páginas ni otros mapas.

## Verificación

- 9 pruebas PASS: 2 nuevas de territorio y 7 existentes de acciones.
- Navegador, vista previa pública local, 390/430/834/1440: mapa real cargado (1280×960 de origen), pin y coordenadas `20.8416, -88.0109`; portada completa (`object-fit: contain`, original 1600×1200); las siete regiones existentes permanecen; cero desbordes y cero errores de ejecución.
- Compilación automática: `build OK` a las 13:23 UTC.
- Constructor, preview interno y `/l/$slug` comparten `CompositionRenderer` → `buildSeoLandingSurfaceVM` → `SeoLandingSurface`; no se creó una superficie paralela.
- Inventario de gobernanza regenerado. Controles de proyecciones, grafo e integridad PASS. El gate global de autorizaciones sigue bloqueado por revisiones históricas pendientes, incluidas las dos de esta superficie y otras ajenas al delta; no se reconciliaron sin autorización específica.

## Pendiente

Publicar la aplicación para llevar la corrección de código al dominio. La revisión de contenido ya está publicada. La comprobación se hizo en Chromium, no en el iPhone físico del Founder. No se afirma Preservation Gate global mientras el control histórico sigue bloqueado.
