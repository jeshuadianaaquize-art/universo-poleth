// ── CARGA DE UN GATITO 3D ─────────────────────────────────────────────────
// gatito_*.bin trae la malla en dos niveles de detalle y gatito_*.webp el
// pelaje y la ropa, que se proyectan desde tres vistas (frente, lado, espalda).
import * as THREE from 'three';
import { DISENOS } from './disenos.js';

export async function cargarGatito(renderer, V, nombre) {
    const [buf, tex] = await Promise.all([
        fetch(`./imagenes/web/gatito_${nombre}.bin?v=${V}`).then(r => { if (!r.ok) throw new Error(`gatito_${nombre}.bin ${r.status}`); return r.arrayBuffer(); }),
        new THREE.TextureLoader().loadAsync(`./imagenes/web/gatito_${nombre}.webp?v=${V}`)
    ]);
    tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 4; tex.needsUpdate = true; renderer.initTexture(tex);
    const h = new Uint32Array(buf, 0, 4); let o = 16;
    const geos = [0, 1].map(i => {
        const nv = h[i * 2], ni = h[i * 2 + 1], g = new THREE.BufferGeometry();
        const i16 = new THREE.InterleavedBuffer(new Int16Array(buf, o, nv * 12), 12), i8 = new THREE.InterleavedBuffer(new Int8Array(buf, o, nv * 24), 24), u8 = new THREE.InterleavedBuffer(new Uint8Array(buf, o, nv * 24), 24);
        g.setAttribute('position', new THREE.InterleavedBufferAttribute(i16, 3, 0, false));
        g.setAttribute('aN', new THREE.InterleavedBufferAttribute(i8, 3, 8, true));
        g.setAttribute('aW', new THREE.InterleavedBufferAttribute(u8, 4, 12, true));
        g.setAttribute('aC', new THREE.InterleavedBufferAttribute(u8, 3, 16, true));
        g.setAttribute('aE', new THREE.InterleavedBufferAttribute(u8, 3, 20, true));
        o += nv * 24; g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o, ni), 1)); o += Math.ceil(ni / 2) * 4;
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 500, 0), 800);
        return g;
    });
    return { nombre, geos, tex, ...DISENOS[nombre] };
}
