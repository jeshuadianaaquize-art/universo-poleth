// ── CARGA DE IMÁGENES Y MODELOS ───────────────────────────────────────────
import * as THREE from 'three';
import { $, V, esMovil } from './config.js';
import { renderer } from './escena.js';
import { ARCHIVOS_CIELO } from '../cielo/cielo.js';
import { cargarGatito } from '../gatitos/cargar.js';
import { DISENOS } from '../gatitos/disenos.js';

const PLANETAS_IMG = ['mercurio', 'venus', 'tieramor', 'marte', 'jupiter', 'saturno', 'urano', 'neptuno', 'pluton', 'luna', 'planeta_poleth'];
const GATOS_IMG = Array.from({ length: 11 }, (_, i) => `gato${i + 1}`);

// Cada diseño se carga por separado: si uno falla, los demás aparecen igual
export const modelosGatitos = Promise.all(Object.keys(DISENOS).map(n => cargarGatito(renderer, V, n).catch(e => { console.warn('Falta un gatito 3D', e); return null; }))).then(l => l.filter(Boolean));

let hechos = 0;
const total = PLANETAS_IMG.length + GATOS_IMG.length + ARCHIVOS_CIELO.length;
const avanzar = () => { hechos++; $('texto-carga').textContent = `Reuniendo estrellas y gatos... ${Math.min(100, Math.round(hechos / total * 100))}%`; };

const cargador = new THREE.TextureLoader();
async function cargarTextura(nombre) {
    let t = null;
    try {
        t = await cargador.loadAsync(`./imagenes/web/${nombre}.webp?v=${V}`);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = Math.min(esMovil ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
        renderer.initTexture(t);   // se sube a la GPU ahora, no a mitad de la animación
    } catch (e) { console.warn(`No se pudo cargar ${nombre} (se usa un color provisional)`, e); }
    avanzar(); return t;
}
// Nombre de la imagen → promesa de su textura
export const texturas = Object.fromEntries([...PLANETAS_IMG, ...GATOS_IMG].map(n => [n, cargarTextura(n)]));
export const fotosGatos = GATOS_IMG.map(n => texturas[n]);

// Imágenes del cielo: si una falla se reintenta una vez y, si no, se usa negro
const lectorImg = new THREE.ImageLoader();
async function cargarImagen(nombre) {
    const url = `./imagenes/web/cielo/${nombre}.webp?v=${V}`;
    let im;
    try { im = await lectorImg.loadAsync(url).catch(() => lectorImg.loadAsync(url + '&r=1')); }
    catch { console.warn('Falta', url); im = document.createElement('canvas'); im.width = 8; im.height = 4; im.getContext('2d').fillRect(0, 0, 8, 4); }
    avanzar(); return im;
}
export const imagenesCielo = Promise.all(ARCHIVOS_CIELO.map(async n => [n, await cargarImagen(n)])).then(Object.fromEntries);
