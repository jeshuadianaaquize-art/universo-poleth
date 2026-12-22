// ── GATITOS ASTRONAUTAS ───────────────────────────────────────────────────
// Une cuerpo, casco y meteorito, y los anima: van sentados sobre su propia
// roca, respiran, mueven la cola y siguen a la cámara con la cabeza.
import * as THREE from 'three';
import { crearPelusa, geoBig, materialBigotes, materialGato } from './cuerpo.js';
import { crearBurbuja, crearCasco, materialCasco } from './casco.js';
import { crearFormasRoca, crearMaterialRoca } from './meteorito.js';

export function crearGatitos({ scene, camera, modelos, uTiempo, esMovil, lista }) {
    const CAPAS = esMovil ? 0 : 5;
    if (CAPAS) modelos.forEach(m => crearPelusa(m, CAPAS));
    const burbuja = crearBurbuja(), matCasco = materialCasco(uTiempo);
    const geosRoca = crearFormasRoca(esMovil), matRoca = crearMaterialRoca();

    const ALTO = 34, _c = new THREE.Vector3();
    const cascos = new Map(modelos.filter(m => m.casco).map(m => [m, [crearCasco(m.casco, true), crearCasco(m.casco, false)]]));
    const gatitos = lista.map((d, i) => {
        const modelo = modelos[i % modelos.length];
        const g = new THREE.Group(), gato = new THREE.Group(), u = { u_cab: { value: new THREE.Vector3() }, u_cola: { value: 0 }, u_resp: { value: 0 }, u_cuello: { value: new THREE.Vector3(...modelo.cuello) }, u_base: { value: new THREE.Vector3(...modelo.cola) } };
        const roca = new THREE.Mesh(geosRoca[i % 3][1], matRoca), e = ALTO * (.70 + .14 * ((i * 7) % 5) / 4);
        roca.scale.set(e, e * .82, e); g.add(roca);
        const mat = materialGato(modelo, u, false), malla = new THREE.Mesh(modelo.geos[1], mat); gato.add(malla);
        const pelo = CAPAS ? new THREE.Mesh(modelo.geoPelo, materialGato(modelo, u, true)) : null; if (pelo) { pelo.visible = false; gato.add(pelo); }
        const big = new THREE.LineSegments(geoBig, materialBigotes(u, modelo.big)); gato.add(big);
        // Piezas con dos niveles de detalle: [malla, [cerca, lejos]]
        const niveles = [[malla, modelo.geos], [roca, geosRoca[i % 3]]];
        if (modelo.casco) {
            const aro = new THREE.Mesh(cascos.get(modelo)[1], matCasco), bur = new THREE.Mesh(burbuja.geometrias[1], burbuja.material); bur.renderOrder = 6;
            for (const x of [aro, bur]) { x.position.y = modelo.altoCasco; gato.add(x); }
            niveles.push([aro, cascos.get(modelo)], [bur, burbuja.geometrias]);
        }
        gato.scale.setScalar(ALTO / 1000); gato.position.set(0, e * .82 * .535, ALTO * .10); g.add(gato);
        scene.add(g);
        return { modelo, g, gato, niveles, pelo, big, u, d, f: i * 2.17, ang: Math.atan2(d.p[2], d.p[0]), r: Math.hypot(d.p[0], d.p[2]), alto: d.p[1], mira: new THREE.Vector2(), centro: new THREE.Vector3(), radio: ALTO * .78, salto: 0 };
    });
    return {
        gatitos,
        actualizar(dt) {
            const t = uTiempo.value;
            for (const o of gatitos) {
                const a = o.ang + t * (o.d.v ?? .004);
                o.g.position.set(Math.cos(a) * o.r, o.alto + Math.sin(t * .35 + o.f) * 5, Math.sin(a) * o.r);
                // Mira hacia fuera, de lado, para que el sol le dé en la cara
                o.g.rotation.set(Math.sin(t * .22 + o.f) * .07, Math.PI / 2 - a + (o.d.giro ?? .7) + Math.sin(t * .11 + o.f) * .30, Math.cos(t * .19 + o.f) * .07);
                o.salto = Math.max(0, o.salto - dt * 1.1); o.gato.position.y = o.g.children[0].scale.y * .535 + Math.abs(Math.sin(o.salto * 9.42)) * o.salto * 7;
                o.g.updateMatrixWorld();
                o.centro.set(0, 17, 0).applyMatrix4(o.g.matrixWorld);
                const dist = camera.position.distanceTo(o.centro), cerca = dist < 330;
                for (const [m, geos] of o.niveles) m.geometry = geos[cerca ? 0 : 1]; o.big.visible = dist < 420; if (o.pelo) o.pelo.visible = dist < 210;
                if (dist < 1400) {
                    _c.copy(camera.position); o.gato.worldToLocal(_c); _c.y -= o.modelo.cuello[1] + 150; _c.normalize();
                    const enfrente = _c.z > -.25 ? 1 : 0, k = 1 - Math.exp(-dt * 2.2);
                    o.mira.x += (enfrente * Math.max(-.85, Math.min(.85, Math.atan2(_c.x, Math.max(_c.z, .05)))) - o.mira.x) * k;
                    o.mira.y += (enfrente * Math.max(-.30, Math.min(.28, -_c.y * .55)) - o.mira.y) * k;
                }
                o.u.u_cab.value.set(o.mira.y, o.mira.x, Math.sin(t * .5 + o.f) * .09 + Math.max(0, Math.sin(t * .23 + o.f * 1.7) - .7) * .5);
                o.u.u_cola.value = Math.sin(t * 1.15 + o.f) * .24; o.u.u_resp.value = Math.sin(t * 1.9 + o.f) * .008;
            }
        }
    };
}
