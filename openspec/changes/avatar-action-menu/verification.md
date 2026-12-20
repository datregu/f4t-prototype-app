# Verificación de avatar-action-menu

Implementación local de F4T Pub v0.13, revisada el 20 de diciembre de 2026. El usuario ha solicitado publicar v0.13 en GitHub Pages para probarla en la sala real. No se ha archivado.

## Resultado automático

Las diez suites indicadas abajo pasan. Los navegadores usan Chromium (`/usr/bin/chromium`) y Playwright instalado en `/tmp/f4t-browser-check/node_modules`. En este entorno Chromium se ejecuta fuera del sandbox de comandos.

| Prueba | Resultado y cobertura |
| --- | --- |
| `node tests/avatar-actions-model.cjs` | Duración de tres segundos, límite de un segundo, estados independientes, validación, revisiones, duplicados, entrada tardía sin saludos pasados, recarga, cambio de ID, salida y reintentos acotados. |
| `node tests/avatar-model.cjs` | Catálogo, esquema y almacenamiento cosmético compatibles. |
| `node tests/seating-model.cjs` | Ocupación exclusiva, autoridad, confirmaciones, timeout y ciclo de vida de asientos. |
| `tests/avatar-actions.cjs` | Tres contextos independientes: menú propio de tres acciones, ratón, tacto y teclado, postura sentada, ausencia manual, saludos, baile, recarga, revisiones antiguas y salida del OWNER. |
| `tests/avatar-actions-render.cjs` | Comprobación por píxeles de mano visible junto al pelo en las cuatro direcciones; saludo sentado, baile y movimiento reducido sin oscilación. |
| `tests/appearance.cjs` | Regresión del editor, persistencia, aspecto remoto, códigos portables, errores y Escape. |
| `tests/seating.cjs` | Regresión de ocho plazas, aproximación, levantarse, concurrencia, chat, móvil y mensajes retrasados. |
| `tests/multiplayer.cjs` | Regresión de movimiento, 14 avatares, nombres, chat, límites, reinicio y salidas. |
| `tests/jukebox.cjs` | Reproducción, controles y sonido local; saludar, bailar y ponerse ausente conservan el reproductor y el avance del vídeo. |
| `tests/fullscreen.cjs` | Regresión de fullscreen, permisos, redimensionado, móvil, minimizado y scroll. |

Para cada prueba de navegador: `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/<nombre>.cjs`. Para multijugador, añadir `APP_ENTRY=bar/index.html`.

Además pasan la sintaxis de `app.js`, `avatar-actions.js`, `avatar.js` y `fullscreen.js`, `openspec validate avatar-action-menu --strict` y la comprobación de IDs únicos y nueve recursos versionados uniformemente a v13 en las tres entradas HTML.

## Casos de integración revisados

- El menú se abre sobre el propio avatar sin activar el asiento situado debajo. No aparece sobre otro participante. Cambiar aspecto continúa en la barra y no forma parte del menú.
- Bailar sentado espera la liberación confirmada. Una respuesta retrasada, un timeout o abrir el editor durante la espera no arrancan un baile cancelado.
- Caminar, reiniciar posición o elegir una plaza detiene el baile. Ausente permanece hasta quitarlo expresamente.
- Escape cierra el menú y conserva fullscreen. El foco vuelve al activador y permite volver a caminar con teclado.
- El panel permanece dentro del iframe en móvil, al redimensionar, al hacer scroll y en los cuatro bordes transitables. La zona de clic no oscila al bailar; los controles táctiles se apartan si tapan el activador.
- Un participante nuevo recibe baile y ausencia; no se reproduce un historial de saludos. Recargar crea una instancia nueva sin estados previos. Bailar de pie y usar Ausente siguen disponibles sin OWNER.
- El modo de movimiento reducido cambia también durante la ejecución, usando indicadores estáticos con la misma duración lógica.

## Capturas

- [Menú en escritorio](assets/menu-desktop.png).
- [Menú en móvil](assets/menu-mobile.png).
- [Indicadores de movimiento reducido](assets/reduced-motion.png).
- [Gestos en cuatro orientaciones y postura sentada](assets/catalog.png).

Las pruebas usan un padre Free4Talk simulado, perfiles ficticios y un reproductor YouTube de prueba. La inspección visual motivó que la mano del saludo se dibuje por delante del pelo; la comprobación por píxeles cubre ese caso.

## Comprobación real posterior a publicar

Pendiente: no se ha probado v0.13 con usuarios reales en Free4Talk. La publicación para realizar esa comprobación está solicitada por el usuario.

1. Abrir la nueva versión con dos usuarios en la misma sesión de la app.
2. Abrir el menú del propio avatar de pie y sentado, con clic y con tacto o teclado.
3. Comprobar Saludar, Bailar y Ausente en ambas vistas; caminar y sentarse para terminar el baile.
4. Probar Bailar desde un taburete, editar el aspecto, conversar y mantener un vídeo en reproducción.
5. Incorporar o recargar un participante y comprobar estados vigentes sin repetir saludos pasados.
6. Probar Escape, iframe estrecho y salida del OWNER; registrar navegador y resultado antes de archivar.
