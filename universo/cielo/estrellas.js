// ── ESTRELLAS ─────────────────────────────────────────────────────────────
// Color según su temperatura, tamaño según su brillo. Aquí está también el
// material de "puntos de luz" que reutilizan cúmulos, constelaciones y polvo.
import * as THREE from 'three';
import { NORMAL_GALAXIA } from './nebulosas.js';

// Temperatura de color aproximada de una estrella (K → RGB lineal)
export function colorEstrella(k, c) {
    const paradas = [[3000, 1, .45, .18], [4200, 1, .66, .40], [5600, 1, .88, .74], [6800, 1, 1, 1], [9000, .72, .83, 1], [15000, .50, .67, 1]];
    for (let i = 1; i < paradas.length; i++) {
        const a = paradas[i - 1], b = paradas[i];
        if (k <= b[0]) { const t = Math.max(0, (k - a[0]) / (b[0] - a[0])); return c.setRGB(a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t); }
    }
    return c.setRGB(.5, .67, 1);
}
const temperaturaAzar = () => { const r = Math.random(); return r < .5 ? 3300 + Math.random() * 2600 : r < .82 ? 5600 + Math.random() * 2600 : 8500 + Math.random() * 6500; };

const v = new THREE.Vector3(), c = new THREE.Color();
function geometriaEstrellas(n, magnitud, rMin, rMax) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), dat = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
        v.randomDirection();
        // Más estrellas cerca del plano de la galaxia, como en el cielo real
        if (Math.random() < .5) v.addScaledVector(NORMAL_GALAXIA, -v.dot(NORMAL_GALAXIA) * (1 - Math.random() * .28)).normalize();
        v.multiplyScalar(rMin + Math.random() * (rMax - rMin)).toArray(pos, i * 3);
        colorEstrella(temperaturaAzar(), c).toArray(col, i * 3);
        dat[i * 2] = magnitud(); dat[i * 2 + 1] = Math.random() * 6.283;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('dat', new THREE.BufferAttribute(dat, 2));
    return g;
}

/** Devuelve una función que crea materiales de puntos a partir de dos trozos de shader. */
export const crearPuntos = ({ uTiempo, uPx }) => (vert, frag) => new THREE.ShaderMaterial({
    uniforms: { u_t: uTiempo, u_px: uPx }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 color; attribute vec2 dat; uniform float u_t, u_px; varying vec3 vC; varying float vG;\nvoid main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); ${vert} }`,
    fragmentShader: `varying vec3 vC; varying float vG;\nvoid main(){ vec2 q = gl_PointCoord*2.-1.; ${frag} }`
});

export function crearEstrellas({ scene, puntos, esMovil }) {
    const N = esMovil ? 14000 : 42000, NB = esMovil ? 70 : 130;
    // Distribución tipo ley de potencias: muchísimas débiles, muy pocas brillantes
    const estrellas = new THREE.Points(
        geometriaEstrellas(N, () => Math.min(1, .05 * Math.pow(Math.random() + .0015, -.55)), 6500, 11000),
        puntos(`float m = dat.x; gl_PointSize = u_px*(1.7 + 2.6*m); vC = color*(.16 + 2.6*m)*(.88 + .12*sin(u_t*(.5+fract(dat.y)) + dat.y)); vG = 0.;`,
            `float r = dot(q,q); if(r > 1.) discard; gl_FragColor = vec4(vC*exp(-r*3.2)*(1.-r), 1.);`));
    estrellas.renderOrder = -900; estrellas.frustumCulled = false; scene.add(estrellas);

    // Las más brillantes llevan picos de difracción, como en las fotos de telescopio
    const brillantes = new THREE.Points(
        geometriaEstrellas(NB, () => Math.pow(Math.random(), 2.4), 6000, 9000),
        puntos(`gl_PointSize = u_px*(13. + 38.*dat.x); vC = color*(.75 + dat.x*.9)*(.93+.07*sin(u_t*.7+dat.y)); vG = dat.x;`,
            `float r = length(q); if(r > 1.) discard; vec2 a = abs(q);
             float k = 34. - vG*14.;
             float nucleo = exp(-r*r*(230. - vG*110.))*2.6 + exp(-r*11.)*.16;
             float picos = (exp(-a.x*k*2.2)*exp(-a.y*5.) + exp(-a.y*k*2.2)*exp(-a.x*5.))*.55;
             vec2 d = abs(vec2(q.x+q.y, q.x-q.y))*.7071;
             picos += (exp(-d.x*k*2.6)*exp(-d.y*10.) + exp(-d.y*k*2.6)*exp(-d.x*10.))*.2;
             gl_FragColor = vec4((vC*(nucleo + picos) + vec3(nucleo*.25))*smoothstep(1.,.6,r), 1.);`));
    brillantes.renderOrder = -650; brillantes.frustumCulled = false; scene.add(brillantes);
}

// Cúmulos: grupos apretados de estrellas. Cada uno es [centro, cuántas, radio].
export function crearCumulos({ scene, puntos, cumulos }) {
    const total = cumulos.reduce((a, x) => a + x[1], 0);
    const g = geometriaEstrellas(total, () => Math.min(1, .10 * Math.pow(Math.random() + .003, -.45)), 1, 2);
    let k = 0;
    for (const [p, n, radio] of cumulos) for (let i = 0; i < n; i++, k++) {
        const r = radio * Math.pow(Math.random(), 1.4);
        v.randomDirection().multiplyScalar(r).add(new THREE.Vector3(...p)).toArray(g.attributes.position.array, k * 3);
    }
    const pts = new THREE.Points(g, puntos(`float m = dat.x; gl_PointSize = u_px*(1.8 + 3.2*m); vC = color*(.22 + 2.2*m); vG = 0.;`,
        `float r = dot(q,q); if(r > 1.) discard; gl_FragColor = vec4(vC*exp(-r*3.2)*(1.-r), 1.);`));
    pts.renderOrder = -640; pts.frustumCulled = false; scene.add(pts);
}

/** Motas de polvo cercanas que dan sensación de profundidad al moverse. */
export function crearPolvo({ scene, puntos, esMovil }) {
    const nPolvo = esMovil ? 700 : 1800;
    const gPolvo = geometriaEstrellas(nPolvo, Math.random, 120, 1500);
    const polvo = new THREE.Points(gPolvo, puntos(
        `float z = gl_Position.w; float s = 420./z*(.5+dat.x); gl_PointSize = u_px*clamp(s, 1., 7.); vC = vec3(.55,.52,.6)*.22*min(1., s)*smoothstep(8.,60.,z); vG = 0.;`,
        `float r = dot(q,q); if(r > 1.) discard; gl_FragColor = vec4(vC*(1.-r)*(1.-r), 1.);`));
    polvo.frustumCulled = false; scene.add(polvo);
    return polvo;
}
