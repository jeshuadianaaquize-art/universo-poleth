// ── METEORITO con la cima plana para sentarse ─────────────────────────────
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RUIDO } from '../nucleo/glsl.js';
import { geoRoca } from '../astros/rocas.js';
import { LUZ } from './luz.js';

const paso = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Normales promediadas entre caras vecinas: superficie suave, sin facetas
function suavizar(g) {
    g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    for (let i = 0; i < p.count; i++) { const c = k(i), a = m.get(c) || m.set(c, [0, 0, 0]).get(c); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
    for (let i = 0; i < p.count; i++) { const a = m.get(k(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
}

/** Tres formas distintas, cada una con dos niveles de detalle */
export const crearFormasRoca = esMovil => [11, 29, 53].map(s => [esMovil ? 9 : 14, 6].map(detalle => {      // [cerca, lejos]
    let g = geoRoca(detalle, s); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = y > 0 ? paso(1.02, .66, Math.hypot(x, z)) : 0; p.setY(i, y + (.52 - y) * k * .96); }
    suavizar(g); for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g = mergeVertices(g, 1e-3); g.computeBoundingSphere(); return g;
}));

export const crearMaterialRoca = () => new THREE.ShaderMaterial({
    vertexShader: `varying vec3 vL, vW, vN; varying float vEsc; void main(){ vEsc = length(modelMatrix[0].xyz); vL = position; vN = mat3(modelMatrix)*normal; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`
        varying vec3 vL, vW, vN; varying float vEsc; ${RUIDO} ${LUZ}
        float altura(vec3 p){ float h = fbm3(p*3.2)*.9 + gn(p*13.)*.16 + gn(p*31.)*.06; float c = gn(p*2.6 + 40.); return h - smoothstep(.22, .42, c)*.38 + smoothstep(.14, .24, c)*smoothstep(.34, .24, c)*.16; }
        void main(){
            vec3 N0 = normalize(vN), N = N0, V = normalize(cameraPosition - vW), L = normalize(-vW);
            float h = altura(vL);
            // Relieve a partir de la diferencia con los píxeles vecinos: un solo cálculo de ruido por píxel
            vec3 px = dFdx(vW), py = dFdy(vW), r1 = cross(py, N0), r2 = cross(N0, px); float det = dot(px, r1);
            vec3 gr = sign(det)*(dFdx(h)*r1 + dFdy(h)*r2)/max(abs(det), 1e-5)*vEsc; float l = length(gr);
            N = normalize(N0 - gr*min(1., 6./max(l, 1e-4))*.13*clamp(1.3 - length(fwidth(vL))*14., 0., 1.));
            vec3 alb = mix(vec3(.15,.12,.15), vec3(.42,.36,.39), smoothstep(-.40, .34, h))*(.88 + gn(vL*44.)*.35);
            float veta = pow(1. - abs(gn(vL*2.3 + 7.)), 60.)*smoothstep(-.05, .30, gn(vL*1.7 + 20.));                                       // vetas de cristal rosado
            float sombra = 1. - .72*exp(-(pow(vL.x/.30, 2.) + pow((vL.z + .12)/.46, 2.)))*smoothstep(.3,.5,vL.y);
            gl_FragColor = vec4(alb*(vec3(1.40,1.26,1.10)*max(dot(N, L), 0.)*smoothstep(-.1, .2, dot(N0, L)) + vec3(.26,.20,.30)*(.8 + .2*N.y)
                + pow(1. - max(dot(N0, V), 0.), 4.)*vec3(1.,.62,.55)*(.25 + .6*max(-dot(V, L), 0.)))*sombra + vec3(1.,.28,.66)*veta*.34*sombra, 1.);
        }`
});
