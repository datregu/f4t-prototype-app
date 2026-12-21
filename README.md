# F4T Pub · F4T

Prototipo de un bar cyberpunk compartido con avatares dibujados en Canvas. HTML, CSS y JavaScript, sin compilación. La TV utiliza el reproductor oficial de YouTube, cargado al elegir un vídeo.

Sirve esta carpeta con `python3 -m http.server 8000` y visita `http://localhost:8000`. También puedes abrir `index.html` para probar avatares y chat, pero la TV necesita una URL HTTP/HTTPS con origen válido.

## Controles

- Flechas o WASD para caminar.
- Clic o toque en el suelo para caminar hasta ese punto.
- Cruceta en dispositivos táctiles.
- Botón ↺ para volver al centro.
- Campo de chat y Enter o «Decir» para mostrar una frase sobre tu avatar.
- **Mi avatar** (✎) en la barra superior para cambiar el aspecto.
- Botón ⛶ de la barra superior para entrar en pantalla completa y «Salir» o Escape para volver.

El avatar permanece dentro de la zona despejada delante de la barra y adapta su dirección y animación al movimiento. Los gráficos se dibujan en el código y se utilizan fuentes del sistema.

## Prueba dentro de Free4Talk

Con el servidor local activo, abre una sala añadiendo `app-store-dev=true` a sus parámetros. En App Store → Add New App introduce el nombre «F4T Pub», una descripción y el endpoint `http://localhost:8000` (sin `/index.html`). F4T añade automáticamente `/index.html` y `/icon.png`.

La app valida el origen y la ventana del padre y realiza la inicialización `READY` del protocolo después de registrar sus eventos. El audio de la TV se silencia al recibir `DISPLAY_MODE=MINIMIZED`.

## Avatares, nombres y conversación

- Cada participante de la misma sesión de la app tiene un avatar. Se crea al entrar y se elimina cuando F4T lo retira de `PARTICIPANT_LIST`.
- Los nombres se muestran exclusivamente a través de los iframes oficiales de perfiles. La app no lee, copia ni guarda los nombres.
- Se comparten posiciones por mensajes TCP, como máximo unas diez actualizaciones de movimiento por segundo, más las paradas y una actualización de recuperación cada dos segundos. Se suaviza el movimiento remoto.
- Cada participante mantiene su propio avatar y responde a quienes se incorporan o recargan. No hay un estado global persistente; la app sigue funcionando entre los participantes restantes si F4T mantiene abierta la sesión cuando sale el OWNER.
- El chat admite hasta 160 caracteres y una frase cada 800 ms. Solo se muestra la última frase de cada participante, durante 12 segundos, siguiendo a su avatar.
- Enter y «Decir» envían el mensaje directamente con JavaScript. No se utilizan formularios, para funcionar en iframes que no permiten `allow-forms`.
- Los globos muestran texto escrito en la app; no capturan la voz ni el chat nativo de F4T. No se guarda historial ni se envían frases anteriores a quienes llegan después.
- Los mensajes se atribuyen al `from` proporcionado por F4T. Se descartan remitentes ajenos a la sesión y coordenadas o mensajes inválidos. El texto se inserta como texto literal.
- Fuera de F4T puedes probar el movimiento y el globo de tu avatar en modo individual.

El endpoint local sirve para pruebas desde este ordenador. La carga en F4T depende de los permisos y las restricciones del navegador; no se ha verificado en la web real. Para compartir la app o publicarla se necesita un alojamiento HTTPS, como GitHub Pages.

## GitHub Pages

1. Sube `index.html`, `style.css`, `app.js`, `avatar.js`, `appearance.js`, `seating.js`, `avatar-actions.js`, `free4talk.js`, `jukebox.js`, `fullscreen.js`, `icon.png` y `.nojekyll` a la raíz del repositorio `datregu/f4t-prototype-app`. No subas el ZIP: extrae sus archivos primero.
2. En Settings → Pages, elige Deploy from a branch, rama `main`, carpeta `/ (root)` y guarda. La disponibilidad de Pages en repositorios privados depende del plan de GitHub; la publicación oficial en F4T exige un repositorio público.
3. Espera a que GitHub indique que la página está publicada y abre `https://datregu.github.io/f4t-prototype-app/`.
4. En el modo desarrollador de F4T, añade la app con el endpoint `https://datregu.github.io/f4t-prototype-app`.

Los recursos usan rutas relativas, compatibles con el subdirectorio de GitHub Pages. Para verse mutuamente, los participantes deben abrir la misma sesión de la app dentro de la misma sala de F4T. Compartir la URL de Pages fuera de F4T no conecta a los visitantes.

### Prueba de carga de la versión del chat

El endpoint `https://datregu.github.io/f4t-prototype-app/chat-v4` ofrece otra ruta de entrada para descartar que el navegador conserve el HTML anterior. Esta ruta también sirve la versión actual del bar; debe mostrar `v0.14` junto al nombre de la habitación y «Chat listo · v0.14» bajo el campo antes de enviar. El botón permanece deshabilitado hasta instalar los eventos de envío. Esta entrada utiliza los mismos JavaScript y CSS de la raíz, con rutas relativas y versión de recurso `v=14`.

## El bar

La entrada `https://datregu.github.io/f4t-prototype-app/bar/` muestra **F4T Pub**, un bar de pixel art inspirado en los ambientes nocturnos de VA-11 Hall-A, con gráficos propios dibujados en Canvas: barra, botellas retroiluminadas, taburetes, reservado, terminal, gato y ciudad lluviosa tras la ventana.

- Endpoint de desarrollo en F4T: `https://datregu.github.io/f4t-prototype-app/bar`.
- La raíz y `chat-v4` también apuntan al diseño actual. Todas las personas deben entrar en la misma sesión de la app.
- La decoración está fuera de la zona de paso; no hay interacción con muebles.
- El escenario se dibuja una vez y se reutiliza en cada fotograma. La lluvia se anima sobre el fondo y respeta la preferencia del sistema de reducir movimiento.
- Los perfiles y sus nombres se muestran con texto claro sobre fondo oscuro, y los globos tienen fondo claro para facilitar la lectura.
- No se utilizan imágenes, música ni sprites del juego de referencia. La música y el vídeo se reproducen exclusivamente con el reproductor oficial de YouTube.

### Sala ampliada

El escenario mide 1200 × 850 píxeles lógicos y la zona de paso es de 980 × 446, aproximadamente tres veces el área anterior de 740 × 196. La página puede ocupar hasta 1440 píxeles de ancho y mantiene el escenario completo visible sin desplazamiento horizontal en móvil.

Hay un segundo reservado junto a la pared derecha. Los nuevos participantes se distribuyen entre 48 posiciones de entrada y se evitan las posiciones ya ocupadas cuando hay un hueco libre. Esto distribuye las entradas; no fija un límite de participantes ni impide que después caminen hasta el mismo sitio. Nombres, globos y clics se sitúan en función de las dimensiones reales del canvas.

Todas las personas deben recargar la app para usar las mismas dimensiones de la sala. El botón de volver al centro ahora lleva al punto `(600, 560)`.

## Jukebox y TV compartida

1. Escribe una canción, artista o vídeo y pulsa **Buscar en YouTube**. La búsqueda se abre en una pestaña de YouTube; no hay búsqueda interna ni se necesita una clave API. El navegador o el iframe de F4T deben permitir abrir esa pestaña; también puedes copiar un enlace de una pestaña de YouTube que ya tengas abierta.
2. Copia el enlace de un vídeo y pégalo en **Ponlo para todos**. Admite enlaces `watch`, `youtu.be`, `shorts`, `live` y `embed`, además de un ID de vídeo de 11 caracteres. Respeta las marcas de inicio `t` y `start`.
3. Pulsa **Poner en la TV**. Cada participante reproduce su propia copia del mismo vídeo en la TV del pub. No se retransmite el audio ni se comparte una pantalla.
4. Cada persona puede usar **Activar sonido**, volumen y **Sincronizarme**. El navegador puede bloquear el inicio automático con sonido y pedir una acción manual.

La TV está sobre la pared del bar en pantallas grandes. En pantallas estrechas pasa debajo de la habitación para mantener el reproductor de YouTube visible, con un área de al menos 200 × 200 píxeles. La máquina junto a la barra lleva a los controles de la jukebox.

### Estado compartido

- Todos pueden pedir un vídeo, pausa, reproducción o reinicio. El OWNER valida las peticiones y envía el estado autorizado a la sesión.
- El estado incluye ID del vídeo, posición, reproducción/pausa y una revisión creciente. Se rechazan estados enviados por invitados, revisiones anteriores y valores inválidos.
- Durante la reproducción, el OWNER envía su posición cada tres segundos. Los invitados corrigen diferencias de más de dos segundos. Es una sincronización aproximada: el búfer, la conexión y los anuncios pueden causar diferencias.
- Al entrar o recargar, un invitado solicita el estado actual al OWNER. Si el OWNER sale, no se inventa una transferencia de propiedad: el vídeo continúa localmente y se deshabilitan los controles compartidos hasta abrir una sesión nueva.
- Los controles nativos de reproducción y pausa del OWNER también se comparten; las búsquedas de posición del OWNER se reflejan en la siguiente actualización. En invitados, usa los botones de la jukebox para cambiar la reproducción de todos.
- Sonido y volumen son locales. La app silencia inmediatamente la TV al minimizarse y conserva la preferencia de sonido para la vista normal. No guarda selecciones ni volumen entre sesiones.
- La API de YouTube solo se carga al elegir un vídeo. No se piden cuentas, registros ni claves a los participantes. Los vídeos que YouTube no permita insertar muestran un aviso para elegir otro.

Referencias de integración: [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference) y [parámetros y dimensiones del reproductor](https://developers.google.com/youtube/player_parameters).

## Ajuste al iframe y pantalla completa

Dentro de F4T, el pub ocupa automáticamente el 100% del ancho y el alto de su iframe, desde el punto `(0, 0)`, sin pulsar ningún botón. Se ocultan la cabecera, la introducción y el pie de la página de presentación. No hay un ancho máximo ni márgenes exteriores en esta vista. La sala conserva su proporción y la TV mantiene un área de reproducción de al menos 200 × 200 píxeles.

- A partir de 760 píxeles de ancho y con altura suficiente se usa una columna lateral adaptable para TV y jukebox, con el chat fijo bajo la sala. La jukebox tiene desplazamiento independiente.
- En contenedores estrechos o bajos se usa una vista vertical con desplazamiento y barra superior fija. Los controles táctiles permanecen sobre la sala.
- El diseño se recalcula cuando F4T cambia el tamaño de su iframe. No cambia el tamaño del contenedor ni accede al documento de F4T.
- **⛶ Pantalla completa** sigue disponible si F4T concede permiso a su iframe y el navegador soporta la API. Si no concede el permiso, el botón se deshabilita y la vista ya aparece **Ajustada al iframe**.
- Al salir de pantalla completa con **Salir** o Escape se vuelve a la vista ajustada al iframe. Escape por sí solo no quita el ajuste automático. Al minimizar F4T se abandona la pantalla completa nativa, manteniendo el ajuste al contenedor pequeño y el silencio de la TV.
- Fuera de F4T se conserva la página normal de presentación; el botón permite usar pantalla completa o la vista ampliada de la página si la API se rechaza.
- Los cambios de vista son locales. No modifican posiciones compartidas, identificadores o reproducción, ni mueven o recrean el iframe de YouTube.

Referencia: [Fullscreen API](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API).

## Mi avatar · UC-001 (SDD)

La especificación del caso de uso y sus criterios están en [specs/001-avatar-appearance/spec.md](specs/001-avatar-appearance/spec.md), con [plan](specs/001-avatar-appearance/plan.md), [tareas](specs/001-avatar-appearance/tasks.md) y [evidencias](specs/001-avatar-appearance/verification.md).

1. Abre **Mi avatar** desde la barra del pub.
2. Elige entre tres peinados, seis colores de pelo, seis tonos de piel, tres camisetas con seis colores, vestido gótico, tres zapatillas, gafas rectangulares o redondas y barba o perilla. Todas las combinaciones están disponibles.
3. Gira la vista previa o activa **Ver andando**. El personaje de la sala no cambia hasta guardar.
4. Pulsa **Guardar aspecto** para aplicarlo, guardarlo en el dispositivo y compartirlo en la sesión. Cancelar o Escape descartan el borrador.
5. En **Lleva tu aspecto a otro dispositivo**, usa Exportar/Copiar o pega un código e impórtalo. Importar carga un borrador; guarda para aplicarlo.

Sólo se guarda la configuración visual, con esquema `version:1`, en `f4t-pub.avatar.v1`. No se guarda ningún ID, nombre o historial de F4T. El navegador puede separar el almacenamiento dentro de F4T del usado al abrir GitHub Pages directamente. El código portable permite trasladar el diseño entre contextos y dispositivos.

Si el navegador bloquea el almacenamiento o no hay espacio, el aspecto se aplica en la sesión y el editor avisa de que hay que exportarlo para conservarlo. Los datos dañados o incompatibles se sustituyen en memoria por el aspecto inicial; no bloquean la app.

La sala y la vista previa usan el mismo dibujante (`avatar.js`). Los mensajes `APPEARANCE` comparten sólo el diseño confirmado, validado contra el catálogo y atribuido al `from` de F4T. Se envían al guardar, inicializar la sesión o responder a quien se incorpora; no se incluyen en cada actualización de movimiento.

## Verificación

`node --check app.js`, `node --check free4talk.js` y `node --check jukebox.js` y `node --check fullscreen.js`, `node --check avatar.js` y `node --check appearance.js` comprueban la sintaxis.

La prueba `tests/multiplayer.cjs` utiliza Playwright y Chromium para simular el padre de F4T con dos participantes y perfiles, dentro de iframes con `sandbox="allow-scripts allow-same-origin"` sin `allow-forms`. Comprueba envío con Enter y botón, nombres, sincronización, incorporación tras recarga, 14 avatares en la sala ampliada, clics en las zonas nuevas, regreso al centro, salida, texto literal, expiración del globo, teclado al escribir y vista móvil. No accede a salas ni cuentas reales.

Para ejecutarla con Playwright instalado en una carpeta temporal:

```bash
npm install --prefix /tmp/f4t-browser-check --no-package-lock playwright
NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/multiplayer.cjs
APP_ENTRY=bar/index.html NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/multiplayer.cjs
NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/jukebox.cjs
NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/fullscreen.cjs
node tests/avatar-model.cjs
NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/appearance.cjs
```

Usa `/usr/bin/chromium` por defecto; puedes indicar otro ejecutable mediante `CHROME_PATH`. La comprobación final con dos personas dentro de una sala real de F4T sigue siendo necesaria.

La prueba `tests/jukebox.cjs` simula la API oficial de YouTube y dos participantes. Comprueba búsqueda externa, validación de enlaces, selección por invitado, autoridad del OWNER, pausa, reinicio, volumen local, silencio al minimizar, recuperación tras recarga, bloqueo de autoplay, errores del proveedor y dimensiones de la TV. No reproduce audio ni contacta con YouTube.

Se ha comprobado además la carga del reproductor real y la reproducción de un vídeo de prueba desde localhost. La integración con dos personas reales dentro de F4T debe verificarse en la sala.

La prueba `tests/fullscreen.cjs` usa la Fullscreen API real de Chromium dentro de un iframe permitido y verifica el ajuste automático a un iframe sin permiso de fullscreen, incluyendo tamaños de 1200 × 700, 840 × 600 y 640 × 900. Comprueba salida con botón y Escape, foco, restauración del desplazamiento, rechazo de la API, chat, redimensionado, dimensiones de TV, minimizado y controles táctiles. La prueba de jukebox verifica que entrar y salir no recrea el reproductor ni cambia el sonido local.

`tests/avatar-model.cjs` comprueba catálogo, esquema, persistencia, corrupción y códigos portables. `tests/appearance.cjs` utiliza tres contextos de navegador aislados para verificar borrador, guardar/cancelar, persistencia tras recarga, importación entre dispositivos, aspecto remoto y nuevas incorporaciones, cambios de ID temporal, errores de almacenamiento, copia manual, móvil y Escape con el editor en pantalla completa.

### Sentarse en F4T Pub (v0.12)

Hay cuatro taburetes y dos plazas en cada sofá. Selecciona una plaza libre con clic, toque o Tab y Enter/Espacio: tu avatar se acerca por el suelo y pide sentarse al llegar. Durante el trayecto la plaza sigue libre; si otra persona llega antes, verás «Esta plaza está ocupada». Usa «Levantarse», las teclas de movimiento o un clic en el suelo para volver a caminar. Para cambiar de plaza, levántate primero. Abrir el editor cancela un acercamiento; editar mientras estás sentado conserva tu plaza.

La ocupación es temporal. El OWNER coordina mensajes `SEAT_HELLO`, `SEAT_REQUEST`, `SEAT_RELEASE`, `SEAT_STATE` y `SEAT_RESULT` mediante el puente de F4T. Solo sus estados válidos se aceptan; revisiones y épocas distinguen cambios y reinicios. No se guarda ningún asiento en el aspecto, el código portable o el almacenamiento local. Una nueva sesión empieza vacía; recargar una app consulta las plazas de la sesión vigente.

Si una petición no recibe respuesta durante cinco segundos, la app informa y resincroniza antes de admitir otra. «Sincronizar asientos» permite reintentar. Si sale el OWNER, los avatares vuelven al suelo y pueden caminar; hay que reabrir la sesión de la app para volver a sentarse. Todos deben usar una versión compatible. En vista previa local la propia app coordina un único avatar, sin backend adicional.

Pruebas de asientos: `node tests/seating-model.cjs` y `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/seating.cjs` (Playwright y Chromium en el entorno de desarrollo). El segundo comando usa tres contextos independientes y un padre F4T simulado, sin conexiones externas. Las pruebas de jukebox también comprueban que sentarse y levantarse preservan el reproductor, el avance del vídeo y el sonido local. La validación con dos usuarios reales en Free4Talk sigue pendiente; v0.12 se publica para permitir esa prueba.

### Acciones del propio avatar (v0.13)

Haz clic o toca el cuerpo de tu avatar para abrir tres acciones: 👋 Saludar, 💃 Bailar y 💤 Ausente. También puedes enfocar «Acciones de mi avatar» con Tab, abrir con Enter/Espacio y recorrer los botones con Tab. Escape cierra el menú antes de salir de pantalla completa; tocar fuera o elegir una acción también lo cierra. El botón «Mi avatar» de la barra sigue abriendo el editor de aspecto y queda fuera de este menú.

El saludo dura tres segundos y admite una activación por segundo. Bailar inicia o detiene el baile y se cancela al ordenar caminar, reiniciar posición o elegir asiento. Desde una plaza, primero solicita levantarse y espera su liberación confirmada. Ausente se activa y quita manualmente: caminar, saludar o bailar no lo desactivan y no cambia tu voz ni el sonido de la TV. Se pueden combinar ausencia, baile y saludo.

Los estados se comparten solo entre participantes de la app; un nuevo participante recibe baile y ausencia vigentes sin repetir saludos pasados. Recargar inicia tus acciones desactivadas; no se guardan en el navegador ni en los códigos de aspecto. Los mensajes `AVATAR_ACTION_HELLO` y `AVATAR_ACTION_STATE` usan el remitente, revisiones e intercambio correlacionado para descartar duplicados y estados antiguos. No dependen del OWNER para los gestos individuales. Con movimiento reducido se muestran indicadores estáticos equivalentes.

Pruebas de acciones: `node tests/avatar-actions-model.cjs`, `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/avatar-actions.cjs` y `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/avatar-actions-render.cjs`. La integración usa tres navegadores independientes y un padre F4T simulado; las capturas y resultados se encuentran en `openspec/changes/avatar-action-menu/verification.md`. La prueba real en la sala queda para después de publicar v0.13.


## Estilo chibi · UC-002

Desde v0.14, los avatares usan ilustración vectorial original de F4T Pub: cabeza grande, ojos expresivos, curvas suaves y prendas por capas con detalles de neón. El estilo homenajea la estética de mundos sociales clásicos, sin reutilizar imágenes, sprites, logotipos o ropa de Ameba Pico. Se sustituye el dibujo anterior en la sala y en la vista previa; no hay que volver a guardar el aspecto.

Se conservan los tres peinados, las tres camisetas y sus colores, tonos de piel y pelo, vestido gótico, zapatillas, gafas, barba y perilla. Frente, espalda y perfiles siguen funcionando al caminar, sentarse, saludar y bailar. Las formas se dibujan mediante curvas de Canvas 2D y comparten el renderer del editor; la zona pulsable se amplía al nuevo contorno sin cambiar el tamaño lógico del mundo ni la ocupación de los asientos.

Los aspectos anteriores mantienen el esquema `version:1`, la clave `f4t-pub.avatar.v1`, los códigos `F4TPUB1:` y el protocolo de apariencia. No se migran ni se borran preferencias. Es necesario recargar la app para que cada participante cargue el nuevo dibujo.

El caso de uso y sus criterios están en [la especificación UC-002](openspec/changes/refresh-avatar-chibi-style/specs/avatar-visual-style/spec.md), con [diseño](openspec/changes/refresh-avatar-chibi-style/design.md), [tareas](openspec/changes/refresh-avatar-chibi-style/tasks.md) y [verificación](openspec/changes/refresh-avatar-chibi-style/verification.md). `NODE_PATH=/tmp/f4t-browser-check/node_modules node tests/avatar-style.cjs` verifica las opciones, direcciones, poses, suavizado y compatibilidad y genera las láminas visuales.

Las gafas incluyen la opción **De pasta**, con montura negra gruesa y patillas a juego, combinable con el resto del catálogo. Se guarda y comparte como las demás opciones de aspecto.
