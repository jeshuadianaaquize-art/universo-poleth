// ── METEOROS, ESTRELLAS FUGACES Y COMETAS ─────────────────────────────────
import * as THREE from 'three';

// Una "estela" es una tira que siempre muestra su cara ancha a la cámara.
const VERT_ESTELA = /* glsl */`
    attribute vec3 aCab, aDir, aCol; attribute vec4 aPar; varying vec2 vQ; varying vec4 vPar; varying vec3 vCol;
    void main(){
        vQ = position.xy; vPar = aPar; vCol = aCol;               // x: 0 cabeza → 1 cola,  y: -1..1
        vec3 lado = normalize(cross(aDir, cameraPosition - aCab) + 1e-5);
        vec3 p = aCab - aDir*(position.x*1.06 - .06)*aPar.x + lado*position.y*aPar.y;
        gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.);
    }`;
function tira(x = 1) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }

export function crearFugaces({ scene }) {
    const N = 16, M = 26, T = N + M, g = tira();   // las últimas M son para la lluvia de estrellas
    const cab = new THREE.InstancedBufferAttribute(new Float32Array(T * 3), 3), dir = new THREE.InstancedBufferAttribute(new Float32Array(T * 3), 3), par = new THREE.InstancedBufferAttribute(new Float32Array(T * 4), 4), col = new THREE.InstancedBufferAttribute(new Float32Array(T * 3).fill(1), 3);
    [cab, dir, par, col].forEach(a => a.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aCab', cab); g.setAttribute('aDir', dir); g.setAttribute('aPar', par); g.setAttribute('aCol', col); g.instanceCount = T;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: VERT_ESTELA,
        fragmentShader: /* glsl */`
            varying vec2 vQ; varying vec4 vPar; varying vec3 vCol;
            void main(){
                float x = clamp(vQ.x, 0., 1.), y = min(abs(vQ.y), 1.), fuego = max(vPar.w, 0.);   // el MSAA puede extrapolar fuera de 0..1
                float cola = exp(-pow(y/(.10 + .30*(1.-x)), 2.))*pow(1. - x, 2.2)*smoothstep(0., .05, x);
                vec2 q = vec2((x - .055)*vPar.x/max(vPar.y, .01), y);
                float cabeza = exp(-dot(q,q)*9.);
                vec3 c = mix(vec3(.72,.86,1.), mix(vec3(1.,.36,.08), vec3(1.,.82,.5), pow(1.-x,4.)), fuego);
                if(vPar.w < 0.) c = mix(vCol, vec3(1.), pow(1.-x,6.)*.5)*1.35;
                gl_FragColor = vec4((c*cola*1.3 + mix(vec3(1.),vec3(1.,.86,.62),fuego)*cabeza*2.4)*vPar.z*smoothstep(1.,.6,y), 1.);
            }`
    }));
    m.frustumCulled = false; scene.add(m);

    const vivas = Array.from({ length: T }, () => ({ v: 0, max: 0, pos: new THREE.Vector3(), dir: new THREE.Vector3() }));
    let prox = [1.2, .5];
    function lanzar(fuego) {
        const f = vivas.find((x, i) => x.v >= x.max && i < N && (i < N / 2) === fuego); if (!f) return;
        const th = Math.random() * 6.283, r = (fuego ? 700 : 600) + Math.random() * 1100;
        f.pos.set(r * Math.cos(th), 250 + Math.random() * 650, r * Math.sin(th));
        f.dir.set((Math.random() - .5) * 1.7, -.55 - Math.random() * .7, (Math.random() - .5) * 1.7).normalize();
        f.vel = fuego ? 300 + Math.random() * 420 : 500 + Math.random() * 700; f.v = 0; f.max = fuego ? 1.6 + Math.random() * 1.3 : .8 + Math.random() * .7;
        f.largo = fuego ? 150 + Math.random() * 260 : 90 + Math.random() * 150; f.ancho = fuego ? 7 + Math.random() * 8 : 2.6 + Math.random() * 1.6; f.fuego = fuego ? 1 : 0;
    }
    // Lluvia de estrellas: todas caen en la misma dirección, en colores vivos
    const COLORES = [[1, .12, .55], [1, .07, .14], [.10, 1, .38], [1, .32, .72], [.62, .16, 1], [.08, .88, .85]];
    let proxLluvia = 14, porCaer = 0, cadencia = 0; const rumbo = new THREE.Vector3();
    function lluvia() { porCaer = 34; const a = Math.random() * 6.283; rumbo.set(Math.cos(a) * .75, -.62, Math.sin(a) * .75).normalize(); }
    function gota() {
        const i = vivas.findIndex((x, i) => i >= N && x.v >= x.max); if (i < 0) return;
        const f = vivas[i], th = Math.random() * 6.283, r = 500 + Math.random() * 1100;
        f.pos.set(r * Math.cos(th), 330 + Math.random() * 650, r * Math.sin(th)).addScaledVector(rumbo, -420);
        f.dir.copy(rumbo); f.dir.x += (Math.random() - .5) * .10; f.dir.y += (Math.random() - .5) * .08; f.dir.normalize();
        f.vel = 520 + Math.random() * 380; f.v = 0; f.max = 1.5 + Math.random() * .9; f.largo = 190 + Math.random() * 240; f.ancho = 4.5 + Math.random() * 4; f.fuego = -1;
        const c = COLORES[Math.random() * COLORES.length | 0]; col.array.set(c, i * 3); col.needsUpdate = true;
        porCaer--;
    }
    return {
        lluvia,
        actualizar(dt) {
            proxLluvia -= dt; if (proxLluvia <= 0) { lluvia(); proxLluvia = 42 + Math.random() * 25; }
            if (porCaer > 0 && (cadencia -= dt) <= 0) { gota(); cadencia = .06 + Math.random() * .22; }
            prox[0] -= dt; prox[1] -= dt;
            if (prox[0] <= 0) { lanzar(true); prox[0] = 2.2 + Math.random() * 3.2; }
            if (prox[1] <= 0) { lanzar(false); prox[1] = .9 + Math.random() * 1.9; }
            vivas.forEach((f, i) => {
                if (f.v < f.max) {
                    f.v += dt; f.pos.addScaledVector(f.dir, f.vel * dt); const t = Math.min(1, f.v / f.max);
                    f.pos.toArray(cab.array, i * 3); f.dir.toArray(dir.array, i * 3);
                    const a = Math.min(1, t / .15) * Math.min(1, (1 - t) / .35);
                    par.setXYZW(i, f.largo * Math.min(1, t * 5), f.ancho, Math.max(0, a), f.fuego);
                } else par.setXYZW(i, 0, 0, 0, 0);
            });
            cab.needsUpdate = dir.needsUpdate = par.needsUpdate = true;
        }
    };
}

// Cometa en órbita elíptica: la cola de iones (verde, recta) apunta siempre en
// contra del sol; la de polvo (rosada, ancha) queda un poco rezagada.
export function crearCometa({ scene, texRuido, uTiempo, a, e, incl, giro, fase, periodo, tam }) {
    const g = tira();
    const cab = new THREE.InstancedBufferAttribute(new Float32Array(6), 3), dir = new THREE.InstancedBufferAttribute(new Float32Array(6), 3), par = new THREE.InstancedBufferAttribute(new Float32Array(8), 4);
    g.setAttribute('aCab', cab); g.setAttribute('aDir', dir); g.setAttribute('aPar', par); g.instanceCount = 2;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: VERT_ESTELA,
        uniforms: { u_r: { value: texRuido }, u_t: uTiempo },
        fragmentShader: /* glsl */`
            varying vec2 vQ; varying vec4 vPar; uniform sampler2D u_r; uniform float u_t;
            void main(){
                float x = clamp(vQ.x*1.06 - .06, 0., 1.), y = vQ.y, ion = vPar.w;
                float ab = mix(.06 + .80*pow(x, .75), .05 + .34*x, ion);
                float hilos = texture2D(u_r, vec2(x*1.1 - u_t*.05, y/ab*.16 + .3)).r*.6 + texture2D(u_r, vec2(x*3. - u_t*.11, y/ab*.45)).g*.5;
                float cola = exp(-pow(y/ab, 2.)*2.4)*pow(1. - x, 1.7)*mix(.75 + .3*hilos, smoothstep(.28,.85,hilos)*1.7, ion)*smoothstep(0.,.03,vQ.x);
                vec2 q = vec2((vQ.x - .057)*vPar.x/max(vPar.y, .01), y);
                float r = length(q), coma = exp(-r*r*70.)*2.2 + exp(-r*8.)*.55;
                vec3 c = mix(vec3(1.,.26,.58)*.52, vec3(.12,.95,.60)*.58, ion)*cola + vec3(.55,1.,.74)*coma*(1. - ion);
                gl_FragColor = vec4(c*vPar.z*smoothstep(1.,.7,abs(y)), 1.);
            }`
    }));
    m.frustumCulled = false; scene.add(m);
    const rot = new THREE.Euler(incl, giro, 0), p = new THREE.Vector3(), v = new THREE.Vector3(), d = new THREE.Vector3(), b = a * Math.sqrt(1 - e * e);
    let M = fase;
    return {
        actualizar(dt) {
            M += dt * 6.283 / periodo; let E = M; for (let i = 0; i < 5; i++) E = M + e * Math.sin(E);
            p.set(a * (Math.cos(E) - e), 0, b * Math.sin(E)).applyEuler(rot); v.set(-a * Math.sin(E), 0, b * Math.cos(E)).applyEuler(rot).normalize();
            const r = p.length(), act = Math.min(1.25, Math.max(.35, 750 / r));
            d.copy(p).normalize().negate();                               // la cola va hacia -dir = lejos del sol
            p.toArray(cab.array, 0); p.toArray(cab.array, 3); d.toArray(dir.array, 3);
            d.addScaledVector(v, .30).normalize().toArray(dir.array, 0);
            par.setXYZW(0, tam * 6.5 * act, tam * 1.15, act, 0); par.setXYZW(1, tam * 11 * act, tam * .95, act, 1);
            cab.needsUpdate = dir.needsUpdate = par.needsUpdate = true;
        }
    };
}
