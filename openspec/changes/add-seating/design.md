# Design

## Context

Ver `proposal.md` para la motivación y `specs/room-seating/spec.md` para el contrato observable.

El proyecto usa HTML, CSS y JavaScript estáticos. `app.js` dibuja un mundo de 1200 × 850 y limita el movimiento al rectángulo x=110..1090, y=344..790. Los taburetes están centrados en x=181, 307, 433 y 559, con cojines alrededor de y=283. Los sofás están en x=716..866 y x=927..1107, por encima del límite de movimiento. Ampliar ese límite permitiría caminar también por la barra y el mobiliario.

`avatar.js` dibuja el aspecto tanto en la sala como en el editor; el almacenamiento y los códigos portables contienen únicamente cosméticos. `app.js` mantiene posiciones y etiquetas, interpola posiciones remotas y filtra participantes. `free4talk.js` proporciona mensajes fiables entre participantes conocidos y perfiles mediante iframe. La jukebox ya emplea al OWNER para ordenar solicitudes y publicar estados con revisión; no existe elección automática de un nuevo OWNER.

## Goals / Non-Goals

**Goals:**
- Separar la ubicación transitable de los anclajes visuales de los asientos.
- Garantizar una ocupación coherente sin servidor propio ni cambios al puente de Free4Talk.
- Aislar el protocolo para probar concurrencia, sincronización y validación de forma determinista.
- Mantener los contratos anteriores de aspecto, chat, movimiento libre y reproducción.

**Non-Goals:**
- Reservas persistentes, elección de autoridad, nuevos muebles, editor de escenarios, animación de escalar al taburete o navegación general con obstáculos.
- Persistir postura en `localStorage`, alterar el esquema de aspecto o introducir cuentas.
- Garantizar exclusividad frente a clientes modificados o versiones antiguas que no conocen asientos; la autoridad coordina a los clientes compatibles de la sesión.

## Decisions

### 1. Catálogo único y ocho plazas explícitas

Crear `seating.js` con un catálogo inmutable de identificadores estables: `bar-1`..`bar-4`, `sofa-left-1/2` y `sofa-right-1/2`. Cada entrada contendrá tipo, nombre accesible, región interactiva, punto de acceso en el suelo, anclaje de dibujo, dirección y ajuste de etiqueta. El catálogo tendrá versión 1. Dos plazas por sofá es una decisión inicial de distribución.

Los puntos de acceso estarán aproximadamente en y=362, alineados con cada plaza. Los anclajes de dibujo se calibrarán respecto al cojín: no son posiciones de caminar ni simples coordenadas de los pies de pie. Conservar los límites de movimiento existentes; solo un asiento confirmado permite representar el avatar en un anclaje fuera de ellos.

Alternativa considerada: ampliar la zona caminable o identificar muebles por colores del canvas. Ambas acoplan interacción a decoración y abren zonas no transitables. Un catálogo también permite pruebas y controles DOM accesibles sin duplicar geometría.

### 2. Aproximación local, confirmación centralizada

Estados locales: de pie, acercándose, esperando confirmación, sentado y esperando liberación. Solo la confirmación de ocupación modifica la postura compartida. Durante la aproximación no se reserva la plaza; al llegar se solicita al OWNER. Si alguien la ocupó entretanto, se conserva la posición del suelo y se informa «Esta plaza está ocupada».

Una nueva orden de movimiento o abrir el editor cancela la aproximación antes de emitir la solicitud. Mientras haya una operación enviada, deshabilitar nuevas selecciones de asiento y guardar como máximo una intención posterior de movimiento, sin permitir solicitudes concurrentes del mismo participante. Si se cancela tras enviar la solicitud y llega una confirmación, liberar inmediatamente antes de ejecutar la intención pendiente. Nunca ignorar un éxito tardío que deje una plaza fantasma.

Para cambiar de asiento primero hay que levantarse. «Levantarse», teclas y clic en suelo solicitan liberación; al confirmarse se coloca al avatar en el punto de acceso y después se reanuda el destino o movimiento pendiente. Las teclas mantenidas se limpian al abrir el editor o perder el foco, como en el movimiento existente. El botón de reinicio también libera antes de devolver al punto inicial.

Alternativa: sentarse optimistamente al hacer clic. Se descarta porque exige corregir solapamientos visibles y deshacer confirmaciones concurrentes. La aproximación usa el movimiento existente sin implementar un motor de rutas.

### 3. Protocolo fiable bajo la autoridad del OWNER

Usar el sobre existente `{app:'el-salon', version:1}` y mensajes separados de POSITION/APPEARANCE/MEDIA:

| Mensaje | Dirección | Contenido y función |
| --- | --- | --- |
| `SEAT_HELLO` | participante → OWNER | Pedir snapshot; incluye versión de catálogo. |
| `SEAT_REQUEST` | participante → OWNER | Identificador único de operación y `seatId`; solicitar ocupación. |
| `SEAT_RELEASE` | participante → OWNER | Identificador único de operación; liberar su propia plaza. |
| `SEAT_STATE` | OWNER → participantes | Época de autoridad, revisión creciente, versión de catálogo y mapa de plazas a ocupantes. |
| `SEAT_RESULT` | OWNER → solicitante | Identificador de operación, resultado y snapshot completo correspondiente. |

El OWNER procesa las operaciones de forma secuencial usando la identidad `from` del puente; ningún cliente puede elegir el ocupante de una petición. La validación comprueba plaza conocida, participante vigente, una plaza por persona y una persona por plaza. Una repetición de la misma operación no vuelve a ejecutarse; mantener un historial acotado por participante y limpiarlo al salir. El resultado permite resolver también un rechazo sin cambios de revisión. La propia autoridad pasa por la misma lógica con respuesta local, porque el puente no envía mensajes a uno mismo. En modo local, la aplicación ejerce esa autoridad sobre un único avatar.

Aceptar estados solo del OWNER actual. Validar completamente antes de aplicar: forma, tamaño acotado a ocho plazas, versión de catálogo, revisión entera no negativa, época, IDs conocidos y unicidad de ocupantes. Estados con revisión inferior se ignoran; una revisión igual puede confirmar un resultado o sincronización sin reaplicar cambios. Versiones incompatibles deshabilitan asientos e informan de que se debe recargar.

Una época opaca distingue reinicios del módulo de autoridad. Un cambio de época se acepta únicamente mediante una respuesta válida del OWNER a un `SEAT_HELLO` pendiente; descartar mensajes de épocas anteriores. El saludo incluye un identificador de sincronización que debe devolverse con el snapshot. Sincronizar al entrar antes de permitir solicitudes. La autoridad publica al cambiar la ocupación y responde a saludos; el mapa vacío inicial también es un estado explícito.

Tras cinco segundos sin respuesta, terminar la espera visible, informar y bloquear nuevas operaciones mientras se pide un snapshot. No liberar o sentar localmente por suposición. Una respuesta tardía se concilia con el snapshot vigente; si la intención fue cancelada pero la ocupación llegó a confirmarse, solicitar su liberación. Si continúa sin respuesta, permitir reintentar sincronización y explicar que se reabra la app. No hacen falta reservas con caducidad.

Alternativa: cada cliente anuncia su asiento por POSITION. Se descarta porque dos clientes pueden confirmar la misma plaza. Un servidor externo resolvería la autoridad pero añadiría infraestructura innecesaria; se reutiliza el modelo ya utilizado por la jukebox.

### 4. Movimiento libre y representación sentada separados

El mapa confirmado de ocupación es la fuente de verdad para la postura. `app.js` deriva la plaza del participante y entrega a `PubAvatar.draw` un descriptor temporal de postura/anclaje; no se añade a `appearance`. `POSITION` mantiene su formato y límites: mientras alguien está sentado se ignoran sus actualizaciones de movimiento para representar ese avatar. Al liberarse, tanto el cliente local como los remotos parten del punto de acceso; se reinicia la interpolación y se publica la posición de pie.

Modificar el renderer compartido para dibujar piernas flexionadas, pies y vestido sentado, manteniendo pelo, camiseta, piel, gafas y barba. Detener la zancada. Todos miran hacia el frente de la sala en este prototipo. Mantener el editor con su pose de previsualización actual; abrirlo o guardar sentado no modifica ocupación. Los asientos no deben aparecer en códigos portables.

El fondo actualmente está cacheado como una imagen. Ajustar el orden de dibujo donde sea necesario para que cojines, piernas y partes delanteras del mueble tengan una profundidad convincente, con una pequeña capa delantera derivada del catálogo si hace falta. Situar etiquetas respecto a la cabeza sentada y ajustar las plazas contiguas para mantener nombres y globos legibles; no cambiar el origen de los perfiles de F4T.

Alternativa: transmitir coordenadas arbitrarias por encima del límite y confiar en ellas. Se descarta: la posición especial debe proceder del catálogo y la ocupación autorizada.

### 5. Controles adaptables y accesibles

Añadir controles de plaza superpuestos en `.room-stage`, con nombres como «Sentarse en taburete 1», foco visible y estado libre/ocupado. Su geometría se deriva del catálogo en porcentajes del mundo y de la caja real del canvas; no asumir píxeles de pantalla ni incluir bandas externas de ajuste. Mantener orden de tabulación estable, activación con Enter/Espacio y `aria-live` para resultados. Detener la propagación a la orden de caminar por el suelo.

Mostrar «Levantarse» junto al escenario cuando proceda, accesible con tacto y teclado, sin añadir otra fila a la barra principal. Capturar teclas de movimiento solo fuera de inputs y controles interactivos, sin convertir Enter/Espacio de un botón en movimiento accidental. Verificar controles en vistas pequeñas, ajuste al iframe y pantalla completa disponible.

### 6. Ciclo de vida y ausencia de persistencia

Al actualizar participantes, el OWNER elimina ocupantes ausentes y publica un snapshot nuevo. Un cambio de identidad local cancela operaciones anteriores y pide sincronización con el nuevo ID. Una recarga con el mismo ID consulta el snapshot: si conserva una plaza válida, recupera su postura; una sesión nueva comienza vacía.

Si desaparece el OWNER, cada cliente limpia ocupación y operaciones, devuelve los avatares al acceso de sus plazas y conserva el movimiento libre. Se deshabilita sentarse y se muestra el mismo tipo de instrucción de reinicio que usa la jukebox. No se elige un sustituto. Si el mismo OWNER reinicia su app, la nueva época y el saludo permiten recibir un mapa vacío y reconciliar poses sin recuperar revisiones antiguas.

## Risks / Trade-offs

- [Dependencia del OWNER] → Sentarse requiere que siga presente y responda; no se introduce migración de autoridad. La pérdida de coordinación no bloquea caminar.
- [Latencia de confirmación] → Indicador de espera, una operación en curso y resincronización tras cinco segundos; el asiento solo se dibuja tras confirmar.
- [Muebles fuera del suelo y profundidad] → Separar puntos de acceso y anclajes, verificar capturas con vestido y plazas adyacentes; conservar límites de movimiento.
- [Nombres y globos en sofás] → Ajustes de etiqueta por plaza y prueba visual con los ocho sitios ocupados, incluyendo vista estrecha.
- [Clientes antiguos] → Los mensajes nuevos no rompen funcionalidades anteriores, pero la función requiere clientes compatibles; ante catálogo incompatible, solicitar recarga.
- [Comportamiento real del contenedor] → Los tests simulan el puente; completar una prueba manual con dos usuarios reales en F4T antes de publicar.

## Migration Plan

No hay migración de datos. Cargar `seating.js` antes de su integración en `app.js` en las tres entradas HTML y mantener coherentes las versiones de recursos. Ejecutar las nuevas pruebas y la regresión existente; comprobar manualmente la integración real y desplegar mediante el flujo de GitHub Pages ya existente cuando se autorice publicar. Actualizar README y TODO al terminar la implementación. Para revertir, restaurar la versión anterior de los recursos: los cosméticos almacenados siguen siendo válidos y no quedan asientos persistidos que limpiar.
