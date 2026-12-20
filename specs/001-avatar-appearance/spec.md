# UC-001 · Cambiar el aspecto del avatar

Estado: implementado y verificado automáticamente. Método: desarrollo guiado por especificación (SDD). Véase [evidencias](verification.md).

## Historia de usuario

Como participante de F4T Pub, quiero cambiar mi aspecto, verlo antes de aplicarlo y conservarlo cuando vuelva, para que las otras personas puedan reconocer mi personaje.

## Catálogo de esta iteración

| Categoría | Opciones |
| --- | --- |
| Pelo | Corto, largo y cresta |
| Color de pelo | Negro, castaño, rubio, cobre, violeta y blanco |
| Piel | Seis tonos, de claro a oscuro |
| Ropa | Camiseta o vestido gótico |
| Camiseta | Básica, rayas y neón, con seis colores |
| Vestido gótico | Negro, con corsé, falda y detalles de encaje |
| Zapatillas | Blancas, negras y neón |
| Gafas | Sin gafas, rectangulares o redondas |
| Vello facial | Sin barba, barba o perilla; sigue el color del pelo |

Todas las combinaciones están disponibles sin restricciones de género. Elegir vestido conserva la elección de camiseta para poder volver a ella.

## Flujo principal

1. Abrir **Mi avatar** desde la barra del pub.
2. Elegir opciones y ver el resultado en una vista previa del mismo personaje que se dibuja en la sala.
3. Consultar frente, espalda, perfiles y animación de caminar.
4. Pulsar **Guardar aspecto**.
5. Aplicar el aspecto al personaje, guardarlo en el dispositivo y compartirlo con los participantes de la sesión.
6. Volver a abrir la app y recuperar el aspecto guardado.

## Variantes

- **Cancelar, cerrar o Escape:** descartar el borrador sin cambiar el avatar ni su aspecto guardado.
- **Exportar:** generar un código con el diseño del borrador; copiarlo mediante el portapapeles o selección manual.
- **Importar:** validar un código y cargar su diseño en la vista previa; guardar para aplicarlo.
- **Almacenamiento bloqueado o lleno:** aplicar el aspecto en la sesión, informar de que no se pudo guardar y permitir exportarlo.
- **Datos guardados dañados o incompatibles:** usar el aspecto predeterminado e informar al abrir el editor; la app debe seguir funcionando.

## Criterios de aceptación

- **AC01:** el editor se abre desde la barra, funciona dentro del iframe sin formularios y se puede cerrar con botón o Escape.
- **AC02:** todas las opciones del catálogo son seleccionables y se representan visualmente; el vestido se distingue de una camiseta y los accesorios respetan la dirección del personaje.
- **AC03:** cambiar opciones sólo modifica la vista previa hasta guardar. Cancelar mantiene el avatar anterior.
- **AC04:** la vista previa y la sala utilizan el mismo dibujante, incluyendo las cuatro direcciones y la animación.
- **AC05:** guardar cambia el avatar sin moverlo ni interrumpir chat, TV o reproducción. Mientras el editor está abierto no se mueve el personaje con WASD o flechas.
- **AC06:** el aspecto se recupera tras recargar en el mismo navegador y origen. Se guarda sólo el diseño, sin nombres ni identificadores de F4T.
- **AC07:** los errores y los datos inválidos de almacenamiento no bloquean la app. Un fallo de escritura se comunica y permite conservar el diseño mediante exportación.
- **AC08:** exportar/importar permite trasladar el aspecto a otro navegador. Los códigos tienen un formato versionado, tamaño limitado y campos enumerados; uno inválido conserva el diseño existente.
- **AC09:** las otras personas ven el aspecto tras guardarlo y quienes entran después lo reciben. Cada participante sólo actualiza el aspecto asociado al `from` que proporciona F4T.
- **AC10:** se ignoran apariencias remotas inválidas y remitentes ajenos a la sesión sin romper el movimiento o el chat.
- **AC11:** el editor es accesible con teclado y usable en móvil y en el modo ajustado al iframe/pantalla completa. Escape cierra primero el editor.
- **AC12:** cerrar/reabrir, cambiar de sala o recibir un ID temporal nuevo no sustituyen la apariencia local elegida.

## Datos y persistencia

Esquema `version: 1` con valores de catálogo: `hair`, `hairColor`, `skin`, `outfit`, `shirt`, `shirtColor`, `shoes`, `glasses` y `facialHair`.

Clave local: `f4t-pub.avatar.v1`. Código portable: prefijo `F4TPUB1:` seguido del diseño serializado en Base64. El código es una configuración visual, no una identidad ni una credencial. No se guarda historial de salas, actividad o cuentas.

La persistencia depende de los datos del navegador y de sus permisos de almacenamiento; la exportación permite conservar el diseño al borrar datos o cambiar de dispositivo.
