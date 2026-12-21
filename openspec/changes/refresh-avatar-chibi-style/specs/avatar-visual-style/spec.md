# Spec Delta

## Purpose

UC-002 · Renovar el estilo visual del avatar. Permitir que cada participante se represente con un personaje chibi original y expresivo, manteniendo sus elecciones de aspecto y las actividades del pub.

## ADDED Requirements

### Requirement: Estilo chibi original
La aplicación SHALL representar los avatares con cabeza grande respecto al cuerpo, contornos redondeados, rasgos expresivos y piezas visuales propias. El dibujo SHALL usar diseños originales de F4T Pub sin incorporar imágenes, sprites, logotipos o prendas extraídos de Ameba Pico.

#### Scenario: Representación al entrar
- **WHEN** la persona abre el pub
- **THEN** su avatar y los de los participantes usan el nuevo estilo chibi con silueta y detalles propios del pub.

### Requirement: Compatibilidad del catálogo y los datos
El nuevo estilo SHALL representar todas las opciones cosméticas existentes y conservar sin cambios las elecciones guardadas y códigos portables válidos. La actualización SHALL NOT exigir un nuevo guardado para ver el nuevo estilo ni añadir información de identidad al aspecto.

#### Scenario: Avatar existente
- **WHEN** la persona carga un aspecto guardado o importa un código de la versión anterior
- **THEN** conserva todas sus opciones y las ve representadas con el nuevo diseño.

#### Scenario: Catálogo completo
- **WHEN** se elige cualquiera de los peinados, camisetas, pieles, colores, vestido gótico, zapatillas, gafas o barba/perilla existentes
- **THEN** esa opción tiene una representación reconocible y combinable en el nuevo estilo.

### Requirement: Coherencia entre editor y sala
El editor y la sala SHALL usar el mismo estilo y opciones del avatar, con bordes suaves al ampliar la vista previa y al ajustar el iframe. Guardar o cancelar cambios SHALL mantener el comportamiento de borrador y persistencia ya existente.

#### Scenario: Vista previa y guardado
- **WHEN** la persona prueba y guarda una combinación en el editor
- **THEN** el avatar del pub conserva los mismos rasgos y ropa que la vista previa, ajustados a su escala.

### Requirement: Direcciones y actividades compatibles
El diseño SHALL distinguir frente, espalda, izquierda y derecha y mantener las animaciones de caminar, saludar y bailar y la postura sentada. Cambiar la representación SHALL NOT modificar coordenadas, ocupación de asientos o estado de acciones.

#### Scenario: Sentarse y saludar
- **WHEN** la persona ocupa un taburete o sofá y saluda
- **THEN** se representa sentada sobre el mueble con la mano visible, manteniendo su aspecto y la plaza confirmada.

#### Scenario: Caminar y bailar
- **WHEN** una persona camina en cualquiera de las cuatro direcciones o baila
- **THEN** se representan piernas y brazos de forma coherente sin que el dibujo cambie su posición lógica.

### Requirement: Interacción y legibilidad
El nombre, indicador de ausencia, globos y menú de acciones SHALL seguir asociados al avatar y ser utilizables con ratón, tacto y teclado. La nueva silueta SHALL permanecer dentro de su zona interactiva de cuerpo sin ocultar sistemáticamente su nombre.

#### Scenario: Menú sentado y vista pequeña
- **WHEN** la persona activa su avatar sentado en un iframe estrecho
- **THEN** accede a las tres acciones y conserva nombre, estado y globos asociados a ese avatar.

### Requirement: Movimiento reducido
El nuevo dibujo SHALL respetar la preferencia de movimiento reducido para los gestos y mantener los indicadores estáticos equivalentes ya existentes.

#### Scenario: Indicador estático
- **WHEN** se activa movimiento reducido mientras hay un saludo o baile
- **THEN** los gestos se representan con indicadores estáticos sin oscilación del avatar.
