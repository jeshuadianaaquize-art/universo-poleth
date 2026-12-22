// ── CASCO: burbuja de cristal, aro y auriculares con antenita ─────────────
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LUZ } from './luz.js';

const C = new THREE.Vector3(0, 792, 108), R = 322, NC = new THREE.Vector3(0, .915, .403).normalize(), CORTE = 214;
const rAro = Math.sqrt(R * R - CORTE * CORTE), cAro = C.clone().addScaledVector(NC, -CORTE), giroAro = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), NC);

export const crearBurbuja = () => ({
    geometrias: [[48, 32], [20, 14]].map(([a, b]) => new THREE.SphereGeometry(R, a, b).translate(...C)),      // [cerca, lejos]
    material: new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: `varying vec3 vP, vN, vW; void main(){ vP = position - vec3(${C.toArray().map(n => n.toFixed(1))}); vN = mat3(modelMatrix)*vP; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
        fragmentShader: /* glsl */`
            varying vec3 vP, vN, vW;
            void main(){
                if(dot(vP, vec3(${NC.toArray().map(n => n.toFixed(4))})) < -${CORTE.toFixed(1)}) discard;
                vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(-vW), R = reflect(-V, N);
                float f = pow(1. - max(dot(N, V), 0.), 2.6);
                float brillo = pow(max(dot(R, L), 0.), 90.)*2.4 + pow(max(dot(R, normalize(vec3(-.45,.75,.35))), 0.), 40.)*.55;
                float ventana = smoothstep(.80, .86, dot(R, normalize(vec3(.5,.62,.4))))*.10;          // reflejo suave de "ventana"
                vec3 iris = mix(vec3(.62,.86,1.), vec3(1.,.66,.90), .5 + .5*sin(f*5. + N.y*2.5));       // brillo tornasolado
                gl_FragColor = vec4(iris*(f*.62 + ventana + .012) + vec3(1.,.97,.94)*brillo, clamp(f*.30 + brillo*.6, 0., .8));
            }`
    })
});

// Todas las piezas del casco van unidas en una sola malla, con el color por vértice
export const materialCasco = uTiempo => new THREE.ShaderMaterial({
    uniforms: { u_t: uTiempo },
    vertexShader: `attribute vec4 aCol; varying vec4 vCol; varying vec3 vN, vW; void main(){ vCol = aCol; vN = mat3(modelMatrix)*normal; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec4 vCol; varying vec3 vN, vW; uniform float u_t; ${LUZ}
        void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(-vW);
            vec3 c = iluminar(vCol.rgb, N, V, vW, .62) + pow(max(dot(reflect(-V,N),L),0.),40.)*.7;
            gl_FragColor = vec4(c + vCol.rgb*vCol.a*(.75 + .25*sin(u_t*2.4)), 1.); }`
});
export function crearCasco(color, fino) {
    const blanco = new THREE.Color('#f3edf2'), tono = new THREE.Color(color), luz = tono.clone().lerp(new THREE.Color('#ffffff'), .25), f = n => Math.round(fino ? n : n * .42), partes = [];
    const pieza = (g, c, brilla, p, q) => {
        if (q) g.applyQuaternion(q); g.translate(p.x, p.y, p.z); g.deleteAttribute('uv');
        const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b, brilla], i * 4);
        g.setAttribute('aCol', new THREE.BufferAttribute(a, 4)); partes.push(g);
    };
    const disco = () => new THREE.CylinderGeometry(44, 50, 30, f(28)).rotateZ(Math.PI / 2);
    pieza(new THREE.TorusGeometry(rAro, 23, f(12), f(56)), blanco, 0, cAro, giroAro);
    pieza(new THREE.TorusGeometry(rAro + 12, 13, f(10), f(56)), tono, .25, cAro.clone().addScaledVector(NC, -20), giroAro);
    for (const l of [-1, 1]) { pieza(disco(), blanco, 0, new THREE.Vector3(l * (R - 6), 792, 70)); pieza(disco().scale(.6, .62, .62), tono, .25, new THREE.Vector3(l * (R + 12), 792, 70)); }
    pieza(new THREE.CylinderGeometry(5, 7, 120, f(8)).rotateZ(-.16), blanco, 0, new THREE.Vector3(R + 18, 885, 70));
    pieza(new THREE.SphereGeometry(19, f(16), f(12)), luz, 2.2, new THREE.Vector3(R + 28, 952, 70));
    const g = mergeGeometries(partes); g.computeBoundingSphere(); return g;
}
