// ── DATOS BÁSICOS QUE USA TODO EL UNIVERSO ────────────────────────────────
// La versión se cambia en index.html (window.APP_VERSION).
export const V = window.APP_VERSION;
export const $ = id => document.getElementById(id);
export const esMovil = window.matchMedia('(pointer: coarse)').matches;
