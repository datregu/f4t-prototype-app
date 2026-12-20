# Spec Delta

## Purpose

Permitir que los participantes de F4T Pub se sienten en sus muebles y compartan una ocupación coherente de la sala mientras conversan, personalizan su avatar o ven vídeos.

## ADDED Requirements

### Requirement: Selección accesible de plazas
La aplicación SHALL ofrecer ocho plazas identificables: cuatro taburetes y dos plazas en cada sofá. Su selección SHALL funcionar con ratón, tacto y teclado, indicando disponibilidad y conservando la correspondencia visual al redimensionar el iframe.

#### Scenario: Seleccionar un asiento disponible
- **WHEN** una persona activa una plaza libre mediante clic, toque o un control enfocado con teclado
- **THEN** su avatar se dirige al punto de acceso de esa plaza dentro del suelo transitable
- **AND** la plaza todavía no se considera ocupada por esa persona durante el trayecto.

#### Scenario: Asiento ocupado y cambio de tamaño
- **WHEN** cambia el tamaño de la vista o se ocupa una plaza
- **THEN** cada control sigue asociado a su plaza visual y comunica su disponibilidad también sin depender del color
- **AND** activar una plaza ocupada informa del motivo sin mover ni desplazar a su ocupante.

### Requirement: Ocupación exclusiva confirmada
La aplicación SHALL sentar al avatar únicamente tras confirmar que la plaza está libre al llegar a su punto de acceso. Cada plaza SHALL tener como máximo un ocupante y cada participante SHALL ocupar como máximo una plaza.

#### Scenario: Llegada a una plaza libre
- **WHEN** el avatar llega al punto de acceso y se confirma su petición
- **THEN** aparece sentado en la plaza elegida, orientado hacia el frente de la sala y sin animación de caminar
- **AND** los demás participantes reciben esa ocupación.

#### Scenario: Peticiones concurrentes
- **WHEN** dos participantes solicitan la misma plaza libre casi simultáneamente
- **THEN** se confirma como máximo una petición
- **AND** el otro participante permanece de pie en el suelo y recibe información de que la plaza ya está ocupada.

#### Scenario: Cancelar el acercamiento
- **WHEN** una persona cambia su destino, usa las teclas de movimiento o abre el editor de aspecto durante el acercamiento
- **THEN** se cancela ese acercamiento sin reservar la plaza ni sentarla posteriormente por una petición cancelada.

### Requirement: Levantarse y volver al suelo
Una persona sentada SHALL poder levantarse mediante «Levantarse», las teclas de movimiento o la selección de un destino del suelo. La plaza SHALL liberarse antes de reanudar el movimiento y el avatar SHALL regresar a un punto transitable junto al asiento.

#### Scenario: Levantarse mediante botón
- **WHEN** la persona activa «Levantarse» y se confirma la liberación
- **THEN** aparece de pie junto al asiento y la plaza queda disponible para todos.

#### Scenario: Caminar desde un asiento
- **WHEN** una persona sentada pulsa una tecla de movimiento o selecciona un punto del suelo
- **THEN** primero se confirma la liberación y después se aplica el movimiento solicitado desde el punto de acceso
- **AND** no se permite caminar por zonas fuera del suelo transitable.

### Requirement: Estado compartido coherente
La aplicación SHALL aceptar la ocupación compartida exclusivamente de la autoridad OWNER de la sesión, descartar cambios inválidos o antiguos y sincronizar las plazas al entrar. Una posición de movimiento recibida SHALL NOT desplazar a un avatar cuyo asiento siga confirmado.

#### Scenario: Incorporación tardía
- **WHEN** un participante entra o recarga la app mientras hay plazas ocupadas
- **THEN** obtiene la ocupación vigente y representa correctamente a sus ocupantes antes de habilitar sus propias peticiones de asiento.

#### Scenario: Mensajes no válidos
- **WHEN** llega un estado antiguo, una plaza desconocida, ocupantes duplicados, un ocupante ajeno a la sesión o un estado enviado por un participante sin autoridad
- **THEN** se descarta sin cambiar las plazas confirmadas.

#### Scenario: Movimiento retrasado de un ocupante
- **WHEN** llega una posición de caminar de un avatar con asiento confirmado
- **THEN** continúa sentado hasta recibir una liberación válida.

### Requirement: Gestión de salidas y pérdida de coordinación
La aplicación SHALL liberar las plazas de participantes que abandonen la sesión. Si el OWNER desaparece, SHALL cancelar las peticiones, devolver a los avatares al suelo y deshabilitar nuevos asientos, manteniendo el movimiento libre e indicando cómo reiniciar la sesión de la app.

#### Scenario: Salida de un ocupante
- **WHEN** un ocupante deja de formar parte de los participantes de la app
- **THEN** su plaza queda libre y los participantes restantes reciben el estado actualizado.

#### Scenario: Salida del OWNER
- **WHEN** el OWNER abandona la sesión de la app
- **THEN** se eliminan las ocupaciones locales y los avatares sentados aparecen de pie junto a sus plazas
- **AND** se informa de que hay que iniciar una nueva sesión de la app para volver a sentarse, sin designar un OWNER alternativo.

#### Scenario: Petición sin respuesta
- **WHEN** una petición no obtiene respuesta durante cinco segundos
- **THEN** termina su indicador de espera y se solicita resincronización antes de admitir otra operación
- **AND** se informa del problema sin inventar una ocupación o liberación confirmada.

### Requirement: Compatibilidad con aspecto y actividades del pub
El avatar sentado SHALL conservar sus opciones de aspecto, nombre y globos de conversación. Editar o guardar el aspecto mientras está sentado SHALL conservar su plaza. Sentarse o levantarse SHALL mantener la reproducción y controles de la jukebox y la televisión.

#### Scenario: Aspecto y conversación sentado
- **WHEN** una persona con vestido gótico, pelo, calzado, gafas o barba se sienta y envía un mensaje
- **THEN** su representación sentada conserva las opciones elegidas y muestra nombre y globo asociados al avatar para todos los participantes.

#### Scenario: Editar el aspecto sentado
- **WHEN** una persona abre el editor y guarda o cancela cambios mientras está sentada
- **THEN** conserva la misma plaza y postura, aplicándose únicamente los cambios de aspecto confirmados.

#### Scenario: Vídeo en reproducción
- **WHEN** alguien se sienta o se levanta mientras la televisión reproduce un vídeo
- **THEN** la reproducción compartida y los controles locales de sonido continúan funcionando.

### Requirement: Asientos temporales de sesión
La ocupación SHALL ser temporal y separada del aspecto persistido. Una sesión nueva SHALL comenzar con las plazas libres y ningún avatar SHALL recuperar automáticamente un asiento desde almacenamiento local o un código de aspecto.

#### Scenario: Nueva sesión con aspecto guardado
- **WHEN** la persona inicia una sesión nueva con un aspecto previamente guardado o importado
- **THEN** conserva ese aspecto y comienza de pie, sin restaurar una plaza de una sesión anterior.
