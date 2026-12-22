// ── FOTOS DE GATITOS FLOTANDO ─────────────────────────────────────────────
import * as THREE from 'three';

const COPIAS = 5;             // cuántas veces flota cada foto

/** fotos: promesas de textura · poleth: planeta que lleva un gatito encima */
export async function crearFotos({ scene, fotos, poleth }) {
    // Se desvanecen al rozar la cámara (no tapan la vista) y los bordes donde
    // la foto está cortada quedan suaves.
    const matGato = map => {
        const m = new THREE.SpriteMaterial({ map, depthWrite: false, color: 0xf2f0f6 });
        m.onBeforeCompile = s => {
            s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vDist;\nvoid main() {').replace('#include <logdepthbuf_vertex>', 'vDist = -mvPosition.z;');
            s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vDist;\nvoid main() {').replace('#include <opaque_fragment>', `#include <opaque_fragment>
                vec2 b = min(vMapUv, 1. - vMapUv); gl_FragColor.a *= smoothstep(60., 170., vDist)*smoothstep(0., .07, min(b.x, b.y));`);
        };
        return m;
    };
    const matGatos = (await Promise.all(fotos)).filter(Boolean).map(t => ({
        mat: matGato(t), prop: t.image.width / t.image.height
    }));
    const gatos = [], grupoGatos = new THREE.Group(); scene.add(grupoGatos);
    // Cada gato conserva las proporciones de su foto (antes se veían aplastados)
    const ponerGato = (k, tam) => { const s = new THREE.Sprite(k.mat), r = Math.sqrt(k.prop); s.scale.set(tam * r, tam / r, 1); return s; };
    if (matGatos.length) {
        for (let i = 0; i < matGatos.length * COPIAS; i++) {
            const s = ponerGato(matGatos[i % matGatos.length], 32 + Math.random() * 40);
            // Bien repartidos: nunca dos fotos amontonadas
            for (let n = 0; n < 30; n++) { s.position.randomDirection().multiplyScalar(220 + Math.random() * 640); if (!gatos.some(o => o.position.distanceTo(s.position) < 130)) break; }
            s.userData = { y: s.position.y, f: Math.random() * 6.283 }; grupoGatos.add(s); gatos.push(s);
        }
        const cg = ponerGato(matGatos[0], 40); cg.position.set(-25, 30, 5); poleth.add(cg);
    }

    return {
        actualizar(t, k) {
            for (const s of gatos) s.position.y = s.userData.y + Math.sin(t * 1.1 + s.userData.f) * 4;
            grupoGatos.rotation.y += .0022 * k;
        }
    };
}
