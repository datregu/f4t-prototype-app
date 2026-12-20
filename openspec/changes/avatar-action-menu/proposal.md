# Proposal

## Why

F4T Pub ya permite moverse, sentarse y personalizar el avatar, pero falta expresarse sin interrumpir la voz. Un menú sobre el propio avatar permitirá saludar, bailar e indicar ausencia de forma visible para quienes comparten la app.

## What Changes

- Abrir un menú contextual mediante clic o toque en el propio avatar, también sentado, con acceso equivalente por teclado.
- Incluir únicamente 👋 Saludar, 💃 Bailar y 💤 Ausente, con nombres accesibles y estado de las acciones conmutables.
- Saludar brevemente; activar o detener el baile, que termina al moverse o sentarse; activar o quitar Ausente de forma explícita.
- Sincronizar gestos y estado entre participantes sin alterar la voz, el vídeo, los cosméticos ni las plazas compartidas.
- Mantener el menú dentro del iframe, con cierre accesible y respeto a movimiento reducido.
- Cambiar aspecto queda fuera del menú. Su ubicación se resolverá en otro cambio; el acceso actual no se reubica en esta propuesta.

## Capabilities

### New Capabilities

- `avatar-actions`: acceso a acciones del propio avatar, comportamiento de los tres gestos/estados y representación compartida durante la sesión.

### Modified Capabilities

Ninguna. `openspec/specs/` no contiene capacidades publicadas. El cambio activo `add-seating` y la especificación previa de personalización se toman como contratos de compatibilidad; no se modifica su ocupación ni persistencia.

## Impact

- `app.js`: interacción con el avatar, movimiento, asiento, etiquetas y mensajes de sesión.
- `avatar.js`: representación de saludo y baile preservando la apariencia y postura.
- Nuevo módulo `avatar-actions.js`: estado temporal, validación de mensajes y sincronización entre pares.
- `index.html`, `bar/index.html`, `chat-v4/index.html`, `style.css` y ajuste de Escape en `fullscreen.js`: activador accesible y menú flotante.
- Pruebas del modelo y de navegador, regresión de asientos, aspecto, chat, jukebox y fullscreen; documentación de controles y avance parcial del TODO.
- Sin backend, permisos adicionales, cuentas ni dependencias nuevas. Los mensajes existentes conservan su formato; versiones anteriores ignorarán las nuevas acciones.
