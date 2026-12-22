// ── SORPRESA FINAL ────────────────────────────────────────────────────────
// Al encontrar todos los mensajes: fuegos artificiales y un sobre con la
// carta de textos.js. Después queda un botón para volver a leerla.
import { $ } from '../nucleo/config.js';
import { CARTA } from './textos.js';
import { crearFuegos } from './fuegos.js';

export function crearSorpresa({ scene, camera, uPx }) {
    const fuegos = crearFuegos({ scene, camera, uPx });
    const calma = window.matchMedia('(prefers-reduced-motion: reduce)');
    const crear = (tipo, clase, texto) => { const e = document.createElement(tipo); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; };

    const fondo = crear('div'); fondo.id = 'carta'; fondo.setAttribute('role', 'dialog'); fondo.setAttribute('aria-modal', 'true'); fondo.setAttribute('aria-label', 'Carta para ti');
    const sobre = crear('button', 'carta-sobre'); sobre.type = 'button';
    sobre.innerHTML = '<span class="sobre-dibujo" aria-hidden="true"><b></b><em>♥</em></span>';
    sobre.append(crear('span', 'sobre-texto', CARTA.sobre), crear('span', 'sobre-abrir', 'Abrir carta'));
    const hoja = crear('div', 'carta-hoja'), cerrar = crear('button', 'carta-cerrar', '✕'); cerrar.type = 'button'; cerrar.setAttribute('aria-label', 'Cerrar carta');
    const texto = crear('div', 'carta-texto'); texto.tabIndex = 0;
    texto.append(crear('h2', '', CARTA.titulo), ...CARTA.parrafos.map(p => crear('p', '', p)), crear('p', 'carta-firma', CARTA.firma));
    hoja.append(cerrar, texto); fondo.append(sobre, hoja); document.body.appendChild(fondo);

    let espera = null, volverA = null;
    function mostrar(abierta) {
        if (!fondo.classList.contains('visible')) volverA = document.activeElement;
        fondo.classList.toggle('abierta', abierta); fondo.classList.add('visible');
        texto.scrollTop = 0; (abierta ? texto : sobre).focus({ preventScroll: true });
    }
    function ocultar() {
        if (!fondo.classList.contains('visible')) return;
        fondo.classList.remove('visible'); $('btn-carta').hidden = false;
        volverA?.focus?.({ preventScroll: true });
    }
    sobre.addEventListener('click', () => { mostrar(true); if (!calma.matches) fuegos.empezar(5); });
    cerrar.addEventListener('click', ocultar);
    fondo.addEventListener('click', e => { if (e.target === fondo) ocultar(); });
    $('btn-carta').addEventListener('click', () => mostrar(true));
    // Con la carta abierta, las teclas no llegan al reproductor
    fondo.addEventListener('keydown', e => {
        if (e.key === 'Escape') ocultar();
        else if (e.key === 'Tab' && fondo.classList.contains('abierta')) { e.preventDefault(); (document.activeElement === cerrar ? texto : cerrar).focus(); }
        e.stopPropagation();
    });

    return {
        /** La carta ya se ganó en otra visita: solo aparece su botón */
        recordar() { $('btn-carta').hidden = false; },
        /** libre: función que dice si no hay un paseo o un video en marcha */
        celebrar(libre) {
            clearInterval(espera); let s = 0;
            espera = setInterval(() => {
                if (!libre()) { s = 0; return; }
                s++;
                if (s === 7 && !calma.matches) fuegos.empezar(16);        // unos 3,5 s para leer el último mensaje
                if (s >= (calma.matches ? 7 : 15)) { clearInterval(espera); mostrar(false); }
            }, 500);
        },
        actualizar: fuegos.actualizar
    };
}
