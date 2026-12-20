# Proposal

## Why

Los taburetes y sofás de F4T Pub son decorativos: los participantes solo pueden caminar por el suelo. Poder sentarse hará que la sala funcione como un lugar de reunión, con grupos en los sofás y personas junto a la barra mientras conversan o ven la televisión.

## What Changes

- Habilitar ocho plazas en los muebles existentes: cuatro taburetes y dos plazas en cada uno de los dos sofás. Es la distribución inicial propuesta, sin ampliar el escenario.
- Permitir elegir una plaza con ratón, pantalla táctil o teclado, acercarse y sentarse; mostrar qué plazas están ocupadas y ofrecer la acción «Levantarse».
- Compartir la postura y ocupación entre participantes, impedir ocupaciones dobles y liberar plazas cuando alguien se levanta o abandona la sesión.
- Dibujar una postura sentada que conserve el aspecto del avatar, su nombre y sus globos de conversación.
- Mantener los asientos como estado temporal de la sesión, independiente del aspecto guardado.

## Capabilities

### New Capabilities

- `room-seating`: selección y ocupación exclusiva de asientos, postura sentada, levantarse y sincronización del estado en la sala.

### Modified Capabilities

Ninguna. Actualmente no hay capacidades publicadas en `openspec/specs/`. La especificación previa de personalización en `specs/001-avatar-appearance/` se conserva como referencia de compatibilidad.

## Impact

- `app.js`: interacción con muebles, movimiento, etiquetas, posición remota e integración con el estado de asientos.
- `avatar.js`: postura sentada compatible con el catálogo de aspecto existente.
- Nuevo módulo `seating.js`: catálogo de plazas y coordinación mediante el puente `F4T` existente; autoridad del participante `OWNER`, siguiendo el precedente de la jukebox.
- `index.html`, `bar/index.html`, `chat-v4/index.html` y `style.css`: controles accesibles y adaptables al iframe.
- Pruebas multijugador y visuales específicas; actualización de README y TODO al implementar.
- Sin backend, nuevas dependencias, cambios en el almacenamiento del aspecto ni cambios incompatibles en los mensajes existentes. Los nuevos mensajes de asientos serán ignorados por versiones anteriores; para participar en esta función todos deberán cargar la nueva versión.
