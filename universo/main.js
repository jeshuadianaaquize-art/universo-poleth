// ── UNIVERSO POLETH · archivo principal ───────────────────────────────────
// Arranca todo y dibuja cada frame. Lo demás vive en su carpeta:
//   nucleo/    escena, cámara, carga y postproceso
//   entrada/   huella, Misha de humo y big bang
//   cielo/     estrellas, nebulosas, galaxias, auroras, agujeros negros
//   astros/    sol, planetas, anillos, rocas y el planeta Poleth
//   gatitos/   astronautas 3D y fotos flotantes
//   mensajes/  mensajes escondidos          portales/  entrar a un planeta
//   paseo/     paseo guiado (opcional)       sorpresa/  fuegos y carta final
import { nivelMusica } from '../reproductor/reproductor.js';
import { $ } from './nucleo/config.js';
import { camera, controls, post, renderer, scene, uPulso, uTiempo } from './nucleo/escena.js';
import { actualizarCamara } from './nucleo/camara.js';
import { cuandoToque, huellaLista } from './entrada/entrada.js';
import { crearPortales } from './portales/portales.js';
import { crearPaseo } from './paseo/paseo.js';
import { construir } from './construir.js';

let mundo = null;             // lo que devuelve construir()
let paseo = null;             // paseo guiado; solo empieza con su botón
let activo = false;           // empieza a dibujar al tocar la huella
const portales = crearPortales({ camera, controls, renderer, alTocar: (x, y, d) => mundo?.mensajes.tocar(x, y, d) });
cuandoToque(() => {
    activo = true;
    setTimeout(() => $('extras').classList.add('visible'), 5800);        // al terminar el vuelo de entrada
    setTimeout(() => { if (!paseo?.activo) mundo?.mensajes.pista(); }, 9300);
});

// ── BUCLE ─────────────────────────────────────────────────────────────────
let antes = 0;
function animar(ahora) {
    requestAnimationFrame(animar);
    const crudo = Math.min(1, (ahora - antes) / 1000); antes = ahora;
    // Nada que dibujar: pantalla de inicio o video a pantalla completa
    if (!activo || portales.estaMostrandoVideo() || window.universo?.pausa) return;
    const dt = Math.min(crudo, .1);
    uTiempo.value += dt;
    uPulso.value += (nivelMusica() - uPulso.value) * Math.min(1, dt * 7);

    if (!paseo.activo) { actualizarCamara(dt); controls.update(dt); }
    mundo.actualizar(dt);
    if (paseo.activo) paseo.actualizar(dt);
    portales.actualizar();
    post.render(scene, camera);
    post.medir(crudo);
}

// ── ARRANQUE ──────────────────────────────────────────────────────────────
const txtCarga = $('texto-carga');
try {
    mundo = await construir({ portales });
    const { mensajes, sorpresa, sistema, poleth, astronautas } = mundo;
    paseo = crearPaseo({ camera, controls, portales, lugares: { sistema, poleth, gatitos: astronautas?.gatitos ?? [] } });
    if (mensajes.completo()) sorpresa.recordar();
    mensajes.cuandoComplete(() => sorpresa.celebrar(() => !paseo.activo && !portales.estaOcupado()));
    // Primer dibujo oculto tras la pantalla de inicio: así los shaders ya
    // están compilados y no hay tirón al entrar.
    mundo.actualizar(.016); camera.lookAt(0, 0, 0);
    await Promise.all([renderer.compileAsync(scene, camera), huellaLista]);
    post.render(scene, camera);
    txtCarga.style.display = 'none'; $('fingerprint-wrap').style.display = 'flex';
    requestAnimationFrame(t => { antes = t; animar(t); });
    window.universo = { post, camera, controls, scene, renderer, uTiempo, paseo, ...mundo };   // para depurar desde la consola
} catch (e) {
    console.error('Error al crear el universo:', e);
    txtCarga.textContent = 'Ups... faltan algunas estrellas. Recarga la página 🐾';
}
