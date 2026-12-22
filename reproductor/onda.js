// ── ONDA Y BARRA DE PROGRESO ──────────────────────────────────────────────
import { $, barra } from './comun.js';
import { audio, medirAudio } from './audio.js';

// Un solo canvas en lugar de 60 elementos cambiando de alto en cada frame.
const lienzo = $('waveform-bar');
const BARRAS = 64, forma = new Float32Array(BARRAS), vivo = new Float32Array(BARRAS);
const pincel = lienzo.getContext('2d');
let anchoL = 0, altoL = 0, arrastrando = null, sobre = null, sucio = true;
export const refrescarOnda = () => { sucio = true; };

export function perfilDe(nombre) {      // cada canción tiene su propia silueta, siempre la misma
    let s = 7; for (const ch of nombre) s = (s * 31 + ch.charCodeAt(0)) % 2147483647;
    const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const f1 = 2 + az() * 3, f2 = 7 + az() * 8, p1 = az() * 6.3, p2 = az() * 6.3;
    for (let i = 0; i < BARRAS; i++) {
        const t = i / BARRAS, borde = Math.min(1, t * 9 + .3, (1 - t) * 9 + .3);
        forma[i] = Math.max(.14, borde * (.46 + .22 * Math.sin(t * f1 * 6.3 + p1) + .14 * Math.sin(t * f2 * 6.3 + p2) + (az() - .5) * .38));
    }
    sucio = true;
}
new ResizeObserver(() => {
    const d = Math.min(2, window.devicePixelRatio || 1);
    anchoL = lienzo.clientWidth; altoL = lienzo.clientHeight;
    lienzo.width = Math.round(anchoL * d); lienzo.height = Math.round(altoL * d);
    pincel.setTransform(d, 0, 0, d, 0, 0); sucio = true;
}).observe(lienzo);

export function animarOnda() {
    requestAnimationFrame(animarOnda);
    const datos = medirAudio();
    let mueve = false;
    for (let i = 0; i < BARRAS; i++) {
        let destino = 0;
        if (datos) {             // escala logarítmica: cada barra cubre un rango que el oído percibe parejo
            const n = datos.length, a = Math.floor(Math.pow(n, i / BARRAS)), z = Math.max(a + 1, Math.floor(Math.pow(n, (i + 1) / BARRAS)));
            let suma = 0; for (let j = a; j < z && j < n; j++) suma += datos[j];
            destino = Math.min(1, suma / (z - a) / 255 * (1 + i / BARRAS * 2.2));
        }
        const d = destino - vivo[i]; vivo[i] += d * .3; if (Math.abs(d) > .004) mueve = true;
    }
    if (!(mueve || sucio) || !anchoL || barra.classList.contains('mini')) return;
    sucio = false;

    const avance = arrastrando ?? (audio.duration ? audio.currentTime / audio.duration : 0);
    const paso = anchoL / BARRAS, w = Math.max(2, paso - 2.2);
    pincel.clearRect(0, 0, anchoL, altoL);
    for (let i = 0; i < BARRAS; i++) {
        const h = Math.max(3, altoL * Math.min(1, forma[i] * .55 + vivo[i] * .62 * (.45 + forma[i]))), t = (i + .5) / BARRAS;
        pincel.fillStyle = t <= avance ? '#ff8cc6' : sobre !== null && t <= sobre ? 'rgba(255,190,225,.5)' : 'rgba(255,190,225,.24)';
        pincel.beginPath();
        if (pincel.roundRect) pincel.roundRect(i * paso + 1, (altoL - h) / 2, w, h, w / 2); else pincel.rect(i * paso + 1, (altoL - h) / 2, w, h);
        pincel.fill();
    }
}

const tiempo = s => !isFinite(s) ? '0:00' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const fraccionDe = e => { const r = lienzo.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
export function pintarTiempo() {
    const d = audio.duration || 0, t = arrastrando !== null ? arrastrando * d : audio.currentTime;
    $('time-current').textContent = tiempo(t); $('time-total').textContent = tiempo(d);
    lienzo.setAttribute('aria-valuenow', d ? Math.round(t / d * 100) : 0);
    lienzo.setAttribute('aria-valuetext', `${tiempo(t)} de ${tiempo(d)}`);
    sucio = true;
}
lienzo.addEventListener('pointerdown', e => { if (!audio.duration) return; lienzo.setPointerCapture(e.pointerId); arrastrando = fraccionDe(e); pintarTiempo(); });
lienzo.addEventListener('pointermove', e => { sobre = fraccionDe(e); if (arrastrando !== null) arrastrando = sobre; pintarTiempo(); });
lienzo.addEventListener('pointerleave', () => { sobre = null; sucio = true; });
lienzo.addEventListener('pointerup', () => { if (arrastrando === null) return; audio.currentTime = arrastrando * audio.duration; arrastrando = null; pintarTiempo(); });
lienzo.addEventListener('pointercancel', () => { arrastrando = null; pintarTiempo(); });
export const saltar = s => { if (audio.duration) { audio.currentTime = Math.min(audio.duration - .1, Math.max(0, audio.currentTime + s)); pintarTiempo(); } };

audio.addEventListener('timeupdate', () => { if (arrastrando === null) pintarTiempo(); });
audio.addEventListener('loadedmetadata', pintarTiempo);
