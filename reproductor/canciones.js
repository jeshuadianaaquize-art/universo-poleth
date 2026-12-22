// ── CANCIONES Y ORDEN DE REPRODUCCIÓN ─────────────────────────────────────
import { cancionesData } from './catalogo.js';

// Si una canción quedó escrita dos veces en la lista, se deja una sola
// (y sigue siendo favorita si lo era en cualquiera de las dos).
export const canciones = [];
{
    const vistas = new Map();
    for (const c of cancionesData) {
        const previa = vistas.get(c.archivo);
        if (previa) { previa.favorita ||= c.favorita; continue; }
        const nombre = c.archivo.replace('musica/', '').replace(/\.mp3$/i, '');
        // "Artista - Título" → dos renglones; se quitan coletillas de YouTube
        const limpio = nombre.replace(/\s*[([](official|lyrics?|audio|video|hq|traducida)[^)\]]*[)\]]/ig, '').trim();
        const corte = limpio.indexOf(' - ');
        const nueva = {
            ...c, nombre,
            artista: corte > 0 ? limpio.slice(0, corte).trim() : '',
            titulo: corte > 0 ? limpio.slice(corte + 3).trim() : limpio
        };
        vistas.set(c.archivo, nueva); canciones.push(nueva);
    }
}

// Lo que está sonando: el orden de la lista y la posición dentro de él
export const cola = { orden: canciones.map((_, i) => i), posicion: 0, indice: 0 };

export function mezclar(array) {
    const a = array.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}
