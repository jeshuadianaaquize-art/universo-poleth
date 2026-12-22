// ── FUEGOS ARTIFICIALES ───────────────────────────────────────────────────
// Cada estallido es un puñado de puntos que la tarjeta gráfica mueve sola.
// Mientras no hay fiesta están ocultos y no cuestan nada.
import * as THREE from 'three';

const N = 420, ESTALLIDOS = 9;
const COLORES = [[1, .30, .66], [.66, .42, 1], [.25, .82, 1], [1, .36, .38], [.42, 1, .82], [1, .62, .90]];

export function crearFuegos({ scene, camera, uPx }) {
    const pos = new Float32Array(N * 3), cor = new Float32Array(N * 2), az = new Float32Array(N), d = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
        d.randomDirection().toArray(pos, i * 3); az[i] = Math.random();
        const a = i / N * Math.PI * 2;
        cor[i * 2] = Math.pow(Math.sin(a), 3) * .95; cor[i * 2 + 1] = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17 + .12;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCor', new THREE.BufferAttribute(cor, 2)); g.setAttribute('aAz', new THREE.BufferAttribute(az, 1));

    const lista = Array.from({ length: ESTALLIDOS }, () => {
        const u = { u_e: { value: 0 }, u_cor: { value: 0 }, u_tam: { value: 1 }, u_px: uPx, u_c: { value: new THREE.Vector3() } };
        const m = new THREE.Points(g, new THREE.ShaderMaterial({
            uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            vertexShader: /* glsl */`
                attribute vec2 aCor; attribute float aAz; uniform float u_e, u_cor, u_tam, u_px; varying float vB;
                void main(){
                    float k = 1. - pow(1. - u_e, 4.);                               // sale rápido y se frena
                    vec3 p = mix(position*(.45 + .55*aAz), vec3(aCor*(.94 + .06*aAz), 0.), u_cor)*u_tam*k;
                    p.y -= u_e*u_e*u_tam*.30;                                       // cae un poco al apagarse
                    float chispa = mix(1., .45 + .55*sin(u_e*70. + aAz*50.), smoothstep(.40, .70, u_e));
                    vB = (1. - smoothstep(.45, 1., u_e))*chispa;
                    gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.);
                    gl_PointSize = u_px*(3.5 + 4.5*aAz)*(1.25 - .5*u_e);
                }`,
            fragmentShader: /* glsl */`
                uniform vec3 u_c; uniform float u_e; varying float vB;
                void main(){ vec2 q = gl_PointCoord*2. - 1.; float r = dot(q, q); if(r > 1. || vB <= 0.) discard;
                    gl_FragColor = vec4(mix(u_c, vec3(1.), exp(-u_e*14.) + exp(-r*7.)*.35)*exp(-r*2.6)*(1. - r)*vB*2.3, 1.); }`
        }));
        m.frustumCulled = false; m.visible = false; scene.add(m);
        return { m, u, edad: 0, vida: 1 };
    });

    let quedan = 0, espera = 0, n = 0;
    const lado = new THREE.Vector3(), arriba = new THREE.Vector3(), frente = new THREE.Vector3();
    function lanzar() {
        const f = lista.find(x => !x.m.visible); if (!f) return;
        const lejos = 560, alto = lejos * Math.tan(camera.fov * Math.PI / 360), ancho = alto * camera.aspect, corazon = n % 3 === 0;
        camera.matrixWorld.extractBasis(lado, arriba, frente);
        const x = corazon ? (Math.random() - .5) * .5 : (Math.random() - .5) * 1.5, y = corazon ? .15 + Math.random() * .3 : -.15 + Math.random() * .85;
        f.m.position.copy(camera.position).addScaledVector(frente, -lejos).addScaledVector(lado, x * ancho).addScaledVector(arriba, y * alto);
        f.m.quaternion.copy(camera.quaternion);                     // los corazones miran de frente
        f.u.u_cor.value = corazon ? 1 : 0; f.u.u_tam.value = Math.min(alto, ancho * 1.15) * (corazon ? .52 : .40 + Math.random() * .22);
        f.u.u_c.value.set(...(corazon ? COLORES[0] : COLORES[n % COLORES.length])); f.edad = 0; f.vida = corazon ? 2.6 : 1.8 + Math.random() * .6; f.m.visible = true; n++;
    }
    return {
        empezar(cuantos) { quedan = cuantos; espera = 0; n = 0; },
        actualizar(dt) {
            if (quedan > 0 && (espera -= dt) <= 0) { lanzar(); quedan--; espera = .22 + Math.random() * .42; }
            for (const f of lista) if (f.m.visible) { f.edad += dt; f.u.u_e.value = Math.min(1, f.edad / f.vida); if (f.edad >= f.vida) f.m.visible = false; }
        }
    };
}
