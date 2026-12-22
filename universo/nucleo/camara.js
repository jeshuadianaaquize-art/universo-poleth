// ── CÁMARA: zoom suave con la rueda y vuelo de entrada ────────────────────
import * as THREE from 'three';
import { camera, controls, post, renderer } from './escena.js';

// Cada navegador reporta la rueda en unidades distintas, así que se limita
// cuánto puede acercar un solo evento y el movimiento se suaviza en el bucle.
let zoomObjetivo = null;
let intro = null;             // { t: segundos } mientras dura el vuelo de entrada
const _off = new THREE.Vector3();
window.addEventListener('wheel', e => {
    if (e.target !== renderer.domElement) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!controls.enabled) return;
    const px = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    const paso = .14 * Math.min(1, Math.max(.12, px / 100));
    intro = null;
    const desde = zoomObjetivo ?? camera.position.distanceTo(controls.target);
    zoomObjetivo = Math.min(controls.maxDistance, Math.max(controls.minDistance, desde * (e.deltaY > 0 ? 1 + paso : 1 - paso)));
}, { capture: true, passive: false });
renderer.domElement.addEventListener('pointerdown', () => { zoomObjetivo = null; intro = null; });

export const iniciarVuelo = () => { intro = { t: 0 }; };

/** Una vez por frame, antes de controls.update() */
export function actualizarCamara(dt) {
    if (intro) {
        intro.t += dt; const e = 1 - Math.pow(1 - Math.min(1, intro.t / 4.5), 4);
        _off.subVectors(camera.position, controls.target).setLength(2735 + (1080 - 2735) * e);
        camera.position.copy(controls.target).add(_off);
        post.exposicion.value = 1 + 5 * Math.exp(-intro.t * 2.6);
        if (e >= 1) intro = null;
    } else post.exposicion.value += (1 - post.exposicion.value) * Math.min(1, dt * 4);
    if (zoomObjetivo !== null && controls.enabled) {
        _off.subVectors(camera.position, controls.target);
        const d = _off.length(), nd = d + (zoomObjetivo - d) * (1 - Math.exp(-dt * 7));
        camera.position.copy(controls.target).add(_off.setLength(nd));
        if (Math.abs(nd - zoomObjetivo) < zoomObjetivo * .002) zoomObjetivo = null;
    }
}
