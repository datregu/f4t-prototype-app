# Plan de implementación · UC-001

1. **Especificar:** catálogo, flujo, persistencia, protocolo y criterios en `spec.md`.
2. **Modelo y dibujo (`avatar.js`):** catálogo finito, esquema versionado, validación, código portable y dibujante común para sala y vista previa.
3. **Editor y persistencia (`appearance.js`):** diálogo con borrador, guardar/cancelar, recuperación local y exportación/importación. Manejar los errores de almacenamiento y portapapeles.
4. **Integrar (`app.js`):** aspecto local al arrancar; evento de cambio al guardar; mensaje `APPEARANCE` en la sesión y respuesta al `HELLO` de nuevas incorporaciones. Validar y atribuir por `from`.
5. **Adaptar la interfaz:** acceso desde la barra, editor responsive y prioridad del Escape del diálogo sobre la pantalla completa. Detener los controles de movimiento al editar.
6. **Verificar:** pruebas del contrato de datos y persistencia; dos navegadores aislados para apariencia remota y recuperación; revisión visual de catálogo y pruebas existentes de chat, jukebox y pantalla completa.
7. **Entregar:** registrar evidencias frente a los criterios, actualizar TODO y documentación, publicar la versión.

## Decisiones

- Mantener HTML/CSS/JavaScript sin dependencias de ejecución nuevas.
- Usar opciones de catálogo y colores predefinidos, sin interpretar código ni HTML importado.
- Guardar al confirmar el editor. La vista previa es un borrador cancelable.
- Compartir sólo el aspecto aplicado, al cambiarlo o al incorporarse participantes; no enviarlo en cada actualización de movimiento.
- Conservar el protocolo existente para que chat, posición y TV funcionen independientemente del editor.
