# Tasks

## 1. Estado de acciones y protocolo

- [x] 1.1 Crear `avatar-actions.js` con reloj inyectable, saludo de tres segundos con límite de un segundo, baile y ausencia independientes; verificar transiciones, vencimiento, repetición y reinicio sin persistencia mediante `node tests/avatar-actions-model.cjs`.
- [x] 1.2 Implementar mensajes individuales, validación por remitente, instancia, revisión y sincronización correlacionada; ampliar el test del modelo para descartar desconocidos, suplantación, booleanos inválidos, duplicados y estados antiguos, y comprobar entrada tardía sin repetir saludos pasados.
- [x] 1.3 Integrar limpieza por salida, recarga y cambio de ID, intercambio inicial y reintento acotado; verificar en el modelo el reinicio de una instancia y que la salida del OWNER no impida las acciones individuales de quienes permanecen.
- [x] 1.4 Documentar en README los tres estados temporales, las duraciones, la ausencia manual y el alcance de sincronización; verificar que la documentación coincide con las pruebas del módulo y no promete persistencia ni control de voz.

## 2. Activador del avatar y menú accesible

- [x] 2.1 Añadir el activador DOM sobre el cuerpo local y el panel con solo tres botones en las tres entradas HTML y `style.css`, cargando el módulo antes de `app.js`; verificar en `tests/avatar-actions.cjs` que clic y toque abren el menú de pie y sentado, sin movimiento ni peticiones de asiento adicionales, y que un avatar ajeno no lo abre.
- [x] 2.2 Integrar apertura, cierre, foco y prioridad de Escape con `fullscreen.js`; verificar mediante teclado Tab, Enter y Espacio, devolución de foco, pulsación exterior, cierre al elegir acción y Escape sin salir de fullscreen ni ejecutar teclas de movimiento desde el panel.
- [x] 2.3 Posicionar el activador y menú desde la geometría final del avatar; verificar sus límites y controles alcanzables en los cuatro bordes, móvil, canvas escalado, scroll y fullscreen, incluyendo apertura sobre el sofá y redimensionado con el panel abierto; guardar capturas de escritorio y móvil.
- [x] 2.4 Documentar en README cómo abrir y cerrar el menú con ratón, tacto y teclado; comprobar mediante las pruebas que el editor sigue accesible por su botón actual y no figura entre las tres acciones.

## 3. Gestos, asientos y representación

- [x] 3.1 Componer saludo y baile en `avatar.js` con indicadores en `app.js`, conservando los cosméticos, nombres y globos; verificar en capturas las cuatro direcciones, saludo sentado y de pie, baile con vestido, gafas y barba, y coexistencia de ausencia y saludo durante el baile sin modificar coordenadas.
- [x] 3.2 Conectar las órdenes de movimiento, reinicio y asiento con el fin del baile; reutilizar la liberación confirmada para bailar desde una plaza y cancelar intenciones sustituidas; verificar con mensajes retrasados que ni el timeout, ni una confirmación antigua, ni abrir el editor durante la espera inicien un baile cancelado.
- [x] 3.3 Incorporar `prefers-reduced-motion` con indicadores estáticos y cambios de preferencia en ejecución; verificar duración y fin del saludo, conmutación del baile y ausencia en ambos modos mediante pruebas de navegador y capturas.
- [x] 3.4 Actualizar README y TODO al implementar los tres gestos, manteniendo pendientes Aplaudir y Quiero hablar; verificar que los controles descritos funcionan, que Ausente permanece hasta quitarlo y que editar el aspecto o conversar no altera el estado activo.

## 4. Integración y preparación de entrega

- [x] 4.1 Ejecutar `tests/avatar-actions.cjs` con tres contextos independientes simulando el padre F4T; verificar saludo, baile y ausencia remotos, incorporación tardía, recarga, cambio de ID, salida, revisiones antiguas y mensajes duplicados sin estados fantasma ni animaciones reiniciadas.
- [x] 4.2 Ejecutar el modelo nuevo, `tests/avatar-model.cjs`, `tests/seating-model.cjs` y las pruebas de navegador de acciones, aspecto, asientos, multijugador, jukebox y fullscreen; verificar que sentarse, conversar, guardar apariencia y reproducir un vídeo mantienen sus contratos. Usar `NODE_PATH=/tmp/f4t-browser-check/node_modules` para Playwright y `APP_ENTRY=bar/index.html` para multijugador.
- [x] 4.3 Verificar sintaxis de los scripts modificados, igualdad de recursos entre las tres entradas y versión de caché uniforme; entregar `verification.md` con comandos, resultados, capturas y pasos de comprobación real en F4T, distinguiendo lo simulado de lo probado en producción y sin marcar una prueba real no realizada.

## Workflow follow-up

- Revisar el resultado y solicitar su publicación cuando esté listo para probarse en la sala real. Registrar posteriormente la comprobación con dos usuarios en F4T antes de archivar.
