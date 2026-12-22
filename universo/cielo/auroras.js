// ── AURORAS ───────────────────────────────────────────────────────────────
// Cortinas de luz que ondulan muy despacio al fondo. Las ondas se calculan por
// vértice y los rayos salen de una textura de ruido: casi no cuestan.
import * as THREE from 'three';

const LISTA = [
    { c: [3300, 1500, -4300], ancho: 5200, alto: 1500, giro: .10, col: [[.08, 1, .52], [1, .16, .60], [.62, .16, 1]], f: 1.25 },
    { c: [-4700, 700, 1500], ancho: 5000, alto: 1400, giro: -.14, col: [[1, .12, .26], [1, .20, .62], [.60, .16, 1]], f: 1.15 },
    { c: [1700, 1300, 5000], ancho: 5400, alto: 1500, giro: .12, col: [[.20, 1, .40], [.06, .85, .75], [1, .18, .58]], f: 1.15 },
];

export function crearAuroras({ scene, texRuido, uTiempo, esMovil }) {
    const g = new THREE.PlaneGeometry(1, 1, esMovil ? 70 : 130, 3); g.translate(0, .5, 0);
    LISTA.forEach((a, i) => {
        const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
            uniforms: { u_t: uTiempo, u_r: { value: texRuido }, u_a: { value: new THREE.Vector3(...a.col[0]) }, u_b: { value: new THREE.Vector3(...a.col[1]) }, u_c: { value: new THREE.Vector3(...a.col[2]) }, u_f: { value: a.f }, u_s: { value: i * 3.7 }, u_d: { value: new THREE.Vector2(a.ancho, a.alto) } },
            vertexShader: /* glsl */`
                uniform float u_t, u_s; uniform vec2 u_d; varying vec2 vQ; varying float vPl;
                void main(){
                    vQ = vec2(uv.x, uv.y); float x = position.x*6.283, t = u_t*.05 + u_s;
                    float o = sin(x*1.1 + t)*.5 + sin(x*2.3 - t*1.4 + 1.)*.26 + sin(x*5.1 + t*2.1)*.07;
                    float d = cos(x*1.1 + t)*.55 + cos(x*2.3 - t*1.4 + 1.)*.60 + cos(x*5.1 + t*2.1)*.36;
                    vPl = .55 + .45*abs(d);                                     // donde la cortina se pliega, brilla más
                    vec3 p = vec3(position.x*u_d.x, position.y*u_d.y*(.8 + .25*sin(x*1.7 + t)) + o*u_d.y*.22, o*u_d.x*.16);
                    gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.);
                }`,
            fragmentShader: /* glsl */`
                varying vec2 vQ; varying float vPl; uniform sampler2D u_r; uniform float u_t, u_f, u_s; uniform vec3 u_a, u_b, u_c;
                void main(){
                    float x = vQ.x, y = clamp(vQ.y, 0., 1.);
                    float r1 = texture2D(u_r, vec2(x*1.3 + u_t*.0022 + u_s, y*.05 + .2)).r, r2 = texture2D(u_r, vec2(x*5.5 - u_t*.0045, y*.035 + .6)).g;
                    float rayos = smoothstep(.28, .82, r1*.62 + r2*.42);
                    float alto = smoothstep(0., .09, y)*pow(1. - y, 1.7 + (1. - r1)*1.6);
                    vec3 c = mix(u_a, u_b, smoothstep(.04, .34, y + (r2 - .5)*.10)); c = mix(c, u_c, smoothstep(.34, .85, y));
                    float lados = smoothstep(0., .20, x)*smoothstep(1., .80, x);
                    gl_FragColor = vec4(c*(rayos*.52 + .05)*alto*lados*vPl*u_f*(.86 + .14*sin(u_t*.21 + u_s)), 1.);
                }`
        }));
        m.position.set(...a.c); m.lookAt(0, a.c[1] * .6, 0); m.rotateZ(a.giro); m.renderOrder = -660; m.frustumCulled = false;
        scene.add(m);
    });
}
