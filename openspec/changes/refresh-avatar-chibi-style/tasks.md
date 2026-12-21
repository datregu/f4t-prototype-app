# Tasks

## 1. Nuevo renderer chibi

- [x] 1.1 Sustituir cabeza, cuerpo, manos y pies rectangulares por geometría vectorial original y cuatro direcciones en `avatar.js`; verificar proporciones, bordes suaves y orientación mediante `tests/avatar-style.cjs` y una lámina de capturas.
- [x] 1.2 Redibujar todas las opciones cosméticas existentes por capas sin modificar catálogo ni esquema; verificar diferencias visuales de cada opción y combinaciones con pelo largo, gafas, barba y vestido, y ejecutar `node tests/avatar-model.cjs`.
- [x] 1.3 Adaptar caminar, sentarse, saludar y bailar y conservar movimiento reducido; verificar capturas de poses, mano visible en cuatro direcciones y coordenadas sin mutar con `tests/avatar-style.cjs` y `tests/avatar-actions-render.cjs`.

## 2. Editor e interacción

- [x] 2.1 Aplicar suavizado coherente en sala y editor y comprobar la zona de clic, nombres y globos; verificar capturas de editor, ocho plazas ocupadas y menú propio en escritorio y móvil mediante las pruebas de apariencia, asientos y acciones.
- [x] 2.2 Verificar que un aspecto anterior guardado y su código portable cargan todas las opciones en el nuevo renderer sin nuevo guardado ni migración; ampliar `tests/avatar-style.cjs` y ejecutar `tests/appearance.cjs` con tres contextos para comprobar el mismo aspecto remoto.

## 3. Integración y entrega

- [x] 3.1 Ejecutar las suites de modelos, estilo, renderer, apariencia, asientos, acciones, multijugador, jukebox y fullscreen; verificar que el nuevo dibujo conserva los contratos de movimiento, persistencia, actividades y medios y que no hay errores de navegador.
- [x] 3.2 Documentar UC-002 en README/TODO y `verification.md` con capturas y resultados; actualizar uniformemente a v0.14 las tres entradas, comprobar sintaxis y rutas de recursos y validar el cambio con `openspec validate refresh-avatar-chibi-style --strict`, sin publicar ni archivar durante esta implementación.
