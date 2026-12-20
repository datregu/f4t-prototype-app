# Tasks

## 1. Catálogo y coordinación de asientos

- [x] 1.1 Crear `seating.js` con las ocho plazas, versión de catálogo, regiones y puntos de acceso; añadir `tests/seating-model.cjs` y verificar IDs únicos, geometría dentro del mundo y accesos dentro de los límites transitables con `node tests/seating-model.cjs`.
- [x] 1.2 Implementar la autoridad OWNER y la alternativa local, peticiones, liberaciones, resultados e historial acotado de operaciones; verificar en el test del modelo solicitudes simultáneas, duplicadas y rechazadas, exclusividad por plaza y participante, y respuesta local del OWNER.
- [x] 1.3 Implementar snapshots, revisión, época y saludo correlacionado, validando origen, catálogo y ocupantes; verificar en el test del modelo entrada tardía, revisiones antiguas, duplicados, IDs ajenos, catálogo incompatible y reinicio del OWNER.
- [x] 1.4 Implementar limpieza por salida, cambio de identidad, pérdida del OWNER y timeout de cinco segundos con resincronización; verificar con reloj controlado que no se inventen confirmaciones, no queden plazas de ausentes y se concilien resultados tardíos y operaciones canceladas.
- [x] 1.5 Documentar en README la coordinación de asientos y sus límites de sesión; comprobar que los mensajes, el requisito de OWNER y el comportamiento sin respuesta coincidan con el módulo y las pruebas anteriores.

## 2. Interacción y movimiento

- [x] 2.1 Cargar el módulo e integrar sus estados en `app.js`, distinguiendo acercamiento, confirmación y postura; crear `tests/seating.cjs` con el puente F4T simulado y verificar que seleccionar una plaza acerca al avatar sin reservarla y solo una confirmación lo sienta.
- [x] 2.2 Añadir cancelación del acercamiento, levantarse por botón, teclas y clic en suelo, y liberación al reiniciar posición; verificar en la prueba de navegador que cada acción libera antes de caminar y que abrir el editor cancela un acercamiento sin producir una ocupación tardía.
- [x] 2.3 Integrar las posiciones remotas con la ocupación confirmada y su punto de acceso al liberar; verificar que POSITION retrasados no desplacen ocupantes y que al levantarse se restablezcan movimiento e interpolación dentro de los límites existentes.
- [x] 2.4 Añadir controles de plaza, «Levantarse», mensajes de estado y estilos en las tres entradas HTML y `style.css`; verificar con Playwright clic, toque, Enter/Espacio, foco visible, disponibilidad accesible y ausencia de órdenes de caminar por propagación de eventos.
- [x] 2.5 Actualizar en README los controles y mensajes de error de la función; comprobar que ratón, tacto y teclado descritos se correspondan con las pruebas de interacción.

## 3. Postura y compatibilidad visual

- [x] 3.1 Añadir la postura temporal sentada al renderer de `avatar.js` sin modificar el esquema persistido; verificar capturas de taburete y sofá con los tres pelos, camisetas, pieles, vestido gótico, zapatillas, gafas y barba/perilla, comprobando piernas flexionadas y ausencia de zancada.
- [x] 3.2 Ajustar profundidad del mobiliario y anclaje de nombres y globos en `app.js`; verificar capturas con las ocho plazas ocupadas y conversación en plazas contiguas, a tamaño normal y con iframe estrecho.
- [x] 3.3 Integrar el editor sin perder plaza y conservar su previsualización actual; ampliar las pruebas de navegador para guardar y cancelar sentado, y ejecutar `node tests/avatar-model.cjs` para verificar que almacenamiento y códigos portables siguen conteniendo solo aspecto.
- [x] 3.4 Añadir comprobaciones de interacción sobre canvas redimensionado en `tests/seating.cjs`; verificar correspondencia de controles y muebles en vista amplia, móvil, ajuste al iframe y pantalla completa cuando esté permitida, guardando capturas para revisión.

## 4. Integración multijugador y entrega

- [x] 4.1 Ejecutar las pruebas de asientos con tres contextos de navegador independientes y mensajes retrasados: dos solicitudes a la misma plaza, incorporación tardía, recarga, salida de ocupante, salida del OWNER y cancelación con respuesta tardía; comprobar que todos convergen al mismo mapa y que no quedan ocupantes fantasma.
- [x] 4.2 Ejecutar `node tests/avatar-model.cjs` y, con `NODE_PATH=/tmp/f4t-browser-check/node_modules`, las pruebas `appearance.cjs`, `multiplayer.cjs` con `APP_ENTRY=bar/index.html`, `jukebox.cjs`, `fullscreen.cjs` y `seating.cjs`; verificar que movimiento libre, chat, edición, reproducción y ajuste al iframe mantienen sus contratos.
- [ ] 4.3 Realizar una prueba real de dos usuarios en Free4Talk: ocupar taburete y sofá, competir por una plaza, conversar, editar aspecto y levantarse durante un vídeo; registrar el resultado y cualquier limitación del contenedor antes de publicar.
- [x] 4.4 Actualizar TODO y la versión de recursos de las tres entradas al cerrar la implementación; verificar que los enlaces cargan los mismos scripts y que la documentación de controles y limitaciones está completa. Preparar la entrega sin publicar hasta que el usuario lo solicite.
