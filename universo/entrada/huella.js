// ── PANTALLA DE INICIO: huella → punto → Misha de humo ────────────────────
// Tiene su propio lienzo, que se borra de la memoria al terminar.
import * as THREE from 'three';
import { $, esMovil } from '../nucleo/config.js';
import { CHISPAS_F, CHISPAS_V, HUELLA_F, HUELLA_V, HUMO_F, HUMO_V, PUNTO_F } from './glsl.js';

// ✏️ Segundos desde que se toca la huella
const LEER = [0, .95], IDA = [.95, 2.15], GATA = [2.1, 3.6], FIN = [4.9, 5.7], FINAL = 5.35;
const HUMO = 47;               // forma del humo: con otro número, las volutas salen distintas
const tramo = ([a, b], t) => Math.min(1, Math.max(0, (t - a) / (b - a)));

function leerPixeles(img, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data;
}
export async function crearHuella() {
    const V = window.APP_VERSION, cargador = new THREE.TextureLoader(), boton = $('fp-btn'), pantalla = $('pantalla-inicio');
    const [tHuella, tMisha] = await Promise.all(['huella', 'misha_humo'].map(n => cargador.loadAsync(`./imagenes/web/${n}.webp?v=${V}`)));
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(0, 0);
    renderer.domElement.id = 'fp-lienzo'; pantalla.prepend(renderer.domElement);
    tHuella.anisotropy = 4;

    const escena = new THREE.Scene(), camara = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    const u = { u_t: { value: 0 }, u_leer: { value: 0 }, u_ida: { value: 0 }, u_ver: { value: 0 }, u_cerca: { value: 0 }, u_gata: { value: 0 }, u_fin: { value: 0 }, u_px: { value: 1 }, u_alto: { value: 1 }, u_huella: { value: tHuella }, u_misha: { value: tMisha } };
    const luz = (vertexShader, fragmentShader, mas = {}) => new THREE.ShaderMaterial({ uniforms: { ...u, ...mas }, vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    const poner = (geo, mat, orden) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = orden; m.frustumCulled = false; escena.add(m); return m; };
    const plano = new THREE.PlaneGeometry(1, 1), brillo = { value: 0 }, tiempo = { value: 0 }, sitio = { value: new THREE.Vector2() };
    const huella = poner(plano, luz(HUELLA_V, HUELLA_F), 1), punto = poner(plano, luz(HUELLA_V, PUNTO_F, { u_punto: brillo }), 3);
    const humo = poner(new THREE.PlaneGeometry(1.1, 1.3).translate(0, .52, 0), luz(HUMO_V, HUMO_F, { u_t: tiempo }), 2);

    // ── Chispas: cada una nace en una cresta y termina en un sitio de Misha ──
    const N = esMovil ? 4500 : 9000, pos = new Float32Array(N * 3), base = new Float32Array(N * 2), gata = new Float32Array(N * 2), az = new Float32Array(N * 4).map(Math.random);
    {
        const h = leerPixeles(tHuella.image, 256, 320), m = leerPixeles(tMisha.image, 1200, 700);
        for (let i = 0; i < N; i++) {
            let x, y, n = 0; do { x = Math.random(); y = Math.random(); } while (h[((y * 320 | 0) * 256 + (x * 256 | 0)) * 4] < 150 && ++n < 200);
            base[i * 2] = x - .5; base[i * 2 + 1] = .5 - y; pos[i * 3 + 2] = Math.hypot((x - .5) * .8, y - .5) * 2;
            n = 0; const orilla = i % 5 < 3; let d;                              // la mayoría en el contorno
            do { x = Math.random() * 600 | 0; y = Math.random() * 700 | 0; d = m[(y * 1200 + x) * 4]; } while ((orilla ? d < 124 || d > 142 : d < 140) && ++n < 400);
            gata[i * 2] = (x - 300) / 560; gata[i * 2 + 1] = (644 - y) / 560;
        }
    }
    const gc = new THREE.BufferGeometry(), aPos = new THREE.BufferAttribute(pos, 3);
    gc.setAttribute('position', aPos); gc.setAttribute('aGata', new THREE.BufferAttribute(gata, 2)); gc.setAttribute('aAz', new THREE.BufferAttribute(az, 4));
    const chispas = new THREE.Points(gc, luz(CHISPAS_V, CHISPAS_F, { u_punto: sitio })); chispas.renderOrder = 4; chispas.frustumCulled = false; escena.add(chispas);

    // ── Medidas, en píxeles de la página ──────────────────────────────────
    let deHumo = false, detalle = esMovil ? 3.8e5 : 8e5, lentos = 0;
    function medir() {
        const W = innerWidth, H = innerHeight, b = boton.getBoundingClientRect(), alto = Math.min(H * .70, W * 1.22);
        const total = deHumo ? Math.sqrt(detalle / (W * H)) : 9;            // el humo no necesita tanta nitidez
        renderer.setPixelRatio(Math.min(devicePixelRatio, esMovil ? 2 : 1.75, total)); renderer.setSize(W, H, false);
        camara.left = -W / 2; camara.right = W / 2; camara.top = H / 2; camara.bottom = -H / 2; camara.updateProjectionMatrix();
        const x = b.left + b.width / 2 - W / 2, y = H / 2 - b.top - b.height / 2;
        huella.position.set(x, y, 0); huella.scale.set(b.width, b.height, 1);
        for (let i = 0; i < N; i++) { pos[i * 3] = x + base[i * 2] * b.width; pos[i * 3 + 1] = y + base[i * 2 + 1] * b.height; } aPos.needsUpdate = true;
        sitio.value.set(0, -alto * .53); humo.position.set(0, -alto * .53, 0); humo.scale.set(alto, alto, 1);
        punto.position.copy(humo.position); punto.scale.setScalar(alto * .95); u.u_alto.value = alto; u.u_px.value = renderer.getPixelRatio();
    }
    addEventListener('resize', medir);
    boton.addEventListener('pointerenter', () => { boton.dataset.cerca = 1; }); boton.addEventListener('pointerleave', () => { delete boton.dataset.cerca; });

    // ── Bucle ─────────────────────────────────────────────────────────────
    let viva = true, humoDe = HUMO, t = -1, antes = 0, avisar = null;
    function cuadro(ahora) {
        if (!viva) return; requestAnimationFrame(cuadro);
        const dt = Math.min(.1, Math.max(0, (ahora - antes) / 1000)); antes = ahora;
        if (!boton.offsetWidth && t < 0) return;                       // todavía está cargando
        if (huella.scale.x === 1) medir();
        u.u_t.value += dt; u.u_ver.value = Math.min(1, u.u_ver.value + dt * 1.4); u.u_cerca.value += ((boton.dataset.cerca ? 1 : 0) - u.u_cerca.value) * Math.min(1, dt * 8);
        if (t >= 0) {
            t += dt; tiempo.value = t + humoDe;
            u.u_leer.value = tramo(LEER, t); u.u_ida.value = tramo(IDA, t); u.u_gata.value = tramo(GATA, t); u.u_fin.value = tramo(FIN, t);
            const llega = tramo([1.45, 2.15], t), pasa = tramo([2.2, 3.1], t); brillo.value = llega * llega * (1 + 1.6 * Math.exp(-(((t - 2.2) / .14) ** 2))) * (1 - pasa * .72) * (1 - u.u_fin.value);
            if (!deHumo && t >= GATA[0]) { deHumo = true; medir(); }
            if (deHumo && t < FIN[0] && (lentos = dt > .026 ? lentos + 1 : Math.max(0, lentos - 1)) > 7 && detalle > 1e5) { detalle *= .5; lentos = -6; medir(); }   // equipo lento
            if (t >= FINAL && avisar) { const f = avisar; avisar = null; f(); }
        }
        huella.visible = u.u_ida.value < 1; chispas.visible = t >= IDA[0]; punto.visible = brillo.value > 0; humo.visible = u.u_gata.value > 0;
        renderer.render(escena, camara);
    }
    for (const m of [humo, chispas, punto]) m.visible = true;
    await renderer.compileAsync(escena, camara);                       // sin tirones a mitad del efecto
    requestAnimationFrame(cuadro);

    return {
        /** Empieza el efecto; avisa cuando toca pasar al universo */
        tocar(f) { avisar = f; t = 0; },
        /** Un segundo toque lo adelanta hasta el final */
        saltar() { if (t > IDA[1] && t < FIN[0]) t = FIN[0]; },
        irA(s, forma = HUMO) { t = s; humoDe = forma; },          // para probar
        terminar() {
            viva = false; removeEventListener('resize', medir);
            for (const m of [huella, punto, humo, chispas]) { m.geometry.dispose(); m.material.dispose(); }
            tHuella.dispose(); tMisha.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
        }
    };
}
