// ── NEBULOSAS Y GALAXIAS ──────────────────────────────────────────────────
// Imágenes ya calculadas que se dibujan en cuadros que siempre miran a la
// cámara (impostores).
import * as THREE from 'three';
import { NEBULOSAS } from './nebulosas.js';

// [posición, tamaño, imagen, giro]
const GALAXIAS = [
    [[-4800, 1000, -2600], 330, 0, .4], [[5000, -650, -3300], 260, 1, -.6], [[-3100, -1400, 4300], 170, 3, 0],
    [[3900, 1600, 3200], 300, 2, .9], [[-6000, 350, 1400], 150, 3, 0], [[2500, -2000, -5000], 230, 0, -1.3],
    [[1000, 2600, 4900], 190, 1, .7], [[-3900, -2100, -5000], 210, 2, .5], [[4600, 1400, -2100], 240, 3, .2],
    [[-5300, 2500, 1700], 180, 1, 1.8], [[2000, -3400, 2600], 280, 0, -.8], [[-2600, 3900, -1400], 210, 2, 2.3],
    [[5100, 1600, 3900], 220, 0, 2.6],
];

export function crearLejanos({ scene, textura, texRuido, uTiempo }) {
    // ── Impostor: cuadro que siempre mira a la cámara ─────────────────────
    const plano = new THREE.PlaneGeometry(1, 1);
    const disco = new THREE.RingGeometry(0, .5, 36, 10);   // sin las esquinas vacías del cuadro
    const VERT_IMPOSTOR = `
        uniform float u_tam, u_giro, u_t; uniform sampler2D u_ruido; varying vec2 vUv; varying float vCerca;
        void main(){
            vUv = uv; vec4 c = modelViewMatrix*vec4(0.,0.,0.,1.);
            vCerca = smoothstep(u_tam*.30, u_tam*.75, length(c.xyz));
            float s = sin(u_giro), k = cos(u_giro);
            c.xy += mat2(k,s,-s,k)*position.xy*u_tam; gl_Position = projectionMatrix*c;
            #ifdef FLUYE
            // El gas "respira": desplazamiento lentísimo, calculado por vértice
            vUv += (textureLod(u_ruido, uv*.9 + vec2(u_t*.0016, -u_t*.0011), 2.).xy - .5)*FLUYE;
            #endif
        }`;
    function impostor(pos, tam, giro, frag, uniforms, mezcla, orden, defines = {}) {
        const m = new THREE.Mesh(defines.FLUYE ? disco : plano, new THREE.ShaderMaterial({ defines,
            vertexShader: VERT_IMPOSTOR, fragmentShader: frag, transparent: true, depthWrite: false, ...mezcla,
            uniforms: { u_tam: { value: tam }, u_giro: { value: giro }, ...uniforms }
        }));
        m.position.set(...pos); m.frustumCulled = false; m.renderOrder = orden;
        scene.add(m); return m;
    }

    // ── Nebulosas ─────────────────────────────────────────────────────────
    const PREMULT = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    const cumulos = [];
    for (let i = 0; i < NEBULOSAS.length; i++) {
        const n = NEBULOSAS[i];
        const azar = k => { const x = Math.sin(i * 91.7 + k * 47.3) * 4375.5; return (x - Math.floor(x)) * 2 - 1; };
        const corazon = n.t === 3;
        const tex = textura('neb_' + i);
        impostor(n.p, n.s, corazon ? -.12 : azar(3) * .9, `
            varying vec2 vUv; varying float vCerca; uniform sampler2D u_map;
            void main(){
                vec2 p = clamp(vUv, .004, .996); p.x *= .5;
                // mitad izquierda: luz · mitad derecha: opacidad del polvo
                vec4 c = vec4(texture2D(u_map, p).rgb, texture2D(u_map, p + vec2(.5, 0.)).r); c.rgb *= c.rgb*1.4;
                float l = max(c.r, max(c.g, c.b)) + 1e-4;
                c.rgb = pow(c.rgb/l, vec3(2.1))*l*mix(.42, 1., smoothstep(0., .9, l))*${corazon ? '.88' : n.g ? '.74' : '.80'};
                gl_FragColor = vec4(c.rgb, c.a*.9)*vCerca;
            }`, { u_map: { value: tex }, u_ruido: { value: texRuido }, u_t: uTiempo }, PREMULT, -700, { FLUYE: corazon ? '.016' : '.03' });
        if (n.g) cumulos.push([n.p, 240, n.s * .13]);
        else cumulos.push([n.p, 60, n.s * .12]);
    }

    // ── Galaxias ──────────────────────────────────────────────────────────
    const texGal = [0, 1, 2, 3].map(i => textura('gal_' + i));
    GALAXIAS.forEach(([p, s, t, giro]) => impostor(p, s * 1.9, giro,
        `varying vec2 vUv; varying float vCerca; uniform sampler2D u_map; void main(){ vec3 c = texture2D(u_map, vUv).rgb; gl_FragColor = vec4(c*c*1.15*vCerca, 1.); }`,
        { u_map: { value: texGal[t] } }, { blending: THREE.AdditiveBlending }, -800));
    return cumulos;      // cada nebulosa lleva dentro sus propias estrellas
}
