# Design

## Context

UC-002 tiene como actor a cualquier participante del pub. Precondición: dispone de un aspecto válido del catálogo actual, guardado o por defecto. Flujo: entrar, ver su aspecto en el nuevo estilo, abrir el editor, probar cambios y guardarlos o cancelarlos; moverse, sentarse y usar gestos conservan su comportamiento. Resultado: misma identidad cosmética con una representación nueva, también visible para otros participantes.

`avatar.js` concentra catálogo, validación, almacenamiento, códigos y renderer. `appearance.js` usa ese renderer escalado 3×. El avatar ocupa aproximadamente 74 unidades de altura, los nombres se anclan a y−76 y la zona interactiva al cuerpo. `seating.js` proporciona anclajes visuales y `avatar-actions.js` estados temporales. Las pruebas de apariencia verifican el tono remoto en el centro de la cara; las de gestos verifican que la mano sea visible fuera del pelo.

## Goals / Non-Goals

**Goals:** sustituir el renderer completo preservando esquema, catálogo, interacción, poses y sincronización; definir arte original por capas con proporciones chibi y detalle cyberpunk discreto.

**Non-Goals:** añadir ojos/bocas seleccionables, ampliar inventario, cambiar muebles, reescribir movimiento, migrar a 3D o usar arte del juego de referencia.

## Decisions

1. **Curvas vectoriales en Canvas 2D.** Usar paths Bézier, elipses, formas redondeadas, contornos suaves y sombreado sencillo. La cabeza ocupará aproximadamente la mitad de la altura; ojos con brillo, mejillas discretas y mechones asimétricos definirán el lenguaje propio. Mantener el alto alrededor de 74 unidades y pies en el origen evita alterar asientos y etiquetas. Los sprites prerenderizados exigirían dibujar muchas combinaciones y resoluciones; las curvas permiten combinar todo el catálogo sin nuevas dependencias.
2. **Datos compatibles.** Conservar `version:1`, IDs del catálogo, `f4t-pub.avatar.v1`, `F4TPUB1:` y mensajes APPEARANCE sin cambios. El estilo es global, no una opción cosmética nueva; no se añade un selector del estilo anterior. Una carga antigua valida y se dibuja inmediatamente con el nuevo renderer.
3. **Capas y articulación.** Dibujar pelo trasero, piernas/zapatillas, torso/ropa y brazos, orejas/cabeza, rasgos, pelo delantero, accesorios y brazo del saludo en primer plano. Reutilizar `motion` y el estado temporal; caminar mueve piernas por fase y bailar oscila alrededor del anclaje. Sentarse flexiona piernas y ensancha el vestido sobre el cojín. Distinguir perfiles por volumen del pelo, oreja, nariz y rasgos, y espalda sin cara. Evitar que el pelo tape la mano del saludo.
4. **Identidad propia.** Dibujar desde geometría original: flequillo inclinado, ojos redondeados, costuras y ribetes de neón. Rediseñar los tres pelos y camisetas y el vestido del catálogo, sin descargar, trazar ni reutilizar assets del juego de referencia. Los colores elegidos siguen procediendo de las paletas actuales.
5. **Sala y editor consistentes.** Ambos usan `PubAvatar.draw`. Quitar el escalado CSS pixelado del canvas de sala y vista previa y permitir suavizado; el escenario sigue siendo el mismo dibujo. Conservar puntos de interacción y alturas si la inspección confirma que el nuevo cuerpo cabe. El renderer no muta los datos de avatar ni escribe en almacenamiento.
6. **Pruebas que detecten problemas visuales.** Generar una lámina con todo el catálogo, cuatro direcciones y poses. Verificar regiones transparentes, cuerpo/cabeza, diferencias entre opciones y poses, mano visible y equivalencia estática con movimiento reducido. Revisar capturas del editor, la sala y los ocho asientos en móvil y escritorio. Mantener la comprobación de tono de piel remoto usando un punto libre de rasgos, ajustándola solo si la nueva geometría lo exige.

## Risks / Trade-offs

- [Cabeza grande junto a nombres y vecinos] → Conservar altura máxima, revisar ocho asientos y activador del menú; no agrandar el cuerpo lógico del mundo.
- [Pelo o vestido ocultan gestos] → Capas explícitas y pruebas visuales de combinaciones y posturas.
- [Más curvas por avatar] → Geometría sencilla sin filtros, imágenes remotas ni shaders; prueba con 14 participantes.
- [Suavizado modifica ligeramente el escalado del fondo] → Limitar el cambio al modo de interpolación de los canvas; no rehacer el escenario.
- [Mezcla de versiones publicadas] → Subir versión de recursos de las tres entradas; el nuevo renderer es compatible con los mismos datos, pero requiere recarga para que todos vean el estilo.

## Migration Plan

No se migran datos. Implementar y verificar localmente v0.14; conservar capturas anteriores para comparación. La publicación y el archivado se harán cuando se soliciten. Una reversión del renderer y recursos vuelve al estilo anterior usando los mismos aspectos guardados.
