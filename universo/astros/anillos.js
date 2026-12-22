// ── ANILLOS ───────────────────────────────────────────────────────────────
import * as THREE from 'three';

/** Disco con textura que recibe la sombra de su planeta. op: ver crearPlaneta. */
export function crearAnillo(op, uCentro, uAnN) {
    const A = op.anillo, g = new THREE.RingGeometry(A.in, A.out, 160, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - A.in) / (A.out - A.in), .5);
    const an = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { u_tex: { value: A.tex }, u_c: uCentro, u_n: uAnN, u_R: { value: op.radio }, u_col: { value: A.color }, u_min: { value: A.min ?? .05 } },
        vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
        fragmentShader: /* glsl */`
            varying vec2 vUv; varying vec3 vW; uniform sampler2D u_tex; uniform vec3 u_c, u_n, u_col; uniform float u_R, u_min;
            void main(){
                vec4 t = texture2D(u_tex, vUv);
                vec3 L = normalize(-vW), V = normalize(cameraPosition - vW), o = vW - u_c;
                float b = dot(o, L), d2 = dot(o,o) - b*b;                       // sombra del planeta sobre el anillo
                float som = b < 0. ? smoothstep(u_R*u_R*.93, u_R*u_R*1.06, d2) : 1.;
                float mismo = step(0., dot(L,u_n)*dot(V,u_n));
                float contra = pow(max(dot(-V, L), 0.), 5.);
                float luz = mix(.42, 1., mismo) + contra*1.5*(1. - t.a*.6);
                gl_FragColor = vec4(t.rgb*u_col*(luz*som*1.12 + u_min), t.a);
            }`
    }));
    an.rotation.x = Math.PI / 2;
    return an;
}

// ── Texturas de anillos: miles de "surcos" y divisiones reales ────────────
export function texturaAnillo(tipo) {
    const s = 1024, c = document.createElement('canvas'); c.width = s; c.height = 1;
    const x = c.getContext('2d'), img = x.createImageData(s, 1);
    let sem = tipo === 'urano' ? 7 : 3; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    const surcos = [5, 11, 23, 47, 96, 170, 260].map(f => [f, az() * 6.28, 1 / Math.pow(f, .32)]);
    const paso = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
    const hueco = (t, p, w) => 1 - Math.exp(-Math.pow((t - p) / w, 2));
    for (let i = 0; i < s; i++) {
        const t = i / s; let r = 0;
        for (const [f, p, a] of surcos) r += Math.sin(t * f * 6.28 + p) * a;
        r = r * .13 + (az() - .5) * .10;
        let a, tono;
        if (tipo === 'urano') {
            a = .05 + .10 * paso(.2, .9, t); for (const [b, w, f] of [[.08, 90, .30], [.17, 120, .38], [.30, 70, .26], [.41, 130, .45], [.47, 140, .34], [.63, 60, .28], [.74, 120, .42], [.915, 45, .78]]) a += f * Math.exp(-Math.pow((t - b) * w, 2));
            a = (a * (1 + r * 1.6)) * paso(0, .05, t) * paso(1, .95, t); tono = [175, 180, 205];
        } else {
            // C (tenue) → B (densa) → División de Cassini → A → Encke
            const C = paso(0, .06, t) * paso(.30, .22, t) * .28, B = paso(.24, .33, t) * paso(.645, .625, t) * .94, A = paso(.70, .72, t) * paso(.985, .955, t) * .72;
            a = (C + B + A + .05 * paso(.62, .7, t) * paso(.76, .7, t)) * (1 + r) * hueco(t, .895, .006) * hueco(t, .43, .004);
            const k = .80 + r * .45 + B * .12; tono = [238 * k, 214 * k, 176 * k];
        }
        img.data.set([...tono.map(n => Math.min(255, n)), Math.max(0, Math.min(1, a)) * 255], i * 4);
    }
    x.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
