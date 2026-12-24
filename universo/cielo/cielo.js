// ── CIELO PROFUNDO ────────────────────────────────────────────────────────
// Vía Láctea, estrellas, nebulosas volumétricas, galaxias,
// constelaciones y polvo. Lo pesado (cielo, nebulosas, galaxias) ya viene
// calculado en imagenes/web/cielo/ — se genera con herramientas/hornear.html.
import * as THREE from 'three';
import { NEBULOSAS } from './nebulosas.js';
import { crearCumulos, crearEstrellas, crearPolvo, crearPuntos } from './estrellas.js';
import { crearLejanos } from './lejanos.js';
import { crearConstelaciones } from './constelaciones.js';

export const ARCHIVOS_CIELO = ['ruido', 'nubes', ...[0, 1, 2, 3, 4, 5].map(i => 'cielo_' + i), ...[0, 1, 2, 3].map(i => 'gal_' + i), ...NEBULOSAS.flatMap((n, i) => n.apagada ? [] : 'neb_' + i)];

/** imagenes: { nombre: HTMLImageElement } ya descargadas */
export function crearCielo({ scene, renderer, imagenes, esMovil, uTiempo, uPx }) {
    const listas = [];
    function textura(nombre, ajustes = {}) {
        const t = Object.assign(new THREE.Texture(imagenes[nombre]), ajustes);
        t.needsUpdate = true; listas.push(t); return t;
    }
    const R = THREE.RepeatWrapping;
    // La imagen lleva RGB a la izquierda y el 4º canal a la derecha: se unen en
    // una textura RGBA normal para que los shaders la lean de una vez.
    const texRuido = (() => {
        const im = imagenes.ruido, h = im.height, c = document.createElement('canvas'); c.width = h * 2; c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, h * 2, h).data, o = new Uint8Array(h * h * 4);
        for (let j = 0; j < h; j++) for (let i = 0; i < h; i++) { const k = (j * h + i) * 4, a = (j * h * 2 + i) * 4; o[k] = d[a]; o[k + 1] = d[a + 1]; o[k + 2] = d[a + 2]; o[k + 3] = d[a + h * 4]; }
        const t = new THREE.DataTexture(o, h, h); t.wrapS = t.wrapT = R; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
        t.needsUpdate = true; listas.push(t); return t;
    })();
    const nubes = textura('nubes', { wrapS: R, anisotropy: 4 });

    // ── Fondo: cubo con la Vía Láctea ─────────────────────────────────────
    const cielo = new THREE.CubeTexture([0, 1, 2, 3, 4, 5].map(i => imagenes['cielo_' + i]));
    cielo.generateMipmaps = false; cielo.minFilter = THREE.LinearFilter; cielo.needsUpdate = true; listas.push(cielo);
    const fondo = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthTest: false, depthWrite: false,
        uniforms: { u_cielo: { value: cielo } },
        vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*position, 1.); gl_Position = p.xyww; }`,
        fragmentShader: `varying vec3 vD; uniform samplerCube u_cielo; void main(){ vec3 c = textureCube(u_cielo, vD).rgb; gl_FragColor = vec4(c*c, 1.); }`
    }));
    fondo.frustumCulled = false; fondo.renderOrder = -1000;
    scene.add(fondo);

    const puntos = crearPuntos({ uTiempo, uPx });
    crearEstrellas({ scene, puntos, esMovil });
    const cumulos = crearLejanos({ scene, textura, texRuido, uTiempo });
    [[[-2300, 600, -1600], 280, 90], [[1900, -850, 2300], 220, 75], [[1300, 1700, -1900], 180, 70], [[-1500, -1300, 1500], 240, 85], [[2900, 420, 620], 160, 65]].forEach(x => cumulos.push(x));
    crearCumulos({ scene, puntos, cumulos });
    crearConstelaciones(scene, puntos);
    const polvo = crearPolvo({ scene, puntos, esMovil });

    listas.forEach(t => renderer.initTexture(t));   // a la GPU ahora, no a mitad de la animación

    return {
        cielo, texRuido, nubes,
        actualizar(k) { polvo.rotation.y += .00008 * k; polvo.rotation.x += .00003 * k; }
    };
}
