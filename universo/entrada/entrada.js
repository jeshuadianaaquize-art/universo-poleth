// ── ENTRADA: tocar la huella y big bang ───────────────────────────────────
import { $ } from '../nucleo/config.js';
import { iniciarVuelo } from '../nucleo/camara.js';
import { cargarCancion, prepararAudio } from '../../reproductor/reproductor.js';
import { prepararRonroneo } from '../gatitos/ronroneo.js';
import { crearHuella } from './huella.js';

let alEntrar = () => { };
/** Qué hacer cuando empieza el universo, al final del efecto de la huella */
export const cuandoToque = f => { alEntrar = f; };

const boton = $('fp-btn'), pantalla = $('pantalla-inicio'), bigbang = $('bigbang'), envoltura = $('fingerprint-wrap');
const calma = window.matchMedia('(prefers-reduced-motion: reduce)');
let huella = null, tocada = false;
/** Se espera durante la carga. Si el efecto falla, se entra igual sin él. */
export const huellaLista = crearHuella().then(h => { huella = h; }, e => { console.warn('Sin efecto de huella', e); envoltura.classList.add('simple'); });

function tocar() {
    if (tocada) { huella?.saltar(); return; }
    tocada = true; envoltura.classList.add('leyendo'); boton.setAttribute('aria-disabled', 'true');
    prepararAudio();              // el permiso de audio hay que pedirlo dentro del propio toque
    prepararRonroneo();
    navigator.vibrate?.(30);
    if (huella && !calma.matches) huella.tocar(lanzarBigBang); else setTimeout(lanzarBigBang, 700);
}
boton.addEventListener('click', tocar);
pantalla.addEventListener('click', e => { if (tocada && !boton.contains(e.target)) huella?.saltar(); });
boton.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) tocar(); } });

function lanzarBigBang() {
    alEntrar();                   // el universo ya está moviéndose detrás del destello
    cargarCancion(0, true);
    bigbang.style.display = 'block'; void bigbang.offsetWidth;
    bigbang.style.transition = 'opacity .3s ease-in'; bigbang.style.opacity = '1';
    setTimeout(() => {
        pantalla.style.display = 'none'; huella?.terminar(); huella = null;
        bigbang.style.transition = 'opacity 1.6s ease-out, transform 2s ease-out';
        bigbang.style.transform = 'scale(3)'; bigbang.style.opacity = '0';
        iniciarVuelo();
        setTimeout(() => { bigbang.style.display = 'none'; }, 1900);
    }, 340);
    $('music-bar').classList.add('visible');
}
