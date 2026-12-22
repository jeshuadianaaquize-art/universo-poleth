// ── REPRODUCCIÓN: cargar, sonar, pasar de canción, aleatorio y repetir ────
import { $, barra, guardar, leer } from './comun.js';
import { audio, asegurarAudioContext, marcarArrancada } from './audio.js';
import { canciones, cola, mezclar } from './canciones.js';
import { perfilDe, pintarTiempo } from './onda.js';
import { cuandoElija, ordenarLista, resaltar, seguirActual } from './lista.js';
import { letrasCancionCambiada } from './letras.js';

const btnPlay = $('btn-play'), btnShuffle = $('btn-shuffle'), btnRepeat = $('btn-repeat');
const tituloEl = $('song-title'), artistaEl = $('song-artist');

let aleatorio = false;
let repetir = leer('repetir') || 'no';        // no · todas · una
let quiereSonar = false;                       // lo que pidió la persona (no lo que logra el navegador)
let fallosSeguidos = 0;

export function sonar() {
    quiereSonar = true; asegurarAudioContext();
    audio.play().catch(e => { if (e.name === 'NotAllowedError') quiereSonar = false; });
}
export function pausar() { quiereSonar = false; audio.pause(); }
export function alternar() { if (audio.paused) sonar(); else pausar(); }

export function cargarCancion(paso, autoplay) {
    cola.posicion = (cola.posicion + paso + cola.orden.length) % cola.orden.length;
    cola.indice = cola.orden[cola.posicion];
    const c = canciones[cola.indice];
    const url = new URL(c.archivo.split('/').map(encodeURIComponent).join('/'), document.baseURI).href;
    if (autoplay) marcarArrancada();
    if (audio.src !== url) audio.src = url; else if (autoplay) audio.currentTime = 0;

    const span = tituloEl.firstElementChild; span.textContent = c.titulo; artistaEl.textContent = c.artista;
    tituloEl.classList.remove('largo');
    requestAnimationFrame(() => {
        const sobra = span.offsetWidth - tituloEl.clientWidth;
        if (sobra > 4) { tituloEl.style.setProperty('--corre', `-${sobra + 18}px`); tituloEl.style.setProperty('--dur', `${5 + sobra / 22}s`); tituloEl.classList.add('largo'); }
    });
    perfilDe(c.nombre); pintarTiempo(); resaltar();
    seguirActual();
    if ('mediaSession' in navigator && window.MediaMetadata) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: c.titulo, artist: c.artista || 'Universo Poleth', album: 'Para Poleth ✨', artwork: [{ src: new URL('imagenes/web/planeta_poleth.webp', document.baseURI).href, type: 'image/webp' }] });
    }
    letrasCancionCambiada(c.nombre);
    if (autoplay) sonar();
}
// Al terminar la lista se detiene, salvo que esté activado "repetir todas"
export function siguiente(porFinal) {
    if (porFinal && repetir === 'una') { audio.currentTime = 0; sonar(); return; }
    if (porFinal && repetir === 'no' && cola.posicion === cola.orden.length - 1) { cargarCancion(1, false); quiereSonar = false; return; }
    cargarCancion(1, porFinal || quiereSonar);
}
// "Anterior" vuelve al principio si la canción ya va avanzada, como en Spotify
export function anterior() { if (audio.currentTime > 4) { audio.currentTime = 0; pintarTiempo(); } else cargarCancion(-1, quiereSonar); }

// El botón refleja lo que de verdad pasa con el audio (también si se pausa
// desde los audífonos, la pantalla de bloqueo o una llamada).
function pintarEstado() {
    const si = !audio.paused; barra.classList.toggle('sonando', si); btnPlay.setAttribute('aria-label', si ? 'Pausar' : 'Reproducir');
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = si ? 'playing' : 'paused';
}
audio.addEventListener('play', pintarEstado);
audio.addEventListener('pause', pintarEstado);
audio.addEventListener('playing', () => { fallosSeguidos = 0; barra.classList.remove('cargando'); });
audio.addEventListener('waiting', () => barra.classList.add('cargando'));
audio.addEventListener('ended', () => siguiente(true));
audio.addEventListener('error', () => {
    barra.classList.remove('cargando');
    console.warn('No se pudo reproducir', audio.src);
    artistaEl.textContent = 'No se pudo cargar esta canción';
    // Si una falla, sigue con la próxima; tras 4 seguidas se asume que no hay red
    if (quiereSonar && ++fallosSeguidos < 4) setTimeout(() => { if (quiereSonar) cargarCancion(1, true); }, 900);
});

btnPlay.addEventListener('click', alternar);
$('btn-next').addEventListener('click', () => siguiente(false));
$('btn-prev').addEventListener('click', anterior);
btnShuffle.addEventListener('click', () => {
    aleatorio = !aleatorio; btnShuffle.classList.toggle('active', aleatorio); btnShuffle.setAttribute('aria-pressed', aleatorio);
    if (aleatorio) { cola.orden = mezclar(cola.orden); cola.posicion = 0; ordenarLista(); cargarCancion(0, true); }   // arranca directo con una al azar
    else { cola.orden = canciones.map((_, i) => i); cola.posicion = cola.indice; ordenarLista(); resaltar(); }
});
export function pintarRepetir() {
    btnRepeat.classList.toggle('active', repetir !== 'no'); btnRepeat.classList.toggle('una', repetir === 'una');
    const t = { no: 'Repetir: no', todas: 'Repetir: toda la lista', una: 'Repetir: esta canción' }[repetir]; btnRepeat.title = t; btnRepeat.setAttribute('aria-label', t);
}
btnRepeat.addEventListener('click', () => { repetir = { no: 'todas', todas: 'una', una: 'no' }[repetir] || 'no'; guardar('repetir', repetir); pintarRepetir(); });

// Al elegir una canción de la lista se reproduce enseguida
cuandoElija(() => cargarCancion(0, true));
