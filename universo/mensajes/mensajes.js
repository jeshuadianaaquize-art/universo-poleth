// ── MENSAJES ESCONDIDOS ───────────────────────────────────────────────────
// Se descubren tocando a los gatitos 3D y las estrellas rosadas. Los textos
// están en textos.js y el aspecto de la tarjeta en estilos/mensajes.css.
import * as THREE from 'three';
import { guardar, leer } from '../../reproductor/comun.js';
import { ronronear } from '../gatitos/ronroneo.js';
import { MENSAJES_ESTRELLAS, MENSAJES_GATITOS, PISTA } from './textos.js';

export function crearMensajes({ scene, camera, uTiempo, uPx, gatitos }) {
    const caja = document.createElement('div'); caja.id = 'mensaje'; caja.setAttribute('role', 'status');
    const nombre = document.createElement('b'), texto = document.createElement('div'), pie = document.createElement('small'), cerrar = document.createElement('button');
    cerrar.textContent = '✕'; cerrar.setAttribute('aria-label', 'Cerrar mensaje'); nombre.textContent = 'Misha 🐾'; caja.append(nombre, texto, pie, cerrar); document.body.appendChild(caja);
    let reloj = 0; const ocultar = () => { clearTimeout(reloj); caja.classList.remove('visible'); };
    cerrar.addEventListener('click', ocultar); document.addEventListener('keydown', e => { if (e.key === 'Escape') ocultar(); });

    // ── Estrellas especiales: rosadas y con un latido suave ───────────────
    const sitios = [[-520, 330, 420], [640, 260, -240], [-300, -260, -560], [420, -210, 620], [80, 520, -300]].slice(0, MENSAJES_ESTRELLAS.length);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sitios.flat(), 3));
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { u_t: uTiempo, u_px: uPx },
        vertexShader: `uniform float u_t, u_px; varying float vL; void main(){ vL = .78 + .22*sin(u_t*1.7 + position.x); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize = u_px*clamp(26000./gl_Position.w, 26., 90.)*(.85 + .15*vL); }`,
        fragmentShader: `varying float vL; void main(){ vec2 q = gl_PointCoord*2. - 1.; float r = length(q); if(r > 1.) discard; vec2 a = abs(q);
            float n = exp(-r*r*70.)*2.2 + exp(-r*6.)*.35, p = exp(-a.x*26.)*exp(-a.y*3.6) + exp(-a.y*26.)*exp(-a.x*3.6);
            gl_FragColor = vec4((vec3(1.,.42,.72)*(n + p*.9) + vec3(exp(-r*r*120.)))*vL*(1. - r), 1.); }`
    }));
    pts.frustumCulled = false; scene.add(pts);

    const total = gatitos.length + sitios.length, _v = new THREE.Vector3();
    // Los descubiertos se recuerdan entre visitas (se guardan en el navegador)
    const claves = [...gatitos.map((_, i) => 'g' + i), ...sitios.map((_, i) => 'e' + i)];
    const vistos = new Set((leer('mensajes') || '').split(',').filter(c => claves.includes(c)));
    const completo = () => vistos.size >= total;
    let alCompletar = () => { };
    function mostrar(clave, t) {
        const faltaban = !completo();
        vistos.add(clave); guardar('mensajes', [...vistos].join(',')); nombre.hidden = clave[0] !== 'g'; texto.textContent = t;
        pie.textContent = completo() ? '¡Los encontraste todos! 💖' : `${vistos.size} de ${total} mensajes encontrados`;
        caja.classList.add('visible'); clearTimeout(reloj); reloj = setTimeout(ocultar, 9000);
        if (faltaban && completo()) alCompletar();
    }
    // Pista al entrar, mientras quede alguno por descubrir
    function pista() {
        if (completo() || document.body.classList.contains('portal-planeta-abierto')) return;
        const n = total - vistos.size; nombre.hidden = true;
        texto.textContent = !vistos.size ? PISTA : n === 1 ? '¡Solo te falta un mensaje escondido! 🐾' : `Te faltan ${n} mensajes escondidos. ¡Sigue buscando! 🐾`;
        pie.textContent = vistos.size ? `${vistos.size} de ${total} mensajes encontrados` : `${total} mensajes escondidos`;
        caja.classList.add('visible'); reloj = setTimeout(ocultar, 7000);
    }
    const objetivos = [
        ...gatitos.map((o, i) => ({ p: o.centro, radio: o.radio, min: 24, clave: 'g' + i, texto: MENSAJES_GATITOS[i % MENSAJES_GATITOS.length], alTocar: () => { o.salto = 1; ronronear(); } })),
        ...sitios.map((s, i) => ({ p: new THREE.Vector3(...s), radio: 9, min: 24, clave: 'e' + i, texto: MENSAJES_ESTRELLAS[i] }))
    ];
    /** Devuelve true si el toque (en píxeles) cayó sobre un gatito o estrella más cercano que `limite`. */
    function tocar(x, y, limite = Infinity) {
        let mejor = null, dm = limite;
        const f = innerHeight / 2 / Math.tan(camera.fov * Math.PI / 360);
        for (const o of objetivos) {
            const d = camera.position.distanceTo(o.p); if (d >= dm) continue;
            _v.copy(o.p).project(camera); if (_v.z > 1) continue;
            const r = Math.max(o.min, o.radio / d * f);
            if (Math.hypot((_v.x * .5 + .5) * innerWidth - x, (-_v.y * .5 + .5) * innerHeight - y) < r) { mejor = o; dm = d; }
        }
        if (!mejor) return false;
        mejor.alTocar?.(); mostrar(mejor.clave, mejor.texto); return true;
    }
    return { tocar, ocultar, pista, objetivos, completo, cuandoComplete(f) { alCompletar = f; } };
}
