# UC-002 · Verificación del estilo chibi

Implementación local de F4T Pub v0.14, 21 de diciembre de 2026. El usuario ha solicitado publicar v0.14 con los avatares chibi y las gafas de pasta para probarlos en la sala real. El cambio no se ha archivado.

## Resultado y compatibilidad

El renderer usa paths Bézier, elipses y formas redondeadas originales de F4T Pub. Se redibujan cuerpo, cabeza, ojos, pelo, ropa y accesorios; no se incorporan sprites, imágenes, logotipos o prendas del juego de referencia. Los archivos de arte son capturas generadas por las pruebas del propio renderer.

Se mantienen el esquema cosmético `version:1`, el almacenamiento `f4t-pub.avatar.v1`, los códigos `F4TPUB1:` y mensajes APPEARANCE. No hay migración ni escrituras adicionales al cargar datos anteriores. El nuevo dibujo no muta el objeto del avatar ni cambia el estado de asientos o acciones.

La zona pulsable se amplía al contorno de la cabeza y el suavizado se habilita en sala y editor. Las alturas de etiquetas, anclajes de asiento, coordenadas y tamaño lógico del escenario se conservan. La comprobación de piel remota toma una muestra de la mejilla libre de monturas, incluida la nueva opción de gafas de pasta.

## Pruebas automáticas

Resultado inicial de UC-002: once suites correctas. También pasan la validación estricta de OpenSpec y las comprobaciones de sintaxis y recursos.

Ejecutar desde la raíz del proyecto. Las pruebas de navegador requieren Playwright (`NODE_PATH=/tmp/f4t-browser-check/node_modules`) y Chromium (`/usr/bin/chromium`). En este entorno el navegador se ejecuta fuera del sandbox de comandos.

| Suite | Cobertura |
| --- | --- |
| `node tests/avatar-model.cjs` | Catálogo, esquema, carga/guardado, errores y códigos portables anteriores. |
| `node tests/avatar-actions-model.cjs` | Estado temporal de saludo, baile y ausencia y sincronización. |
| `node tests/seating-model.cjs` | Autoridad, exclusividad, mensajes tardíos y ciclo de vida de asientos. |
| `tests/avatar-style.cjs` | Cabeza más ancha que torso, curvas con suavizado, opciones visualmente distintas, cuatro direcciones, cinco poses, renderer sin mutaciones y datos anteriores sin migración. Genera catálogo y lámina de posturas. |
| `tests/avatar-actions-render.cjs` | Saludo visible junto al pelo en cuatro direcciones, postura sentada y movimiento reducido. |
| `tests/appearance.cjs` | Editor y vista previa, borrador, guardar/cancelar, datos guardados, importación/exportación, aspecto remoto y recarga con tres contextos. |
| `tests/seating.cjs` | Ocho plazas ocupadas, nombres y conversación, levantarse, concurrencia, móvil y mensajes retrasados. |
| `tests/avatar-actions.cjs` | Menú propio, tacto y teclado, baile desde asiento, cancelaciones, movimiento reducido, móvil, bordes y fullscreen. Espera al ajuste del iframe tras redimensionar antes de medir el objetivo táctil. |
| `tests/multiplayer.cjs` | Movimiento y chat, 14 participantes, límites y retorno al centro; usar `APP_ENTRY=bar/index.html`. |
| `tests/jukebox.cjs` | Reproducción, controles y sonido local al cambiar aspecto, sentarse y usar acciones. |
| `tests/fullscreen.cjs` | Fullscreen nativo, permisos del iframe, redimensionado, Escape, minimizado y scroll. |

Las suites de navegador se ejecutan con `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/<nombre>.cjs`. También se revisan sintaxis, rutas e IDs de las tres entradas, los nueve recursos uniformes a v14 y `openspec validate refresh-avatar-chibi-style --strict`.

## Capturas

- [Catálogo chibi](assets/catalog.png).
- [Cuatro direcciones y posturas](assets/poses.png).
- [Ocho plazas ocupadas](assets/room-desktop.png).
- [Sala en móvil](assets/room-mobile.png).
- [Editor de escritorio](assets/editor-desktop.png).
- [Editor móvil](assets/editor-mobile.png).

## Alcance de la comprobación

Los tests simulan el padre de Free4Talk, usan perfiles ficticios y un reproductor YouTube de prueba. Tras publicar, queda comprobar la nueva silueta y fluidez en una sesión real de F4T con dos usuarios, especialmente selección del propio avatar, pelo largo, vestido sentado y saludo. No se afirma que esa prueba real ya esté realizada.


## Ampliación: gafas de pasta

Añadida la opción `thick` («De pasta»), con montura negra gruesa, reflejo discreto y patillas de perfil. Se comprueba con `avatar-model.cjs`, `avatar-style.cjs` y `appearance.cjs`: validación, opciones distintas, códigos portables, guardado/recarga y representación remota en tres contextos. La muestra de piel se toma bajo las lentes para no confundir la montura con un cambio de tono. Las capturas del catálogo y editor se han actualizado.
