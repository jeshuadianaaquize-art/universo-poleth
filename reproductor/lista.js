// ── LISTA DE CANCIONES: búsqueda, favoritas y resaltado ───────────────────
import { $, barra } from './comun.js';
import { canciones, cola } from './canciones.js';

const btnList = $('btn-list'), panel = $('playlist-panel'), scroll = $('playlist-scroll'), buscador = $('pl-buscar');
const items = new Map();
let filtro = 'todas';
const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const vacio = document.createElement('div'); vacio.className = 'pl-vacio'; vacio.hidden = true;
// Cada canción es un botón; solo se crean una vez y después se reordenan
let alElegir = () => { };
export const cuandoElija = f => { alElegir = f; };
canciones.forEach((c, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'playlist-item';
    const icono = document.createElement('span'); icono.className = 'pl-icon';
    const nombre = document.createElement('span'); nombre.className = 'pl-name';
    const t = document.createElement('span'); t.textContent = c.titulo; nombre.append(t);
    if (c.artista) { const a = document.createElement('small'); a.textContent = c.artista; nombre.append(a); }
    b.append(icono, nombre);
    b.addEventListener('click', () => { cola.posicion = cola.orden.indexOf(i); alElegir(); });
    items.set(i, { b, icono, texto: plano(c.nombre) });
});
export function ordenarLista() { scroll.replaceChildren(...cola.orden.map(i => items.get(i).b), vacio); }
export function filtrarLista() {
    const palabras = plano(buscador.value).split(/\s+/).filter(Boolean); let n = 0;
    items.forEach((it, i) => {
        const ver = (filtro !== 'fav' || canciones[i].favorita) && palabras.every(p => it.texto.includes(p));
        it.b.hidden = !ver; if (ver) n++;
    });
    $('pl-cuenta').textContent = `${n} ${n === 1 ? 'canción' : 'canciones'}`;
    vacio.hidden = n > 0; vacio.textContent = `Ninguna canción coincide con “${buscador.value}”.`;
}
export function resaltar() {
    items.forEach((it, i) => {
        const esta = i === cola.indice;
        it.b.classList.toggle('playing', esta); it.icono.textContent = esta ? '♫' : canciones[i].favorita ? '🐾' : '✨';
        if (esta) it.b.setAttribute('aria-current', 'true'); else it.b.removeAttribute('aria-current');
    });
}
const centrarActual = () => { const b = items.get(cola.indice).b; if (!b.hidden) b.scrollIntoView({ block: 'center' }); };
export function abrirLista(si) {
    panel.classList.toggle('open', si); btnList.classList.toggle('active', si); btnList.setAttribute('aria-expanded', si);
    if (si) centrarActual();
}
btnList.addEventListener('click', () => abrirLista(!panel.classList.contains('open')));
/** Si la lista está abierta, la mueve para que se vea la canción actual */
export function seguirActual() { if (panel.classList.contains('open')) items.get(cola.indice).b.scrollIntoView({ block: 'nearest' }); }
document.addEventListener('pointerdown', e => { if (panel.classList.contains('open') && !barra.contains(e.target)) abrirLista(false); });
buscador.addEventListener('input', filtrarLista);
$('pl-filtros').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; filtro = b.dataset.f;
    $('pl-filtros').querySelectorAll('button').forEach(x => x.classList.toggle('activo', x === b)); filtrarLista(); centrarActual();
});
