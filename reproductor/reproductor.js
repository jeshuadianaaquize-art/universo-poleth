// ── REPRODUCTOR DE MÚSICA ─────────────────────────────────────────────────
// Punto de entrada: une las piezas y deja lista la primera canción.
//   catalogo      la lista de canciones (lo único que se edita a menudo)
//   canciones     nombres limpios y orden de reproducción
//   audio         el sonido y su análisis
//   onda          barra de progreso animada
//   lista         panel con búsqueda y favoritas
//   reproduccion  sonar, pausar, siguiente, aleatorio, repetir
//   controles     volumen, minimizar, teclado
//   letras        letras sincronizadas
import { audio } from './audio.js';
import { animarOnda } from './onda.js';
import { filtrarLista, ordenarLista } from './lista.js';
import { cargarCancion, pintarRepetir } from './reproduccion.js';
import { pintarVolumen } from './controles.js';
import { inicializarLetras } from './letras.js';

inicializarLetras(audio);
ordenarLista(); filtrarLista(); pintarRepetir(); pintarVolumen();
cargarCancion(0, false);
animarOnda();

export { cargarCancion };
export { nivelMusica, prepararAudio } from './audio.js';
