// ── POSTPROCESO Y CALIDAD ADAPTATIVA ──────────────────────────────────────
// Escena en HDR → bloom por pirámide (baja a mitades y vuelve a subir, muy
// barato) → tono, viñeta y tramado. La resolución interna se ajusta sola
// según lo que aguante cada equipo.
import * as THREE from 'three';
import { VERT_PANTALLA } from './glsl.js';

export function crearPost({ renderer, esMovil, uPx }) {
    const gl = renderer.getContext();
    const flotante = !!gl.getExtension('EXT_color_buffer_float');
    const hdr = flotante || !!gl.getExtension('EXT_color_buffer_half_float');
    // R11F_G11F_B10F: HDR sin canal alfa, la mitad de memoria y ancho de banda
    const formato = { type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, ...(flotante ? { format: 'RGB', internalFormat: 'R11F_G11F_B10F' } : {}) };
    const PRESUPUESTO = esMovil ? 1.1e6 : 2.2e6;     // máximo de píxeles 3D por frame
    const dpr = Math.min(window.devicePixelRatio || 1, esMovil ? 1.6 : 1.75);
    const NIVELES = esMovil
        ? [{ e: 1, msaa: 2 }, { e: 1, msaa: 0 }, { e: .85, msaa: 0 }, { e: .72, msaa: 0 }, { e: .60, msaa: 0 }, { e: .50, msaa: 0 }]
        : [{ e: 1, msaa: 4 }, { e: 1, msaa: 2 }, { e: .85, msaa: 2 }, { e: .72, msaa: 2 }, { e: .60, msaa: 0 }, { e: .50, msaa: 0 }, { e: .40, msaa: 0 }];
    let nivel = 2, escena3d = null;
    const forzado = new URLSearchParams(location.search).get('calidad');
    if (forzado !== null) nivel = Math.min(NIVELES.length - 1, Math.max(0, parseInt(forzado) || 0));

    const PASADAS = esMovil ? 4 : 5;
    const piramide = [];
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), esc = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; esc.add(quad);
    const mat = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VERT_PANTALLA, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...extra });

    const mBajar = mat(/* glsl */`
        varying vec2 vUv; uniform sampler2D u_t; uniform vec2 u_px; uniform float u_primero;
        vec3 S(vec2 o){ vec3 c = texture2D(u_t, vUv + o*u_px).rgb; return c.r + c.g + c.b >= 0. ? clamp(c, 0., 24.) : vec3(0.); }  // un píxel inválido no contamina el resto
        void main(){
            vec3 c;
            if(u_primero > .5) c = (S(vec2(-1,-1))+S(vec2(1,-1))+S(vec2(-1,1))+S(vec2(1,1)))*.25;   // 4 lecturas bilineales = 16 píxeles
            else c = S(vec2(0.))*.125 + (S(vec2(-2,-2))+S(vec2(2,-2))+S(vec2(-2,2))+S(vec2(2,2)))*.03125
                   + (S(vec2(0,-2))+S(vec2(0,2))+S(vec2(-2,0))+S(vec2(2,0)))*.0625
                   + (S(vec2(-1,-1))+S(vec2(1,-1))+S(vec2(-1,1))+S(vec2(1,1)))*.125;
            if(u_primero > .5){ float l = max(c.r, max(c.g, c.b)); float k = max(l - .78, 0.); c *= k*k/(k + .35)/max(l, 1e-4); }
            gl_FragColor = vec4(c, 1.);
        }`, { u_t: { value: null }, u_px: { value: new THREE.Vector2() }, u_primero: { value: 0 } });
    const mSubir = mat(/* glsl */`
        varying vec2 vUv; uniform sampler2D u_t; uniform vec2 u_px;
        vec3 S(vec2 o){ return texture2D(u_t, vUv + o*u_px).rgb; }
        void main(){ gl_FragColor = vec4((S(vec2(0.))*4. + (S(vec2(1,0))+S(vec2(-1,0))+S(vec2(0,1))+S(vec2(0,-1)))*2. + S(vec2(1,1))+S(vec2(-1,1))+S(vec2(1,-1))+S(vec2(-1,-1)))/16., 1.); }`,
        { u_t: { value: null }, u_px: { value: new THREE.Vector2() } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    const mFinal = mat(/* glsl */`
        varying vec2 vUv; uniform sampler2D u_t, u_b; uniform float u_expo, u_semilla;
        float az(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x+q.y)*q.z); }
        void main(){
            vec3 c = texture2D(u_t, vUv).rgb + texture2D(u_b, vUv).rgb*.62;
            c *= u_expo;
            // Tono con "hombro": deja intactos fotos y texto (<.7) y comprime
            // solo las altas luces, que tienden a blanco como en una cámara
            float l = max(c.r, max(c.g, c.b));
            if(l > .7){ float n = .7 + .3*(1. - exp(-(l - .7)/.62)); c *= n/l; c = mix(c, vec3(n), .42*(1. - exp(-(l - .7)*.22))); }
            vec2 q = vUv - .5; c *= 1. - dot(q, q)*.38;
            c = mix(c*12.92, 1.055*pow(max(c, 0.), vec3(1./2.4)) - .055, step(.0031308, c));
            c += (az(gl_FragCoord.xy + u_semilla) - .5)*1.6/255.;
            gl_FragColor = vec4(c, 1.);
        }`, { u_t: { value: null }, u_b: { value: null }, u_expo: { value: 1 }, u_semilla: { value: 0 } });

    function dimensionar() {
        const w = window.innerWidth, h = window.innerHeight, n = NIVELES[nivel];
        renderer.setPixelRatio(dpr); renderer.setSize(w, h);
        const escala = Math.min(dpr, Math.sqrt(PRESUPUESTO / (w * h))) * n.e;
        const W = Math.max(2, Math.round(w * escala)), H = Math.max(2, Math.round(h * escala));
        if (!escena3d || escena3d.samples !== n.msaa) {
            escena3d?.dispose();
            escena3d = new THREE.WebGLRenderTarget(W, H, { ...formato, samples: n.msaa, depthBuffer: true });
        } else escena3d.setSize(W, H);
        uPx.value = Math.max(escala, .75);
        for (let i = 0; i < PASADAS; i++) {
            const a = Math.max(2, W >> (i + 2)), b = Math.max(2, H >> (i + 2));   // empieza en 1/4
            if (piramide[i]) piramide[i].setSize(a, b);
            else piramide[i] = new THREE.WebGLRenderTarget(a, b, { ...formato, depthBuffer: false });
        }
    }
    function pase(m, destino) { quad.material = m; renderer.setRenderTarget(destino); renderer.render(esc, cam); }

    // ── Control de calidad ────────────────────────────────────────────────
    // Baja la resolución interna si los frames tardan de más y la sube cuando
    // sobra potencia. Si bajar no mejora nada (pantalla limitada a 30 Hz, ahorro
    // de batería...), la GPU no es el problema: se devuelve la nitidez y se espera.
    let suma = 0, n = 0, espera = 1.5, techo = 0, tTecho = 0, prueba = null, bloqueo = 0, caidas = 0, fallos = 0;
    function medir(dt) {
        if (forzado !== null || document.hidden || dt > .4) return;
        if (espera > 0) { espera -= dt; return; }
        suma += dt; n++;
        if (suma < 1.2) return;
        const media = suma / n, lapso = suma; suma = 0; n = 0; tTecho -= lapso; bloqueo -= lapso;
        if (tTecho <= 0) techo = 0;
        const ir = (x, pausa) => { nivel = Math.min(NIVELES.length - 1, Math.max(0, x)); espera = pausa; dimensionar(); };
        if (prueba) {
            // Con vsync un escalón puede no notarse: se sigue bajando hasta el fondo
            // antes de concluir que la GPU no es el problema
            const p = prueba, sirve = media <= p.media * .9;
            if (!sirve && nivel < NIVELES.length - 1) return ir(nivel + 2, .4);
            prueba = null;
            if (!sirve) { bloqueo = 60 * 3 ** Math.min(4, fallos++); return ir(p.nivel, 1); }
        }
        if (media > .0225 && nivel < NIVELES.length - 1 && bloqueo <= 0) {
            // Cada caída alarga la espera antes de volver a intentar subir (45 s, 90 s...)
            prueba = { media, nivel }; techo = nivel + 1; tTecho = 45 * 2 ** Math.min(5, caidas++);
            ir(nivel + (media > .030 ? 2 : 1), .5);
        } else if (media < .0178 && nivel > techo) ir(nivel - 1, 2);
    }

    dimensionar();
    return {
        dimensionar, medir, fijar(n) { nivel = n; dimensionar(); }, exposicion: mFinal.uniforms.u_expo,
        get estado() { return { nivel, ancho: escena3d.width, alto: escena3d.height, msaa: escena3d.samples, hdr }; },
        render(scene, camera) {
            renderer.autoClear = true;
            renderer.setRenderTarget(escena3d); renderer.render(scene, camera);
            renderer.autoClear = false;
            let origen = escena3d;
            for (let i = 0; i < PASADAS; i++) {
                mBajar.uniforms.u_t.value = origen.texture; mBajar.uniforms.u_px.value.set(1 / origen.width, 1 / origen.height);
                mBajar.uniforms.u_primero.value = i ? 0 : 1;
                pase(mBajar, piramide[i]); origen = piramide[i];
            }
            for (let i = PASADAS - 1; i > 0; i--) {
                mSubir.uniforms.u_t.value = piramide[i].texture; mSubir.uniforms.u_px.value.set(1 / piramide[i].width, 1 / piramide[i].height);
                pase(mSubir, piramide[i - 1]);
            }
            mFinal.uniforms.u_t.value = escena3d.texture; mFinal.uniforms.u_b.value = piramide[0].texture;
            mFinal.uniforms.u_semilla.value = (mFinal.uniforms.u_semilla.value + 7.13) % 251;
            pase(mFinal, null);
        }
    };
}
