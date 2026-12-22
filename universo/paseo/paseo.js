// ── PASEO GUIADO ──────────────────────────────────────────────────────────
// Es opcional: solo empieza con su botón. Lleva la cámara de parada en parada
// (textos.js) y, al salir o terminar, la devuelve justo a donde estaba.
import * as THREE from 'three';
import { $ } from '../nucleo/config.js';
import { barra } from '../../reproductor/comun.js';
import { minimizar } from '../../reproductor/controles.js';
import { callar, ronronear } from '../gatitos/ronroneo.js';
import { PARADAS } from './textos.js';
import { crearVistas } from './vistas.js';

const suave = x => x * x * x * (x * (x * 6 - 15) + 10);

export function crearPaseo({ camera, controls, portales, lugares }) {
    const vistas = crearVistas(lugares);
    const paradas = PARADAS.filter(p => vistas[p.lugar]);     // si algo no cargó, esa parada se salta
    const calma = window.matchMedia('(prefers-reduced-motion: reduce)');

    // ── TARJETA CON LA FRASE ──────────────────────────────────────────────
    const caja = document.createElement('div'); caja.id = 'paseo'; caja.setAttribute('role', 'region'); caja.setAttribute('aria-label', 'Paseo guiado');
    caja.innerHTML = `
        <p aria-live="polite"></p>
        <div class="paseo-pie">
            <button type="button" class="paseo-salir">Salir</button>
            <span class="paseo-puntos" aria-hidden="true">${paradas.map(() => '<i></i>').join('')}</span>
            <button type="button" class="paseo-seguir"></button>
        </div>`;
    document.body.appendChild(caja);
    const frase = caja.querySelector('p'), seguir = caja.querySelector('.paseo-seguir'), puntos = [...caja.querySelectorAll('i')];

    // ── ESTADO ────────────────────────────────────────────────────────────
    let actual = -1, t = 0, dura = 0, volviendo = false, achicado = false;
    const casa = { pos: new THREE.Vector3(), giro: new THREE.Quaternion() };      // a dónde se vuelve
    const desde = { pos: new THREE.Vector3(), giro: new THREE.Quaternion() };     // inicio del tramo
    const hasta = { pos: new THREE.Vector3(), giro: new THREE.Quaternion() };     // fin del tramo (se mueve con su planeta)
    const v = { centro: new THREE.Vector3(), dir: new THREE.Vector3(), radio: 1, maximo: Infinity };
    const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

    function calcularDestino() {
        if (volviendo) { hasta.pos.copy(casa.pos); hasta.giro.copy(casa.giro); return; }
        v.maximo = Infinity; vistas[paradas[actual].lugar](v);
        // La distancia se adapta a la pantalla: en vertical hay que alejarse más
        const alto = camera.fov * Math.PI / 360, ancho = Math.atan(Math.tan(alto) * camera.aspect);
        const d = Math.min(v.maximo ?? Infinity, v.radio / Math.sin(Math.min(alto, ancho)) * 1.08);
        v.dir.normalize().applyAxisAngle(Y, Math.sin(t * .16) * .16);       // deriva muy lenta: la escena respira
        hasta.pos.copy(v.centro).addScaledVector(v.dir, d);
        v.centro.y -= d * .10;                                              // deja sitio abajo para la frase
        hasta.giro.setFromRotationMatrix(_m.lookAt(hasta.pos, v.centro, Y));
    }
    function viajar() {
        desde.pos.copy(camera.position); desde.giro.copy(camera.quaternion); t = 0;
        calcularDestino();
        dura = calma.matches ? .01 : volviendo ? 2.6 : Math.min(6.5, Math.max(3, 2.6 + desde.pos.distanceTo(hasta.pos) / 900));
    }
    function ir(n) {
        callar(); actual = n; caja.classList.remove('con-frase');
        puntos.forEach((p, i) => p.classList.toggle('ya', i <= n));
        seguir.textContent = n === paradas.length - 1 ? 'Terminar' : 'Siguiente';
        viajar();
    }
    function empezar() {
        if (actual >= 0 || volviendo || !paradas.length || portales.estaOcupado()) return;
        casa.pos.copy(camera.position); casa.giro.copy(camera.quaternion);
        controls.enabled = false; portales.bloquear(true);
        document.body.classList.add('paseo-activo'); caja.classList.add('visible');
        achicado = !barra.classList.contains('mini'); if (achicado) minimizar();
        ir(0); seguir.focus({ preventScroll: true });
    }
    function salir() {
        if (actual < 0) return;
        callar(); actual = -1; volviendo = true; caja.classList.remove('visible', 'con-frase');
        if (achicado && barra.classList.contains('mini')) minimizar();
        viajar();
    }
    function terminar() {
        volviendo = false; controls.enabled = true; portales.bloquear(false);
        document.body.classList.remove('paseo-activo');
    }
    const avanzar = () => { if (actual < 0) return; if (actual < paradas.length - 1) ir(actual + 1); else salir(); };

    $('btn-paseo').addEventListener('click', empezar);
    seguir.addEventListener('click', avanzar);
    caja.querySelector('.paseo-salir').addEventListener('click', salir);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') salir(); });

    return {
        empezar, salir, ir,
        get activo() { return actual >= 0 || volviendo; },
        /** Una vez por frame mientras está activo; sustituye a los controles normales */
        actualizar(dt) {
            t += dt; calcularDestino();
            const x = Math.min(1, t / dura), k = suave(x);
            if (x < 1) {
                // Vuela en arco por encima, para no atravesar el sol ni los planetas
                const alto = desde.pos.distanceTo(hasta.pos) * (volviendo ? .15 : .30);
                _p.lerpVectors(desde.pos, hasta.pos, .5); _p.y += alto;
                camera.position.set(0, 0, 0).addScaledVector(desde.pos, (1 - k) * (1 - k)).addScaledVector(_p, 2 * k * (1 - k)).addScaledVector(hasta.pos, k * k);
                if (camera.position.length() < 125) camera.position.setLength(125);
                camera.quaternion.slerpQuaternions(desde.giro, hasta.giro, k);
            } else { camera.position.copy(hasta.pos); camera.quaternion.copy(hasta.giro); }
            if (volviendo) { if (x >= 1) terminar(); return; }
            if (x > .62 && !caja.classList.contains('con-frase')) { frase.textContent = paradas[actual].texto; caja.classList.add('con-frase'); if (paradas[actual].ronronea) ronronear(); }
            if (t > dura + paradas[actual].segundos) avanzar();
        }
    };
}
