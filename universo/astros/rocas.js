// ── ROCAS Y FRAGMENTOS ────────────────────────────────────────────────────
// La órbita de cada roca se calcula en la GPU: miles de fragmentos, una sola
// llamada de dibujo y cero trabajo de CPU por frame.
import * as THREE from 'three';
import { RUIDO } from '../nucleo/glsl.js';

export function geoRoca(detalle, semilla) {
    const g = new THREE.IcosahedronGeometry(1, detalle), p = g.attributes.position, v = new THREE.Vector3(), o = [];
    let s = semilla; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9; i++) o.push([new THREE.Vector3(az() - .5, az() - .5, az() - .5).normalize(), 1.4 + i * .75, az() * 6.28, .24 / (1 + i * .55)]);
    const crateres = Array.from({ length: detalle > 4 ? 26 : 5 }, () => [new THREE.Vector3(az() - .5, az() - .5, az() - .5).normalize(), .10 + az() * az() * .42]);
    for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).normalize(); let r = 1;
        for (const [d, f, ph, a] of o) r += Math.sin(v.dot(d) * f * 2.4 + ph + Math.sin(v.x * f + ph)) * a;
        for (const [d, w] of crateres) { const q = Math.acos(Math.min(1, Math.max(-1, v.dot(d)))) / w; if (q < 1.35) r += (q < 1 ? (q * q - 1) * .34 + .05 : (1.35 - q) * .14) * w; }
        v.multiplyScalar(r); p.setXYZ(i, v.x, v.y * .82, v.z * .9);
    }
    return g;
}

const cacheGeo = {};
export function crearRocas({ n, rMin, rMax, alto, tamMin, tamMax, vel, tono, uTiempo, detalle = 1, semilla = 5, cumulo = false, ambiente = .035 }) {
    const base = cacheGeo[detalle + '_' + semilla] ||= geoRoca(detalle, semilla);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', base.attributes.position); g.instanceCount = n;
    const orb = new Float32Array(n * 4), giro = new Float32Array(n * 4), esc = new Float32Array(n * 4), v = new THREE.Vector3();
    const gauss = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1;
    for (let i = 0; i < n; i++) {
        const r = cumulo ? rMax * Math.pow(Math.random(), .75) : rMin + (rMax - rMin) * (.5 + gauss() * .5);
        const rel = cumulo ? 1 : Math.pow(rMin / r, 1.5);          // Kepler: más lejos, más lento
        orb.set([r, Math.random() * 6.283, vel * rel * (.92 + Math.random() * .16), gauss() * alto], i * 4);
        v.randomDirection(); giro.set([v.x, v.y, v.z, (Math.random() - .5) * 1.3], i * 4);
        const t = tamMin + (tamMax - tamMin) * Math.pow(Math.random(), 3.2);  // muchas pequeñas, pocas grandes
        esc.set([t * (.75 + Math.random() * .6), t * (.65 + Math.random() * .5), t * (.8 + Math.random() * .6), .55 + Math.random() * .6], i * 4);
    }
    g.setAttribute('aOrb', new THREE.InstancedBufferAttribute(orb, 4));
    g.setAttribute('aGiro', new THREE.InstancedBufferAttribute(giro, 4));
    g.setAttribute('aEsc', new THREE.InstancedBufferAttribute(esc, 4));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: { u_t: uTiempo, u_tono: { value: tono }, u_amb: { value: ambiente } },
        vertexShader: /* glsl */`
            attribute vec4 aOrb, aGiro, aEsc; uniform float u_t; varying vec3 vW, vL; varying float vT;
            vec3 rota(vec3 v, vec3 e, float a){ float c = cos(a), s = sin(a); return v*c + cross(e,v)*s + e*dot(e,v)*(1.-c); }
            void main(){
                float a = aOrb.y + u_t*aOrb.z;
                vec3 p = rota(position*aEsc.xyz, aGiro.xyz, aOrb.y*7. + u_t*aGiro.w);
                vL = position; vT = aEsc.w;
                p += vec3(cos(a)*aOrb.x, aOrb.w + sin(a*1.7 + aOrb.y)*.02*aOrb.x${cumulo ? '' : '*.3'}, sin(a)*aOrb.x);
                vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w;
            }`,
        fragmentShader: /* glsl */`
            varying vec3 vW, vL; varying float vT; uniform vec3 u_tono; uniform float u_amb;
            ${detalle > 1 ? RUIDO : ''}
            void main(){
                vec3 N = normalize(cross(dFdx(vW), dFdy(vW))), L = normalize(-vW), V = normalize(cameraPosition - vW);
                float grano = 1.;
                ${detalle > 1 ? 'float q = fbm3(vL*7.); grano = .82 + q*.8; N = normalize(N + (vec3(gn(vL*15.), gn(vL*15.+5.), gn(vL*15.+9.)))*.38);' : ''}
                float nl = max(dot(N, L), 0.);
                float contra = pow(max(dot(-V, L), 0.), 4.)*pow(1. - max(dot(N,V),0.), 2.);
                gl_FragColor = vec4(u_tono*vT*grano*(vec3(1.5,1.36,1.18)*nl + u_amb + vec3(1.,.7,.42)*contra*.9), 1.);
            }`
    }));
    // Con una esfera propia, los grupos que no se ven no se dibujan
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(rMax, alto) + tamMax * 2);
    return m;
}
