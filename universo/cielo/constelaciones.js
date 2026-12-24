// ── CONSTELACIONES ────────────────────────────────────────────────────────
// Trece constelaciones con sus estrellas de verdad: cada una en su sitio del
// cielo, con su brillo y su color. Los datos están en constelaciones-datos.js.
import * as THREE from 'three';
import { CONSTELACIONES } from './constelaciones-datos.js';
import { colorEstrella } from './estrellas.js';

const LINEAS = false;          // true: une las estrellas con líneas
const NOMBRES = false;         // true: nombre en todas (Acuario lo lleva siempre)
const RADIO = 9500;            // detrás de las nebulosas, y para que la figura no se deforme al moverse
const HUECO = 140;             // espacio entre cada estrella y su línea
const CENTRO = [340, -9];      // punto del cielo (Acuario) que queda de frente al entrar…
const ALTURA = 16;             // …a estos grados sobre el horizonte
const AZUL = [.42, .60, 1], ROSA = [1, .42, .74], _rosa = new THREE.Color(...ROSA);

const rad = Math.PI / 180;
// Vista desde dentro, con el norte arriba: el este queda a la izquierda, como al mirar el cielo
const direccion = (ar, dec) => new THREE.Vector3(-Math.sin(ar * rad) * Math.cos(dec * rad), Math.sin(dec * rad), -Math.cos(ar * rad) * Math.cos(dec * rad));
// Un único giro para todo el cielo: así cada constelación conserva a sus vecinas reales
const giro = new THREE.Matrix4().makeRotationX((ALTURA - CENTRO[1]) * rad).multiply(new THREE.Matrix4().makeRotationY(-CENTRO[0] * rad));
const lugar = ([ar, dec]) => direccion(ar, dec).applyMatrix4(giro).multiplyScalar(RADIO);
const temperatura = bv => 4600 * (1 / (.92 * bv + 1.7) + 1 / (.92 * bv + .62));

export function crearConstelaciones(scene, puntos) {
    const pos = [], col = [], dat = [], tira = { pos: [], uv: [], col: [], ind: [] }, c = new THREE.Color();
    const lado = new THREE.Vector3(), paso = new THREE.Vector3();

    // Cinta fina de a hasta b, de cara al centro (las líneas normales miden 1 px y en el celular no se ven)
    function linea(a, b, color, ancho) {
        const largo = paso.subVectors(b, a).length(), h = Math.min(HUECO, largo * .22); paso.normalize();
        lado.crossVectors(paso, a).normalize().multiplyScalar(ancho);
        const k = tira.pos.length / 3;
        for (const [p, s, w] of [[a, h, -1], [a, h, 1], [b, -h, -1], [b, -h, 1]]) {
            tira.pos.push(p.x + paso.x * s + lado.x * w, p.y + paso.y * s + lado.y * w, p.z + paso.z * s + lado.z * w);
            tira.uv.push(p === a ? 0 : 1, w); tira.col.push(...color);
        }
        tira.ind.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }

    const rotulos = CONSTELACIONES.map(con => {
        const e = con.estrellas.map(lugar), color = (con.especial ? ROSA : AZUL).map(x => x * (con.especial ? .80 : .42));
        con.estrellas.forEach(([, , mag, bv], i) => {
            pos.push(...e[i]); colorEstrella(temperatura(bv), c); if (con.especial) c.lerp(_rosa, .15); c.toArray(col, col.length);
            dat.push(con.especial ? 34 - 3.2 * mag : Math.max(11, 30 - 4 * (mag + 1)), Math.random() * 6.283);
        });
        if (LINEAS) con.lineas.forEach(l => { for (let i = 1; i < l.length; i++) linea(e[l[i - 1]], e[l[i]], color, con.especial ? 20 : 16); });
        // El nombre va debajo de la figura, salvo que tenga su propio sitio
        const p = con.rotulo ? lugar(con.rotulo) : e.reduce((a, b) => a.add(b), new THREE.Vector3()).setLength(RADIO);
        if (!con.rotulo) {
            const arriba = new THREE.Vector3(0, 1, 0).projectOnPlane(paso.copy(p).normalize()).normalize();
            p.addScaledVector(arriba, Math.min(...e.map(x => x.dot(arriba))) - 430).setLength(RADIO);
        }
        return { texto: con.nombre, visible: NOMBRES || con.especial, p, color: con.especial ? [1, .70, .88] : [.62, .72, .95] };
    }).filter(r => r.visible);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('dat', new THREE.Float32BufferAttribute(dat, 2));
    const estrellas = new THREE.Points(g, puntos(
        `gl_PointSize = u_px*dat.x; vC = color*(.9 + .1*sin(u_t*.8 + dat.y)); vG = 0.;`,
        `float r = length(q); if(r > 1.) discard; gl_FragColor = vec4((vC*(exp(-r*r*22.)*2.2 + exp(-r*5.)*.42) + vec3(exp(-r*r*60.)))*(1.-r), 1.);`));

    const gl = new THREE.BufferGeometry();
    gl.setAttribute('position', new THREE.Float32BufferAttribute(tira.pos, 3));
    gl.setAttribute('uv', new THREE.Float32BufferAttribute(tira.uv, 2));
    gl.setAttribute('color', new THREE.Float32BufferAttribute(tira.col, 3)); gl.setIndex(tira.ind);
    const ajustes = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
    const lineas = new THREE.Mesh(gl, new THREE.ShaderMaterial({
        ...ajustes,
        vertexShader: `attribute vec3 color; varying vec2 vQ; varying vec3 vC; void main(){ vQ = uv; vC = color; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`,
        fragmentShader: `varying vec2 vQ; varying vec3 vC; void main(){ gl_FragColor = vec4(vC*(1. - vQ.y*vQ.y), 1.); }`
    }));
    const partes = [estrellas, crearNombres(rotulos, ajustes)]; if (LINEAS) partes.push(lineas);
    partes.forEach(o => { o.renderOrder = -645; o.frustumCulled = false; scene.add(o); });
}

// Todos los nombres comparten una sola imagen: se dibujan de una vez
function crearNombres(rotulos, ajustes) {
    const W = 512, H = 64, n = rotulos.length, cv = document.createElement('canvas'); cv.width = W; cv.height = H * n;
    const x = cv.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    x.font = '500 34px system-ui, "Segoe UI", sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '5px';
    const pos = [], uv = [], col = [], ind = [], der = new THREE.Vector3(), arr = new THREE.Vector3(), q = new THREE.Vector3();
    rotulos.forEach((r, i) => {
        x.fillText(r.texto, W / 2, H * (i + .5));
        der.crossVectors(r.p, THREE.Object3D.DEFAULT_UP).normalize(); arr.crossVectors(der, r.p).normalize();
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => {
            q.copy(r.p).addScaledVector(der, a * 1240).addScaledVector(arr, b * 155); pos.push(q.x, q.y, q.z);
            uv.push(a * .5 + .5, 1 - (i + .5 - b * .5) / n); col.push(...r.color);
        });
        ind.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind);
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 4;
    return new THREE.Mesh(g, new THREE.ShaderMaterial({
        ...ajustes, uniforms: { u_map: { value: t } },
        vertexShader: `attribute vec3 color; varying vec2 vQ; varying vec3 vC; void main(){ vQ = uv; vC = color; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`,
        fragmentShader: `varying vec2 vQ; varying vec3 vC; uniform sampler2D u_map; void main(){ gl_FragColor = vec4(vC*texture2D(u_map, vQ).a*.85, 1.); }`
    }));
}
