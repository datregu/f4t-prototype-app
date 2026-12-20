# Spec Delta

## Purpose

Permitir expresarse mediante tres acciones del propio avatar en F4T Pub, con acceso contextual accesible y representación compartida durante la sesión.

## ADDED Requirements

### Requirement: Menú del propio avatar
La aplicación SHALL abrir un menú junto al propio avatar al hacer clic o tocar su cuerpo, de pie o sentado. El menú SHALL contener únicamente Saludar, Bailar y Ausente, con iconos y nombres accesibles. Abrirlo SHALL NOT mover al avatar ni activar un mueble. Activar otro avatar SHALL NOT abrir este menú.

#### Scenario: Abrir sobre el propio avatar
- **WHEN** la persona hace clic o toca el cuerpo de su avatar, incluso sentado
- **THEN** aparece el menú con las tres acciones y sin opción de cambiar aspecto
- **AND** se conserva la posición y ocupación del asiento.

#### Scenario: Otro avatar o suelo
- **WHEN** la persona pulsa un avatar ajeno o un punto del suelo que no corresponde a su propio avatar
- **THEN** no se abre el menú de acciones del propio avatar
- **AND** se conserva la interacción existente de ese punto del escenario.

### Requirement: Acceso por teclado y cierre del menú
La aplicación SHALL proporcionar un activador enfocable del propio avatar y botones operables con teclado. Escape, una pulsación exterior y elegir una acción SHALL cerrar el menú. Escape SHALL cerrar el menú antes de salir de fullscreen. Su contenido SHALL permanecer dentro del área visible del iframe y devolver el foco al activador al cerrar por teclado.

#### Scenario: Navegación con teclado
- **WHEN** la persona enfoca el activador con Tab y pulsa Enter o Espacio
- **THEN** se abre el menú y puede recorrer y activar las tres acciones con teclado sin mover al avatar.

#### Scenario: Escape en fullscreen
- **WHEN** se pulsa Escape con el menú abierto en pantalla completa
- **THEN** se cierra el menú, el foco regresa al activador y la vista sigue en pantalla completa.

#### Scenario: Bordes y pantalla pequeña
- **WHEN** el avatar está cerca de un borde o cambia el tamaño de la vista con el menú abierto
- **THEN** los tres botones permanecen visibles y alcanzables dentro del área visible del iframe.

### Requirement: Saludo breve compartido
Saludar SHALL mostrar un gesto identificable durante tres segundos, visible para los participantes conectados. SHALL funcionar de pie y sentado, conservando el aspecto y la plaza. Un nuevo saludo aceptado SHALL reiniciar su duración, sin acumular animaciones; no se admitirán activaciones con menos de un segundo de separación.

#### Scenario: Saludar sentado
- **WHEN** una persona sentada activa Saludar
- **THEN** su avatar saluda durante tres segundos en ambas vistas sin levantarse ni liberar la plaza.

#### Scenario: Repetición y límite
- **WHEN** se solicita otro saludo antes de un segundo desde el anterior
- **THEN** no se emite ni reinicia el saludo y se informa de la espera
- **AND** una activación posterior válida reinicia una única animación de tres segundos.

### Requirement: Baile conmutable y compatible con movimiento
Bailar SHALL permitir iniciar y detener una animación visible para los demás sin desplazar el avatar. Una orden de movimiento o de sentarse SHALL detener el baile. Desde un asiento, iniciar el baile SHALL liberar la plaza mediante el flujo existente y empezar solo tras confirmar que el avatar está de pie.

#### Scenario: Iniciar y detener de pie
- **WHEN** la persona activa Bailar estando de pie y vuelve a activarlo
- **THEN** el baile comienza y después termina en todas las vistas, manteniendo las coordenadas del avatar.

#### Scenario: Bailar desde un asiento
- **WHEN** la persona activa Bailar estando sentada
- **THEN** solicita levantarse y comienza a bailar desde el punto de acceso solo tras confirmar la liberación
- **AND** si la liberación falla o sigue pendiente no empieza el baile.

#### Scenario: Movimiento o asiento
- **WHEN** una persona que baila ordena caminar o selecciona una plaza para sentarse
- **THEN** termina el baile y se comparte su fin antes de continuar la interacción solicitada.

### Requirement: Ausencia explícita
Ausente SHALL activar o quitar un indicador visible junto al avatar y comunicar el estado activo en el menú. SHALL funcionar de pie y sentado, mantenerse hasta quitarlo explícitamente durante esa sesión y coexistir con saludo o baile. SHALL NOT silenciar la voz ni modificar la reproducción de medios.

#### Scenario: Activar y quitar ausencia
- **WHEN** la persona activa Ausente, camina, saluda y después vuelve a activar Ausente
- **THEN** el indicador permanece visible durante las acciones intermedias y desaparece al quitarlo explícitamente.

### Requirement: Sincronización limitada a cada participante
La aplicación SHALL aceptar cambios de acciones solo para el remitente conocido de la sesión, descartar mensajes inválidos, repetidos o antiguos y compartir el estado vigente de baile y ausencia con nuevas incorporaciones. Los saludos ya finalizados SHALL NOT reproducirse al entrar o reconectar.

#### Scenario: Entrada tardía
- **WHEN** entra un participante mientras otro baila o está ausente
- **THEN** ve esos estados vigentes sin reproducir saludos anteriores.

#### Scenario: Cambios falsos o retrasados
- **WHEN** llega un mensaje inválido, una revisión antigua o un mensaje que intenta modificar a otro participante
- **THEN** se descarta sin cambiar las acciones visibles ni reiniciar un saludo recibido.

#### Scenario: Reinicio y salida
- **WHEN** una persona recarga la app, cambia su ID de sesión o abandona la app
- **THEN** sus acciones anteriores no quedan como estados fantasma; la instancia recargada comienza sin baile ni ausencia y los demás eliminan al participante que salió.

### Requirement: Compatibilidad visual y movimiento reducido
Las acciones SHALL conservar cosméticos, postura, nombres y globos, sin modificar la persistencia del aspecto ni la reproducción compartida. Con movimiento reducido SHALL sustituirse las animaciones de saludo y baile por indicadores estáticos equivalentes. Las acciones SHALL ser temporales y no restaurarse desde almacenamiento local.

#### Scenario: Movimiento reducido
- **WHEN** una persona con preferencia de movimiento reducido ve un saludo o baile
- **THEN** ve un indicador estático identificable; el saludo desaparece a los tres segundos y el baile al detenerse.

#### Scenario: Chat y apariencia
- **WHEN** la persona conversa o edita su aspecto mientras está ausente o baila
- **THEN** conserva su estado, el aspecto aplicado, el nombre y el globo sin interrumpir el vídeo ni el sonido local.
