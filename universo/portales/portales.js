// ── PORTALES DE PLANETAS (zoom + video) ──────────────────────────────
// Entrar a un planeta: detecta cuál tienes cerca, distingue un toque real de
// un arrastre de cámara, y hace el zoom, el destello y el video.
//
//   const portales = crearPortales({ camera, controls, renderer, alTocar });
//   portales.registrarPlaneta({ mesh, nombre, radio, video, distanciaActivacion });
//   portales.actualizar();      // en cada frame
import * as THREE from 'three';
import { crearPantalla } from './pantalla.js';
import { volarCamara } from './vuelo.js';

export function crearPortales({ camera, controls, renderer, alTocar }) {
    const { hintEl, hintTexto, flashEl, videoOverlayEl, videoEl, errorEl, cerrarBtn } = crearPantalla();

    // ── ESTADO ───────────────────────────────────────────────────────────
    const tactil = window.matchMedia('(pointer: coarse)').matches;
    const planetas = [];       // { mesh, nombre, radio, video, distanciaActivacion }
    const raycaster = new THREE.Raycaster();
    // La Tierra vive en la "capa de luz" 1 (para que solo la ilumine el sol
    // real) y el raycaster por defecto SOLO revisa la capa 0 — sin esto,
    // el click en la Tierra nunca se detectaba.
    raycaster.layers.enableAll();
    const mouseNDC = new THREE.Vector2();
    const _centro = new THREE.Vector3();
    const _pantalla = new THREE.Vector3();

    let planetaCercano = null;   // el planeta activable en este momento (o null)
    let enTransicion = false;    // bloquea nuevos clicks mientras se anima
    let bloqueado = false;       // durante el paseo guiado no se entra a los planetas

    // true SOLO durante el tramo en que el video ya está 100% a pantalla
    // completa y quieto (después de la transición de entrada, antes de
    // que se empiece a cerrar). main.js usa esto para dejar de
    // renderizar el universo 3D mientras tanto — no se ve nada de todas
    // formas (el video lo tapa entero) pero sin esto la GPU seguía
    // dibujando planetas/nebulosas/estrellas de fondo en cada frame,
    // compitiendo por recursos con la decodificación del video y
    // causando los entrecortes/lag durante la reproducción.
    let mostrandoVideo = false;
    let tPausa = 0;

    // Para distinguir click real de arrastre de cámara (OrbitControls usa
    // el mismo botón para rotar la escena, así que un click con movimiento
    // no debe contar como click).
    let pDownX = 0, pDownY = 0;

    function registrarPlaneta({ mesh, nombre, radio, video, distanciaActivacion }) {
        planetas.push({
            mesh,
            nombre,
            radio,
            video,
            distanciaActivacion: distanciaActivacion || radio * 30
        });
    }

    // ── DETECCIÓN DE CERCANÍA (llamado una vez por frame desde animate) ──
    function actualizar() {
        if (enTransicion || bloqueado) return;

        // De los planetas a tu alcance se elige el que estás mirando (el más
        // centrado en pantalla), no el más próximo a la cámara: si no, la
        // Tierra pasando por un lado impedía entrar a Poleth.
        let candidato = null;
        let distMin = Infinity, mejor = Infinity;

        for (const p of planetas) {
            p.mesh.getWorldPosition(_centro);
            const d = camera.position.distanceTo(_centro);
            p.alAlcance = d <= p.distanciaActivacion;
            if (!p.alAlcance) continue;
            _pantalla.copy(_centro).project(camera);
            const lejania = Math.hypot(_pantalla.x, _pantalla.y);
            if (_pantalla.z > 1 || Math.abs(_pantalla.x) > 1 || Math.abs(_pantalla.y) > 1 || lejania >= mejor) continue;
            mejor = lejania; distMin = d; candidato = p;
        }

        planetaCercano = candidato;

        if (!planetaCercano) {
            hintEl.classList.remove('visible');
            renderer.domElement.style.cursor = 'default';
            return;
        }

        // Proyectar el centro del planeta a coordenadas de pantalla para
        // colocar el globito "Click para explorar" justo encima de él.
        planetaCercano.mesh.getWorldPosition(_centro);
        _pantalla.copy(_centro).project(camera);

        const x = (_pantalla.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-_pantalla.y * 0.5 + 0.5) * window.innerHeight;
        // La etiqueta va justo encima del planeta, no tapándolo
        const alto = planetaCercano.radio / (distMin * Math.tan(camera.fov * Math.PI / 360)) * window.innerHeight / 2;
        hintEl.style.transform = `translate(${x}px, ${Math.max(40, y - alto - 10)}px) translate(-50%, -100%)`;
        const texto = `${tactil ? 'Toca' : 'Click'} para entrar a ${planetaCercano.nombre}`;
        if (hintTexto.textContent !== texto) hintTexto.textContent = texto;
        hintEl.classList.add('visible');
        renderer.domElement.style.cursor = 'pointer';
    }

    // ── DETECCIÓN DE CLICK (no arrastre) SOBRE EL PLANETA CERCANO ────────
    renderer.domElement.addEventListener('pointerdown', (e) => {
        pDownX = e.clientX; pDownY = e.clientY;
    });

    renderer.domElement.addEventListener('pointerup', (e) => {
        if (enTransicion) return;

        // Si el mouse se movió más de unos pocos píxeles, fue un arrastre
        // para rotar la cámara (OrbitControls), no un click real.
        const movimiento = Math.hypot(e.clientX - pDownX, e.clientY - pDownY);
        if (movimiento > 6) return;

        mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(mouseNDC, camera);

        const alcance = planetas.filter(p => p.alAlcance);
        const hit = raycaster.intersectObjects(alcance.map(p => p.mesh), false)[0];
        // Un gatito o una estrella secreta delante del planeta tiene prioridad
        if (alTocar?.(e.clientX, e.clientY, hit?.distance)) return;
        if (hit && !bloqueado) activarPortal(alcance.find(p => p.mesh === hit.object));
    });

    // ── SECUENCIA: ZOOM DE CÁMARA → DESTELLO → VIDEO ─────────────────────
    function activarPortal(target) {
        enTransicion = true;
        hintEl.classList.remove('visible');
        renderer.domElement.style.cursor = 'default';

        // Arrancamos a cargar el video YA (aunque todavía no se ve),
        // aprovechando los ~2.6s que dura el zoom + destello como tiempo
        // de precarga/buffer. Antes se empezaba a cargar recién al final
        // de esa animación, y el video arrancaba "en frío" — de ahí las
        // pausas/tirones de los primeros segundos.
        errorEl.style.display = 'none';
        errorEl.textContent = '';
        if (videoEl.src !== new URL(target.video, window.location.href).href) {
            videoEl.src = target.video;
            videoEl.load();
        }

        controls.enabled = false;
        const autoRotatePrevio = controls.autoRotate;
        controls.autoRotate = false;

        const posInicial = camera.position.clone();
        const targetInicial = controls.target.clone();

        const centroPlaneta = new THREE.Vector3();
        target.mesh.getWorldPosition(centroPlaneta);

        // Nos acercamos manteniendo la dirección actual de la cámara, para
        // que se sienta como "entrar" al planeta y no como un salto a otro
        // ángulo aleatorio.
        const direccion = new THREE.Vector3().subVectors(posInicial, centroPlaneta).normalize();
        const distanciaFinal = target.radio * 1.5;
        const posFinal = new THREE.Vector3().addVectors(centroPlaneta, direccion.multiplyScalar(distanciaFinal));

        volarCamara({
            camera, controls, posFinal, targetFinal: centroPlaneta, duracion: 2000,
            alLlegar: () => mostrarDestelloYVideo(target, posInicial, targetInicial, autoRotatePrevio)
        });
    }

    function mostrarDestelloYVideo(target, posInicial, targetInicial, autoRotatePrevio) {
        // Fase 1: destello blanco/azulado, como si atravesáramos la
        // atmósfera del planeta.
        flashEl.style.transition = 'opacity 0.55s ease-in';
        flashEl.style.opacity = '1';

        tPausa = setTimeout(() => {
            // Fase 2: mientras la pantalla sigue blanca, mostramos el video
            // (que ya lleva un par de segundos precargando desde el click).
            videoEl.currentTime = 0;
            videoEl.loop = true;
            videoOverlayEl.style.display = 'flex';
            // Avisa al módulo de letras (reproductor/letras.js) que estamos dentro de
            // un planeta, para que baje su posición y no choque con el
            // botón de "Volver al universo" de aquí arriba.
            document.body.classList.add('portal-planeta-abierto');
            videoEl.play().catch((err) => {
                console.error('[portal-video] play() rechazado', err);
            });

            requestAnimationFrame(() => { videoOverlayEl.style.opacity = '1'; });

            // Fase 3: se retira el destello, revelando el video debajo.
            flashEl.style.transition = 'opacity 0.7s ease-out';
            flashEl.style.opacity = '0';

            // Recién cuando termina esta transición de 0.7s (video 100%
            // opaco y quieto) dejamos de renderizar el universo 3D detrás.
            // Si lo hiciéramos antes, se notaría un "congelado" del fondo
            // durante el propio crossfade.
            tPausa = setTimeout(() => { mostrandoVideo = true; }, 700);

            // OJO: "enTransicion" se queda en true mientras el video está
            // abierto (recién se libera en cerrarPortal). Si se liberaba
            // aquí, actualizar() volvía a detectar el planeta como
            // "cercano" en cada frame (la cámara queda pegada a él) y el
            // globito de "Click para entrar" se re-mostraba ENCIMA del
            // video, tapando visualmente el botón de volver.
        }, 600);

        // Guardamos cómo volver, para el botón de cerrar.
        estadoRegreso = { posInicial, targetInicial, autoRotatePrevio };
    }

    let estadoRegreso = null;

    function volver() {
        if (!estadoRegreso) return;
        cerrarPortal(estadoRegreso);
        estadoRegreso = null;
    }
    cerrarBtn.addEventListener('click', volver);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') volver(); });

    function cerrarPortal({ posInicial, targetInicial, autoRotatePrevio }) {
        enTransicion = true;
        // Apenas se empieza a cerrar, el universo vuelve a renderizarse
        // (así ya se ve animándose durante el propio fundido de salida,
        // en vez de aparecer "congelado" y arrancar de golpe al final).
        // (si se cierra antes de que termine el fundido, se cancela la pausa
        // pendiente: si no, el universo se quedaba congelado para siempre).
        clearTimeout(tPausa);
        mostrandoVideo = false;
        flashEl.style.transition = 'opacity 0.7s ease-out';   // por si se cierra en pleno destello
        flashEl.style.opacity = '0';

        videoOverlayEl.style.opacity = '0';
        document.body.classList.remove('portal-planeta-abierto');
        setTimeout(() => {
            // Antes acá se hacía videoEl.removeAttribute('src') + load(),
            // lo que borraba TODO lo ya descargado/decodificado del video.
            // Resultado: si volvías a entrar al mismo planeta, el navegador
            // tenía que descargar y decodificar el video otra vez desde
            // cero (de ahí los tirones/lag). Ahora solo lo pausamos y lo
            // ocultamos, pero el <video> se queda con su "src" y su buffer
            // intactos. Si el usuario vuelve a este mismo planeta más
            // tarde, activarPortal() detecta que el src no cambió y no
            // vuelve a cargar nada: el video ya está listo y arranca al
            // toque. Solo se recarga de verdad cuando se entra a un
            // planeta CON UN VIDEO DISTINTO (ver el if en activarPortal).
            videoEl.pause();
            videoOverlayEl.style.display = 'none';
            errorEl.style.display = 'none';
        }, 700);

        // Volvemos suavemente a la posición y el objetivo de cámara que
        // había antes de entrar al planeta.
        volarCamara({
            camera, controls, posFinal: posInicial, targetFinal: targetInicial, duracion: 1500,
            alLlegar() {
                controls.enabled = true;
                controls.autoRotate = autoRotatePrevio;
                enTransicion = false;
            }
        });
    }

    function bloquear(si) {
        bloqueado = si;
        if (!si) return;
        hintEl.classList.remove('visible');
        renderer.domElement.style.cursor = 'default';
    }

    return { registrarPlaneta, actualizar, bloquear, estaOcupado: () => enTransicion, estaMostrandoVideo: () => mostrandoVideo };
}
