# Verificación de add-seating

Implementación local de F4T Pub v0.12, revisada el 20 de diciembre de 2026. La prueba real con dos usuarios en Free4Talk (tarea 4.3) está pendiente. El usuario ha solicitado disponer de los asientos en GitHub. Se prepara la publicación de v0.12 para realizar esa prueba en el contenedor real; el cambio sigue sin archivar.

## Comprobaciones automáticas

Ejecutar desde la raíz del proyecto. Las pruebas de navegador requieren Playwright en `/tmp/f4t-browser-check/node_modules` y Chromium en `/usr/bin/chromium`; en este entorno Chromium necesita ejecutarse fuera del sandbox de comandos.

| Comando | Cobertura |
| --- | --- |
| `node tests/seating-model.cjs` | Ocho plazas; exclusividad, concurrencia, idempotencia, autoridad, validación de snapshots, sincronización, timeout con reloj controlado, cancelación tardía, salidas y cambio de época. |
| `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/seating.cjs` | Tres contextos independientes; acercamiento y cancelación, controles de ratón/teclado/tacto, levantarse, reinicio de posición, anclaje real del dibujo, chat y aspecto sentado, POSITION retrasado, competición, recarga, respuestas retrasadas, ocho plazas ocupadas, móvil, fullscreen y salida del OWNER. |
| `node tests/avatar-model.cjs` | Catálogo, esquema y persistencia de cosméticos sin añadir estado de asiento. |
| `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/appearance.cjs` | Regresión del editor, almacenamiento, importación/exportación, ID temporal, aspecto remoto, móvil y Escape. |
| `APP_ENTRY=bar/index.html NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/multiplayer.cjs` | Regresión de movimiento, 14 avatares, nombres, chat, reinicio, límites y salida del OWNER. |
| `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/jukebox.cjs` | Regresión de reproducción compartida y sonido; sentarse/levantarse conserva el reproductor, el avance del vídeo y el sonido local. |
| `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/fullscreen.cjs` | Regresión de fullscreen nativo, permisos del iframe, redimensionado, scroll, minimizado y móvil. |
| `openspec validate add-seating --strict` | Integridad de los artefactos de planificación. |

También se comprueba la sintaxis de `app.js`, `avatar.js` y `seating.js` y que las tres entradas HTML apunten a los mismos ocho recursos locales con versión 12.

Las pruebas usan un padre F4T simulado, perfiles ficticios y, en jukebox, un reproductor de prueba. Verifican integración y protocolo sin reemplazar la comprobación en el contenedor real.

## Capturas revisadas

- [Ocho plazas ocupadas con nombres y conversación](assets/crowd.png).
- [Distribución en móvil](assets/crowd-mobile.png). Los globos de ocupantes se distribuyen debajo de los avatares en cuatro alturas; el texto largo admite desplazamiento dentro del globo.
- [Catálogo de postura sentada y opciones de aspecto](assets/catalog.png).

## Prueba manual pendiente: tarea 4.3

Con dos participantes reales dentro de la misma sesión de la app:

1. Ocupar un taburete y un sofá; comprobar postura, nombre y aspecto en ambas vistas.
2. Elegir simultáneamente una plaza libre y comprobar un único ocupante.
3. Conversar y editar el aspecto sin abandonar la plaza.
4. Reproducir un vídeo y levantarse mediante botón, teclado y clic en suelo.
5. Salir como ocupante y como OWNER; comprobar liberación y movimiento libre.

Registrar aquí el resultado y el entorno antes de marcar 4.3. La publicación para pruebas reales está solicitada por el usuario. El entorno de pruebas disponible no proporciona dos usuarios reales conectados a F4T.
