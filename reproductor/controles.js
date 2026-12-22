// ── CONTROLES: volumen, minimizar, teclado y botones del sistema ──────────
import { $, barra, guardar, leer } from './comun.js';
import { audio } from './audio.js';
import { refrescarOnda, saltar } from './onda.js';
import { abrirLista } from './lista.js';
import { alternar, anterior, pausar, siguiente, sonar } from './reproduccion.js';

// ── VOLUMEN Y MINIMIZAR ───────────────────────────────────────────────────
const rango = $('rango-volumen'), btnMute = $('btn-mute');
export function pintarVolumen() { btnMute.classList.toggle('mudo', audio.muted || audio.volume === 0); rango.value = audio.muted ? 0 : Math.sqrt(audio.volume); }
{ const v = parseFloat(leer('volumen')); if (v > 0 && v <= 1) audio.volume = v; }
rango.addEventListener('input', () => { audio.muted = false; audio.volume = rango.value ** 2; if (audio.volume > 0) guardar('volumen', audio.volume); pintarVolumen(); });
const silenciar = () => { audio.muted = !audio.muted; if (!audio.muted && audio.volume === 0) audio.volume = .5; pintarVolumen(); };
btnMute.addEventListener('click', silenciar);
export function minimizar() {
    const mini = barra.classList.toggle('mini'); abrirLista(false); refrescarOnda();
    $('btn-minimizar').setAttribute('aria-label', mini ? 'Mostrar reproductor completo' : 'Minimizar reproductor');
}
$('btn-minimizar').addEventListener('click', minimizar);
$('mb-disco').addEventListener('click', minimizar);

// ── TECLADO Y CONTROLES DEL SISTEMA ───────────────────────────────────────
document.addEventListener('keydown', e => {
    if (!barra.classList.contains('visible') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') return abrirLista(false);
    if (e.target.matches?.('input')) return;
    const enBoton = e.target.matches?.('button'), k = e.key.toLowerCase();
    if (k === ' ') { if (enBoton) return; e.preventDefault(); alternar(); }
    else if (k === 'arrowright') { e.preventDefault(); e.shiftKey ? siguiente(false) : saltar(5); }
    else if (k === 'arrowleft') { e.preventDefault(); e.shiftKey ? anterior() : saltar(-5); }
    else if (k === 'm') minimizar();
    else if (k === 'l') $('btn-lyrics').click();
});
if ('mediaSession' in navigator) {
    const acciones = {
        play: sonar, pause: pausar, nexttrack: () => siguiente(false), previoustrack: anterior,
        seekbackward: () => saltar(-10), seekforward: () => saltar(10), seekto: d => { audio.currentTime = d.seekTime; }
    };
    for (const [a, f] of Object.entries(acciones)) { try { navigator.mediaSession.setActionHandler(a, f); } catch { } }
}
