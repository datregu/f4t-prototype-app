# El salón · F4T

Prototipo local de una habitación con un avatar dibujado en Canvas. HTML, CSS y JavaScript, sin dependencias ni compilación.

Abre `index.html` en un navegador moderno. También puedes servir esta carpeta con `python3 -m http.server 8000` y visitar `http://localhost:8000`.

## Controles

- Flechas o WASD para caminar.
- Clic o toque en el suelo para caminar hasta ese punto.
- Cruceta en dispositivos táctiles.
- Botón ↺ para volver al centro.

El avatar permanece dentro del suelo y adapta su dirección y animación al movimiento. Los gráficos se dibujan en el código; las fuentes de Google son opcionales y tienen alternativas locales.

## Prueba dentro de Free4Talk

Con el servidor local activo, abre una sala añadiendo `app-store-dev=true` a sus parámetros. En App Store → Add New App introduce el nombre «El salón», una descripción y el endpoint `http://localhost:8000` (sin `/index.html`). F4T añade automáticamente `/index.html` y `/icon.png`.

La app valida el origen y la ventana del padre y realiza la inicialización `READY` del protocolo. No reproduce audio. Sigue siendo un prototipo individual: no guarda datos ni sincroniza avatares entre participantes.

El endpoint local sirve para pruebas desde este ordenador. La carga en F4T depende de los permisos y las restricciones del navegador; no se ha verificado en la web real. Para compartir la app o publicarla se necesita un alojamiento HTTPS, como GitHub Pages.

## GitHub Pages

1. Sube `index.html`, `style.css`, `app.js`, `free4talk.js`, `icon.png` y `.nojekyll` a la raíz del repositorio `datregu/f4t-prototype-app`. No subas el ZIP: extrae sus archivos primero.
2. En Settings → Pages, elige Deploy from a branch, rama `main`, carpeta `/ (root)` y guarda. La disponibilidad de Pages en repositorios privados depende del plan de GitHub; la publicación oficial en F4T exige un repositorio público.
3. Espera a que GitHub indique que la página está publicada y abre `https://datregu.github.io/f4t-prototype-app/`.
4. En el modo desarrollador de F4T, añade la app con el endpoint `https://datregu.github.io/f4t-prototype-app`.

Los recursos usan rutas relativas, compatibles con el subdirectorio de GitHub Pages. Publicar la página no activa multijugador: cada participante sigue viendo su propio avatar hasta implementar la sincronización.
