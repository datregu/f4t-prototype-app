# Verificación · UC-001

Versión de la app: **v0.11**. Esquema de apariencia: **1**.

## Trazabilidad de aceptación

| Criterio | Evidencia | Resultado |
| --- | --- | --- |
| AC01 · Abrir/cerrar en iframe sin formularios | `tests/appearance.cjs`: diálogo dentro del iframe de prueba, botones y Escape | Correcto |
| AC02 · Catálogo y representación | `tests/avatar-model.cjs`, controles del editor y revisión visual del catálogo | Correcto |
| AC03 · Borrador y cancelación | `tests/appearance.cjs`: cambiar, cancelar y comprobar aspecto y almacenamiento anteriores | Correcto |
| AC04 · Dibujo compartido | `PubAvatar.draw` en sala y vista previa; catálogo con las cuatro direcciones y animación | Correcto |
| AC05 · Guardar sin interrupciones | `tests/appearance.cjs`: posición estable y teclado detenido; `tests/jukebox.cjs`: mismo reproductor, tiempo y sonido al guardar | Correcto |
| AC06 · Persistencia local sin identidad | Recarga en navegador aislado y comprobación del contenido guardado | Correcto |
| AC07 · Errores de almacenamiento | Datos corruptos, versiones incompatibles y escritura bloqueada; aspecto aplicado en memoria y exportable | Correcto |
| AC08 · Código portable | Ida y vuelta entre dos navegadores, formato inválido, tamaño límite y copia manual cuando falla el portapapeles | Correcto |
| AC09 · Aspecto remoto y nuevas entradas | Tres contextos de navegador aislados; mensajes y comprobación de píxeles del avatar remoto | Correcto |
| AC10 · Datos remotos inválidos | Aspecto inválido y remitente ajeno a la sesión ignorados | Correcto |
| AC11 · Teclado, móvil y fullscreen | Diálogo dentro de 390 × 844; Escape cierra el editor antes que la vista del pub | Correcto |
| AC12 · ID temporal y recarga | Cambio del ID proporcionado por F4T y recarga sin perder el diseño | Correcto |

## Comprobaciones ejecutadas

- `node tests/avatar-model.cjs`
- `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/appearance.cjs`
- `APP_ENTRY=bar/index.html NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/multiplayer.cjs`
- `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/jukebox.cjs`
- `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/fullscreen.cjs`
- Sintaxis de `avatar.js`, `appearance.js`, `app.js` y `fullscreen.js` con `node --check`.

Las pruebas de integración simulan el padre de Free4Talk, usan sus orígenes y restricciones de iframe y no acceden a salas ni cuentas reales. La comprobación de apariencia emplea almacenamiento separado para cada participante, en lugar de compartir un único navegador.

## Revisión visual

El catálogo muestra corto, largo y cresta; camiseta básica, rayas y neón; vestido gótico; zapatillas, gafas y vello facial, vistos de frente, espalda y perfiles.

![Catálogo en las cuatro direcciones](assets/catalog.png)

- [Editor en escritorio](assets/editor-desktop.png)
- [Editor en móvil](assets/editor-mobile.png)

## Límites de la entrega

La persistencia depende del almacenamiento del navegador. La app muestra un aviso y ofrece exportación cuando no puede guardar. El código portable contiene sólo opciones visuales. La prueba final con participantes reales dentro de una sala de F4T corresponde al uso del prototipo publicado.
