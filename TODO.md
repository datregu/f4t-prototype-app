# TODO · F4T Pub

## Objetivo

Crear un lugar donde estar con otras personas: una sala social con avatares, conversación y actividades compartidas, inspirada en Habbo y VRChat y adaptada a las posibilidades de Free4Talk.

F4T aporta la voz y los participantes. F4T Pub aporta el espacio, la personalidad y los motivos para quedarse.

La experiencia que buscamos: entrar, reconocer a tus amigos, sentarte con ellos y encontrar algo que hacer juntos.

## Primera prioridad: dar vida a los avatares

- [x] **Sentarse en taburetes y sofás.** Ocho plazas compartidas, aproximación, postura sentada y levantarse. Implementado en v0.12; pendiente la prueba manual con dos usuarios reales en F4T (OpenSpec `add-seating`, tarea 4.3).
- [x] **Personalizar el avatar.** Pelo, ropa, piel y accesorios, con vista previa, guardado local y exportación/importación. Implementado como [UC-001 con SDD](specs/001-avatar-appearance/spec.md).
- [x] **Saludar, bailar y ponerse ausente.** Menú sobre el propio avatar con clic, tacto y teclado; gestos compartidos y estados temporales, implementados en v0.13 mediante OpenSpec `avatar-action-menu`.
- [x] **Estilo chibi original.** Cabeza grande, formas suaves, ropa por capas y catálogo compatible; UC-002 en v0.14 (`refresh-avatar-chibi-style`).
- [ ] **Más gestos.** Añadir Aplaudir y «Quiero hablar», sin interrumpir la conversación por voz.

## Segunda prioridad: actividades compartidas

- [ ] **Cola de la jukebox.** Proponer vídeos, consultar qué viene después y votar para saltar uno.
- [ ] **Primera mesa de actividad.** Empezar con tarjetas de preguntas: una persona activa una tarjeta y todos debaten por voz. Orientada a practicar idiomas.
- [ ] **Más mesas con actividades.** Añadir trivia e historias encadenadas. Acercarse a una mesa y pulsar para participar.

## Herramientas para reuniones

- [ ] **Herramientas para el anfitrión.** Poner un tema a la reunión, mostrar una bienvenida, iniciar actividades y decidir quién controla la TV.
- [ ] **Continuidad de la sesión.** Recuperar el estado al reconectar y gestionar la salida del anfitrión. Trabajar esta parte antes de depender de la app para reuniones habituales.

## Identidad de la sala

- [ ] **Decoración compartida.** Permitir al anfitrión elegir distribución, iluminación y algunos muebles para personalizar la reunión.
- [ ] **Zonas reconocibles.** Organizar la barra para charlar, los sofás para ver la TV y las mesas para actividades.

## Límites de diseño

- Las zonas son visuales: la integración actual de F4T no permite separar el audio por proximidad.
- Guardar una apariencia local no equivale a disponer de una cuenta permanente de F4T.
- La continuidad y la persistencia de una sala necesitan un diseño explícito; no debemos asumir que F4T transfiere automáticamente el rol de anfitrión.

## Orden propuesto

1. Sentarse, personalizar el avatar y usar gestos.
2. Cola de vídeos y primera mesa de preguntas.
3. Ampliar actividades, herramientas del anfitrión y decoración según las pruebas con usuarios.

La recuperación de sesiones y la salida del anfitrión se deben abordar en paralelo al crecimiento de las funciones compartidas.
