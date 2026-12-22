// ── AUDIO: el sonido y su análisis en vivo ────────────────────────────────
export const audio = new Audio();
audio.crossOrigin = 'anonymous';
audio.preload = 'auto';

let ctxAudio = null, analizador = null, salida = null, datos = null;
export function asegurarAudioContext() {
    if (ctxAudio) { if (ctxAudio.state !== 'running') ctxAudio.resume().catch(() => { }); return; }
    try {
        ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
        analizador = ctxAudio.createAnalyser();
        analizador.fftSize = 1024; analizador.smoothingTimeConstant = .78;
        ctxAudio.createMediaElementSource(audio).connect(analizador);
        salida = ctxAudio.createGain(); analizador.connect(salida).connect(ctxAudio.destination);
        datos = new Uint8Array(analizador.frequencyBinCount);
    } catch (e) { console.warn('Sin análisis de audio en vivo (la onda quedará quieta):', e); }
}

/** Para sonidos que acompañan a la música, como el ronroneo de Misha */
export const contextoAudio = () => { asegurarAudioContext(); return ctxAudio; };
/** Baja la música un momento (1 = normal) sin tocar el volumen elegido */
export const atenuarMusica = n => salida?.gain.setTargetAtTime(n, ctxAudio.currentTime, .35);

// Se llama dentro del toque en la huella: Safari y los celulares solo dan
// permiso de sonido si se pide en ese mismo instante.
let arrancada = false;
export const marcarArrancada = () => { arrancada = true; };
export function prepararAudio() {
    asegurarAudioContext();
    const mudo = audio.muted;
    audio.muted = true;
    audio.play().then(() => { if (!arrancada) { audio.pause(); audio.currentTime = 0; } }, () => { }).finally(() => { audio.muted = mudo; });
}

// Golpe de graves 0..1: el sol y su corona laten con la música
let graves = 0;
export const nivelMusica = () => graves;

/** Lee el sonido de este instante. Devuelve las frecuencias, o null si no suena nada. */
export function medirAudio() {
    const sonando = !audio.paused && analizador;
    if (sonando) {
        analizador.getByteFrequencyData(datos);
        let b = 0; for (let i = 1; i < 7; i++) b += datos[i];
        graves += (Math.pow(b / 6 / 255, 2.4) - graves) * .25;
    } else graves *= .94;
    return sonando ? datos : null;
}
