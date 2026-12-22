// ── CUERPO: pelaje, ropa, pelusa y bigotes ────────────────────────────────
import * as THREE from 'three';
import { LUZ } from './luz.js';

// Cabeza que gira e inclina, cola que se mece y respiración
const POSE = /* glsl */`
    uniform vec3 u_cab, u_cuello, u_base; uniform float u_cola, u_resp;
    vec3 posar(vec3 p, float hc, float co, bool dir){
        if(co > 0.){ float a = u_cola*co*co, c = cos(a), s = sin(a); vec3 o = dir ? vec3(0.) : u_base; p -= o; p.xz = mat2(c,-s,s,c)*p.xz; p += o; }
        if(hc > 0.){
            vec3 o = dir ? vec3(0.) : u_cuello, a = u_cab*hc; p -= o;
            float c = cos(a.z), s = sin(a.z); p.xy = mat2(c,s,-s,c)*p.xy;
            c = cos(a.x); s = sin(a.x); p.yz = mat2(c,s,-s,c)*p.yz;
            c = cos(a.y); s = sin(a.y); p.xz = mat2(c,-s,s,c)*p.xz; p += o;
        }
        if(!dir) p.xz *= 1. + u_resp*smoothstep(150., 420., p.y)*(1. - hc);
        return p;
    }`;

/** u: uniforms de la pose de este gatito · pelo: true para las capas de pelusa */
export const materialGato = (modelo, u, pelo) => new THREE.ShaderMaterial({
    uniforms: { u_tex: { value: modelo.tex }, u_perfil: { value: new THREE.Vector4(...modelo.perfil) }, u_rango: { value: new THREE.Vector3(...modelo.cab, modelo.espalda) }, ...u }, defines: pelo ? { PELO: '' } : {}, side: THREE.FrontSide,
    vertexShader: /* glsl */`
        attribute vec3 aN, aC, aE; attribute vec4 aW; varying vec3 vP, vN, vW, vC; varying vec4 vPeso; varying vec2 vE;
        ${POSE}
        #ifdef PELO
          attribute float aCapa; varying float vCapa;
        #endif
        void main(){
            vec3 p = position/20.; vP = p; vPeso = aW; vC = aC*aC; vE = vec2(aE.x*1.6, aE.y); vec3 n = normalize(aN);
            #ifdef PELO
              vCapa = aCapa; p += (n + vec3(0.,-.35,0.)*aCapa)*aCapa*13.*vE.x;
            #endif
            p = posar(p, aE.y, aE.z, false); n = posar(n, aE.y, aE.z, true);
            vec4 w = modelMatrix*vec4(p, 1.); vW = w.xyz; vN = mat3(modelMatrix)*n; gl_Position = projectionMatrix*viewMatrix*w;
        }`,
    fragmentShader: /* glsl */`
        varying vec3 vP, vN, vW, vC; varying vec4 vPeso; varying vec2 vE; uniform sampler2D u_tex; uniform vec4 u_perfil; uniform vec3 u_rango;
        ${LUZ}
        #ifdef PELO
          varying float vCapa;
          float h31(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
        #endif
        void main(){
            #ifdef PELO
              // Cada celda es un pelito: solo sobreviven los más largos en las capas de fuera
              vec3 q = vP/7.; float h = h31(floor(q)); vec3 f = fract(q) - .5;
              if(vE.x < .2 || h < vCapa*.92 + .06 || dot(f,f) > .30*(1.15 - vCapa)) discard;
            #endif
            float fila = clamp(1040. - vP.y, 4., 1028.);
            float k = smoothstep(u_rango.x, u_rango.y, vP.y);
            vec2 lado = vec2(370. - (vP.z - u_perfil.x*.2917*smoothstep(200.,330.,vP.z)*k), clamp(fila - u_perfil.x*smoothstep(40.,320.,vP.z)*k*(1. - u_perfil.y*smoothstep(u_perfil.z,u_perfil.w,vP.y)), 4., 1028.));
            vec4 p = vPeso/dot(vPeso, vec4(1.));
            vec3 c = vC*p.w
                   + texture2D(u_tex, vec2(clamp(262. + vP.x, 4., 566.), fila)/vec2(1024.,1080.)).rgb*p.x
                   + texture2D(u_tex, vec2(574. + clamp(lado.x, 8., 862.)*.5, lado.y*.5)/vec2(1024.,1080.)).rgb*p.y
                   + texture2D(u_tex, vec2(574. + clamp(282. + vP.x*u_rango.z, 8., 696.)*.5, 540. + fila*.5)/vec2(1024.,1080.)).rgb*p.z;
            #ifdef PELO
              c *= .72 + .55*vCapa;
            #endif
            c = max(c, vec3(max(c.r, max(c.g, c.b))*.19));       // colores de la ropa más suaves, como en la foto
            vec3 V = normalize(cameraPosition - vW);
            gl_FragColor = vec4(iluminar(c, normalize(vN), V, vW, .70), 1.);
        }`
});

/** Capas de pelusa: la misma malla repetida, un poco más grande cada vez */
export function crearPelusa(modelo, CAPAS) {
    const geoPelo = modelo.geoPelo = new THREE.InstancedBufferGeometry(), b = modelo.geos[0];
    for (const k in b.attributes) geoPelo.setAttribute(k, b.attributes[k]);
    geoPelo.setIndex(b.index); geoPelo.instanceCount = CAPAS; geoPelo.boundingSphere = b.boundingSphere;
    geoPelo.setAttribute('aCapa', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: CAPAS }, (_, i) => (i + 1) / CAPAS)), 1));
}

// ── Bigotes ───────────────────────────────────────────────────────────
const lb = [];
for (const l of [-1, 1]) for (let i = 0; i < 6; i++) {
    const y0 = 676 - i * 9, a = .16 - i * .13, largo = 128 + (i % 3) * 18; let ant = null;
    for (let j = 0; j <= 7; j++) { const t = j / 7, q = [l * (62 + largo * t), y0 + largo * t * a - 46 * t * t, 306 - 95 * t * t + 10 * t]; if (ant) lb.push(...ant, ...q); ant = q; }
}
export const geoBig = new THREE.BufferGeometry(); geoBig.setAttribute('position', new THREE.Float32BufferAttribute(lb, 3)); geoBig.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 500, 0), 800);
export const materialBigotes = (u, big) => new THREE.ShaderMaterial({ uniforms: { u_big: { value: new THREE.Vector4(...big) }, ...u }, transparent: true, depthWrite: false,
    vertexShader: `${POSE} uniform vec4 u_big; void main(){ vec3 p = position; p.y -= 676.; float c = cos(u_big.w), s = sin(u_big.w); p.xy = mat2(c,s,-s,c)*p.xy; p.x *= u_big.z; p += vec3(0., 676. + u_big.x, u_big.y); gl_Position = projectionMatrix*modelViewMatrix*vec4(posar(p, 1., 0., false), 1.); }`, fragmentShader: `void main(){ gl_FragColor = vec4(1.,.97,.95,.42); }` });
