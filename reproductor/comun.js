// ── LO QUE COMPARTEN LAS PIEZAS DEL REPRODUCTOR ───────────────────────────
export const $ = id => document.getElementById(id);
export const barra = $('music-bar');

// Preferencias que se recuerdan entre visitas (volumen, repetir)
export const guardar = (k, v) => { try { localStorage.setItem('poleth-' + k, v); } catch { } };
export const leer = k => { try { return localStorage.getItem('poleth-' + k); } catch { return null; } };
