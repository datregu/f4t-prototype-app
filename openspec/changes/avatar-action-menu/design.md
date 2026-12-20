# Design

## Context

Ver `proposal.md` y `specs/avatar-actions/spec.md`. F4T Pub v0.12 es una aplicación estática con tres entradas HTML. `app.js` mantiene el avatar local, los remotos, movimiento y etiquetas en un mundo de 1200 × 850. Actualmente un `pointerdown` en el canvas ordena caminar; no hay interacción específica con el cuerpo del avatar. Los controles DOM de los asientos están sobre el canvas y las etiquetas tienen `pointer-events: none`, excepto algunos globos en móvil.

`avatar.js` dibuja el mismo aspecto en la sala y el editor, con una postura temporal sentada. `seating.js` confirma ocupación y liberación mediante OWNER; `moveAfterStanding` conserva una intención pendiente hasta poder caminar. `fullscreen.js` recibe Escape, por lo que habrá que coordinar el cierre del nuevo menú. El puente F4T valida origen y participantes y ofrece mensajes fiables; los estados individuales no requieren la autoridad del OWNER.

`add-seating` sigue activo con la prueba real pendiente. Su especificación se ha leído como contrato de compatibilidad; no se modifica en este cambio.

## Goals / Non-Goals

**Goals:**
- Un único menú asociado al propio avatar, accesible con los tres métodos de entrada y con geometría independiente del tamaño del canvas.
- Acciones temporales separadas de cosméticos, asientos y medios.
- Sincronización de estado individual verificable con reloj y transporte inyectables.

**Non-Goals:**
- Nuevos gestos, menú de participantes ajenos, persistencia de estados, audio de gestos, detección automática de ausencia o reubicación del editor de aspecto.
- Elección de OWNER, rediseño de asientos o sincronización exacta de fases de animación entre navegadores.

## Decisions

### 1. Activador DOM sobre el avatar y menú dentro de la raíz de la app

Añadir un botón transparente enfocable sobre el cuerpo del avatar local, con nombre «Acciones de mi avatar», `aria-expanded` y `aria-controls`. Se posicionará por fotograma desde las mismas coordenadas finales que usa el dibujo, incluyendo anclajes sentados. Su zona activa tendrá un mínimo de 24 × 24 píxeles de pantalla y se ampliará hacia el suelo hasta 44 × 44 cuando haya espacio, sin tapar nombres ni controles ajenos. El centro seguirá al avatar al caminar, redimensionar y entrar en fullscreen.

El activador tendrá prioridad sobre el control del asiento que está ocupando el avatar, pero los controles explícitos de levantarse, reinicio y chat conservarán prioridad. Consumir sus eventos de puntero para que no lleguen a la orden de caminar. Abrir el menú detendrá las teclas mantenidas, el destino y un acercamiento no confirmado, sin liberar un asiento ni solicitar otro. El menú no cambiará la ocupación durante una operación pendiente.

Usar un panel no modal con tres botones normales, icono visible y nombre accesible, bajo `#pub-app` y fuera de la capa de etiquetas con overflow. Evita recortes y sigue incluido en fullscreen. Un diseño compacto horizontal puede mostrar los nombres en cada botón; no depender solo de un tooltip. Bailar y Ausente expondrán `aria-pressed` y texto de estado, conservando el número de tres acciones.

Al abrir, enfocar la primera acción; Tab/Shift+Tab recorrerán los botones sin activar movimiento. Escape cerrará y devolverá foco al activador. Una pulsación exterior cerrará sin consumir una interacción válida de suelo o control. Elegir una acción cerrará también. Cerrar al abrir el editor, minimizar la app o cambiar la identidad local. `fullscreen.js` dará prioridad al menú abierto, como ya ocurre con el diálogo de aspecto.

Posicionar el panel respecto al cuerpo con `getBoundingClientRect`, limitando sus bordes a la intersección visible de la raíz y el viewport. Recalcular en resize, scroll, fullscreen y mientras el avatar se mueve. Alternativa descartada: detectar solo un clic dentro del canvas, porque no aporta un objetivo de teclado y complica la prioridad sobre los asientos DOM.

### 2. Modelo temporal en avatar-actions.js

Crear un módulo aislado con estado por participante: baile, ausencia, revisión, instancia y saludo activo con vencimiento local. Inyectar reloj y transporte para pruebas. No añadir campos al esquema `appearance`, a sus códigos portables ni a almacenamiento.

Decisiones iniciales de comportamiento:
- Saludar dura tres segundos y admite como máximo una activación por segundo. Repetir después del límite reinicia el temporizador. Saludar mientras se baila superpone el brazo de saludo; al terminar sigue el baile si no se detuvo.
- El baile cambia solo el dibujo, no posición, dirección ni velocidad. Se cancela con una orden válida de caminar, reinicio de posición o selección de asiento, antes de enviar el estado de movimiento. Abrir el menú o escribir en el chat no detiene el baile.
- Bailar sentado propone levantarse primero. Reutilizar la intención pendiente de liberación de `seating.js` sin crear otra vía de ocupación. Iniciar el baile solo tras una liberación confirmada y estando de pie; cancelar la intención si el usuario la sustituye, abre el editor mientras espera, cambia de ID o pierde la coordinación del asiento. Un timeout de asientos no equivale a permiso para bailar.
- Ausente es una elección manual independiente: no se quita al caminar, saludar o bailar. No silencia la voz ni modifica volumen, reproducción, cámara o permisos de F4T.
- Una recarga o nueva identidad empieza con baile y ausencia desactivados. Al abandonar la sesión se elimina el estado remoto asociado.

Alternativa descartada: usar la apariencia para guardar el estado, porque saludo, baile y ausencia describen la sesión y no el aspecto. No se implementa una detección de actividad para cambiar Ausente.

### 3. Estado individual enviado por su propio participante

Usar el sobre existente `{app:'el-salon', version:1}` con `AVATAR_ACTION_HELLO` y `AVATAR_ACTION_STATE`. Cada instancia local tendrá un identificador nuevo y revisión creciente. El estado contiene exclusivamente `dancing`, `away` y, al activar un saludo, un evento de saludo con ID único y duración fija de tres segundos.

Aceptar mensajes solo de un remitente conocido, asociando el estado a `from`, nunca a una identidad enviada en el contenido. Validar esquema, tamaño acotado, booleanos, revisión entera, identificador de instancia y evento de saludo. Rechazar revisiones antiguas y no reiniciar eventos duplicados. Aplicar también al receptor el límite de un saludo por segundo.

Para entrada, recarga y cambio de instancia, el saludo de protocolo llevará un nonce. El emisor responderá con sus flags vigentes, instancia, revisión y nonce, sin evento de saludo. Solo una respuesta correlacionada permitirá establecer o sustituir una instancia remota; un mensaje de instancia desconocida pedirá sincronización sin reemplazar directamente el estado. Los eventos en tránsito se procesarán después de establecer la instancia y solo si su revisión sigue vigente; no se reproducirá un historial de saludos.

En una instancia ya establecida, un snapshot de revisión igual podrá confirmar sincronización, pero no sustituir flags distintos ni reiniciar el saludo. La ausencia de evento en un estado posterior no corta un saludo vigente: su timer local lo termina. La salida limpia registros y nonces. Un nuevo `HELLO` del protocolo existente provoca intercambio de flags para las nuevas incorporaciones; añadir reintento acotado de saludo si aún no llegó el roster completo.

No se emiten mensajes por fotograma. Publicar en cambios de acción, fin automático del baile e intercambio de sincronización; agrupar los cambios derivados de una misma intención. El movimiento se sigue sincronizando por POSITION. Los receptores detendrán visualmente un baile al recibir movimiento válido o asiento confirmado, evitando que un mensaje retrasado lo superponga a esas posturas.

Alternativa descartada: pedir aprobación al OWNER para cada gesto. No hay un recurso compartido que arbitrar; usar `from` permite que los participantes presentes sigan expresándose si sale el OWNER, conservando las restricciones actuales de asientos.

### 4. Composición visual sin afectar otros sistemas

Extender `PubAvatar.draw` con un descriptor temporal de acciones separado del aspecto. Dibujar el brazo de saludo para las cuatro direcciones y sentado; el baile usará brazos y desplazamientos visuales pequeños alrededor del anclaje, sin modificar coordenadas de la simulación. El activador incluirá esa oscilación para no perder la zona pulsable.

Añadir el indicador 💤 junto a la etiqueta, con descripción accesible. Evitar que sustituya el nombre de F4T, o que los indicadores oculten globos o intercepten clics de muebles. Mantener el editor con su previsualización actual y sin gestos compartidos.

Respetar `prefers-reduced-motion` por navegador, incluso cuando cambie en ejecución: sustituir saludo y baile por símbolos estáticos durante el mismo intervalo lógico. No introducir destellos ni reproducción de sonido. Elegir duración desde el reloj local de recepción; la diferencia de latencia entre usuarios es aceptable para un gesto social breve.

## Risks / Trade-offs

- [Activador sobre un asiento] → Prioridad de eventos explícita y pruebas de clic/toque sentado sin liberar ni volver a solicitar plaza.
- [Pantallas estrechas y bordes] → Panel fuera de capas recortadas, límites del viewport y pruebas en los cuatro bordes con nombres y globos visibles.
- [Liberación pendiente al pedir baile] → Una intención cancelable reutiliza el flujo de asientos; ni timeouts ni mensajes tardíos arrancan un baile cancelado.
- [Repeticiones o reinicios remotos] → Instancias, revisiones y handshake correlacionado; tests con duplicados y entrega retrasada.
- [Versiones mixtas] → Clientes anteriores conservan sus funciones e ignoran las acciones nuevas; todos deben actualizar para verlas.
- [TODO más amplio] → Documentar Saludar, Bailar y Ausente como implementados cuando corresponda, manteniendo pendientes Aplaudir y Quiero hablar.

## Migration Plan

No hay migración de datos. En implementación, cargar el módulo antes de `app.js` en las tres entradas y actualizar de forma uniforme las versiones de recursos. Ejecutar modelo, navegador y regresión antes de preparar la publicación. Publicar y archivar son acciones posteriores a la revisión del cambio; la propuesta no modifica código ni despliega. La reversión restaura los recursos anteriores sin limpiar datos persistidos.
