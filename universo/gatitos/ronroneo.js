// ── EL RONRONEO DE MISHA ──────────────────────────────────────────────────
// Una grabación real: sonidos/ronroneo.wav (créditos en sonidos/creditos.txt). Para usar
// otra, basta con reemplazar ese archivo. Suena por encima de la música, que
// baja un poco mientras tanto, y respeta el volumen del reproductor.
import { atenuarMusica, audio, contextoAudio } from '../../reproductor/audio.js';

const VOLUMEN = .75;
let descarga = null, suena = null, turno = 0;
/** Se descarga una sola vez; llamarla antes evita la espera del primer toque */
export function prepararRonroneo() {
    const ctx = contextoAudio();
    if (ctx) descarga ??= fetch(`./sonidos/ronroneo.wav?v=${window.APP_VERSION}`)
        .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b))
        .catch(e => { console.warn('No se pudo cargar el ronroneo', e); descarga = null; return null; });
    return descarga;
}
export function callar() {
    turno++;
    if (!suena) return;
    const { fuente, nivel, ctx } = suena, t = ctx.currentTime; suena = null;
    nivel.gain.cancelScheduledValues(t); nivel.gain.setTargetAtTime(0, t, .12); fuente.stop(t + .7);
    atenuarMusica(1);
}
export async function ronronear() {
    const ctx = contextoAudio();
    if (!ctx || audio.muted || !audio.volume) return;
    callar();
    const mio = turno, buffer = await prepararRonroneo();
    if (!buffer || mio !== turno) return;        // mientras cargaba se pidió otra cosa
    const fuente = ctx.createBufferSource(), nivel = ctx.createGain();
    fuente.buffer = buffer; fuente.connect(nivel).connect(ctx.destination);
    nivel.gain.setValueAtTime(VOLUMEN * audio.volume, ctx.currentTime);
    const este = suena = { fuente, nivel, ctx };
    atenuarMusica(.5);
    fuente.onended = () => { nivel.disconnect(); if (suena === este) { suena = null; atenuarMusica(1); } };
    fuente.start();
}
