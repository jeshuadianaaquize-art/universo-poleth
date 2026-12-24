# Universo Poleth

Un universo 3D con música, la gatita Misha y mensajes escondidos. Es una página estática: no hay que compilar nada, basta con un servidor web.

## Qué hay en cada carpeta

| Carpeta | Contenido |
| --- | --- |
| `index.html` | La página, el número de versión y la lista de archivos |
| `estilos/` | Apariencia: inicio, reproductor, lista, letras, portales y mensajes |
| `reproductor/` | La música: catálogo, audio, onda, lista, controles y letras |
| `universo/main.js` | Arranque y bucle de animación |
| `universo/construir.js` | Crea el universo, parte por parte |
| `universo/nucleo/` | Escena, cámara, carga, entrada y calidad de imagen |
| `universo/cielo/` | Estrellas, nebulosas, galaxias, auroras, fugaces y agujeros negros |
| `universo/astros/` | Sol, planetas, anillos, rocas y el planeta Poleth |
| `universo/gatitos/` | Misha astronauta en 3D (todas las gatitas son ella), su ronroneo y fotos flotantes |
| `universo/mensajes/` | Mensajes escondidos |
| `universo/portales/` | Entrar a un planeta y ver su video |
| `universo/entrada/` | La huella del inicio y Misha de humo |
| `sonidos/` | El ronroneo de Misha |
| `universo/paseo/` | Paseo guiado (opcional, con su botón) |
| `universo/sorpresa/` | Fuegos artificiales y carta al encontrar todos los mensajes |
| `imagenes/` `musica/` `lyrics/` `videos/` | Archivos multimedia |
| `herramientas/` | Lo que genera las imágenes del cielo y los gatitos 3D (la página no lo usa) |

## Cambios frecuentes

- **Mensajes escondidos:** `universo/mensajes/textos.js`
- **Frases del paseo guiado:** `universo/paseo/textos.js`
- **Carta final:** `universo/sorpresa/textos.js`
- **Texto del cartel:** `universo/astros/cartel.js`
- **Canciones:** copia el `.mp3` en `musica/` y anótalo en `reproductor/catalogo.js`. La letra va en `lyrics/` con el mismo nombre y extensión `.txt`
- **Constelaciones:** `universo/cielo/constelaciones-datos.js`. En `constelaciones.js`, `LINEAS` y `NOMBRES` las muestran u ocultan
- **Nebulosas:** `universo/cielo/nebulosas.js` (las que dicen `apagada` no se dibujan)
- **Cuántas fotos de Misha flotan:** `CUANTAS` en `universo/gatitos/fotos.js`
- **Gatitos y dónde están:** `universo/gatitos/disenos.js`
- **Al publicar:** sube el número de `APP_VERSION` en `index.html`. Si creaste un archivo nuevo, agrégalo a la lista que está justo debajo

## Volver a la versión anterior

La página de antes del rediseño (diciembre de 2026) está completa en la rama `version-anterior`. Para verla en tu computadora: `git switch version-anterior`; para regresar a la nueva: `git switch main`.

## Créditos

- `sonidos/ronroneo.wav`: ["Felis silvestris catus purrs"](https://commons.wikimedia.org/wiki/File:Felis_silvestris_catus_purrs.ogg), de Tobias Puderer, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.es) (recortado y ajustado). El crédito es obligatorio: también está en `sonidos/creditos.txt`.
- Constelaciones: posiciones, brillo y color de las estrellas de [d3-celestial](https://github.com/ofrohn/d3-celestial), de Olaf Frohn (licencia BSD).
- `imagenes/web/huella.webp`: huella inventada por `herramientas/huella/huella.py`; no es de ninguna persona.
