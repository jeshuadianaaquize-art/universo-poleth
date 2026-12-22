// ── CONSTRUCCIÓN DEL UNIVERSO ─────────────────────────────────────────────
// Crea cada parte en orden y devuelve cómo animarlas todas en cada frame.
import { V, esMovil } from './nucleo/config.js';
import { camera, renderer, scene, uPulso, uPx, uTiempo } from './nucleo/escena.js';
import { fotosGatos, imagenesCielo, modelosGatitos, texturas } from './nucleo/carga.js';
import { crearCielo } from './cielo/cielo.js';
import { crearAgujeroNegro } from './cielo/agujeros.js';
import { crearAuroras } from './cielo/auroras.js';
import { crearCometa, crearFugaces } from './cielo/fugaces.js';
import { crearSol } from './astros/sol.js';
import { crearSistemaSolar } from './astros/sistema-solar.js';
import { crearPoleth } from './astros/poleth.js';
import { crearFragmentos } from './astros/fragmentos.js';
import { crearFotos } from './gatitos/fotos.js';
import { crearGatitos } from './gatitos/gatitos.js';
import { LUGARES } from './gatitos/disenos.js';
import { crearMensajes } from './mensajes/mensajes.js';
import { crearSorpresa } from './sorpresa/sorpresa.js';

// Todo se mueve en función del tiempo real (antes dependía de los FPS: en
// una pantalla de 144 Hz iba el doble de rápido y en un equipo lento, a tirones).
const RITMO = .4;

export async function construir({ portales }) {
    const cielo = crearCielo({ scene, renderer, imagenes: await imagenesCielo, esMovil, uTiempo, uPx });
    const { texRuido } = cielo;
    const sol = crearSol({ scene, texRuido, uTiempo, uPulso });

    // ── PLANETAS ──────────────────────────────────────────────────────────
    // Aparecen con un color provisional y reciben su textura al llegar
    const conTextura = (p, nombre) => { texturas[nombre].then(t => t && p.ponerTextura(t)); return p; };
    const sistema = crearSistemaSolar({ scene, conTextura, nubes: cielo.nubes });
    const poleth = crearPoleth({ scene, conTextura, texAnillo: sistema.texAnillo, uTiempo, esMovil });
    crearFragmentos({ scene, saturno: sistema.saturno, uTiempo, esMovil });

    portales.registrarPlaneta({ mesh: poleth.mesh, nombre: 'Planeta Poleth 🐱💗', radio: 30, video: `./videos/${esMovil ? 'poleth-cel.mp4' : 'poleth.mp4'}?v=${V}` });
    portales.registrarPlaneta({ mesh: sistema.tierra.mesh, nombre: 'Tierra', radio: 28, video: `./videos/${esMovil ? 'tierra-cel.mp4' : 'tierra.mp4'}?v=${V}` });

    // ── AGUJEROS NEGROS ───────────────────────────────────────────────────
    const bh = d => crearAgujeroNegro({ scene, cielo: cielo.cielo, texRuido, uTiempo, esMovil, ...d });
    bh({ pos: [-3000, 1800, 1600], rs: 46, normal: [.25, 1, .32], paleta: { hot: [1, .93, .80], warm: [1, .50, .14], cool: [.42, .07, .01] } });
    bh({ pos: [2500, -1700, -2600], rs: 40, normal: [-.35, 1, .25], paleta: { hot: [.86, .93, 1], warm: [.30, .52, 1], cool: [.08, .07, .42] } });
    bh({ pos: [-4500, 2600, -2200], rs: 34, normal: [.5, .85, -.1], paleta: { hot: [1, .97, .80], warm: [1, .76, .16], cool: [.45, .22, .01] } });

    const fugaces = crearFugaces({ scene });
    const cometas = [
        crearCometa({ scene, texRuido, uTiempo, a: 820, e: .62, incl: .42, giro: .6, fase: 2.1, periodo: 260, tam: 34 }),
        crearCometa({ scene, texRuido, uTiempo, a: 1150, e: .55, incl: -.55, giro: 2.9, fase: 4.4, periodo: 420, tam: 42 })
    ];

    // ── GATITOS Y MENSAJES ────────────────────────────────────────────────
    const fotos = await crearFotos({ scene, fotos: fotosGatos, poleth: poleth.grupo });
    crearAuroras({ scene, texRuido, uTiempo, esMovil });
    let astronautas = null;
    try {
        astronautas = crearGatitos({ scene, camera, modelos: await modelosGatitos, uTiempo, esMovil, lista: LUGARES });
    } catch (e) { console.warn('No se pudieron cargar los gatitos 3D', e); }
    const mensajes = crearMensajes({ scene, camera, uTiempo, uPx, gatitos: astronautas?.gatitos ?? [] });
    const sorpresa = crearSorpresa({ scene, camera, uPx });

    await Promise.all(Object.values(texturas));

    function actualizar(dt) {
        const k = dt * 60 * RITMO, t = uTiempo.value;
        sistema.actualizar(k, t); poleth.actualizar(k, camera);
        fotos.actualizar(t, k); cielo.actualizar(k); sol.actualizar(k);
        fugaces.actualizar(dt); astronautas?.actualizar(dt); sorpresa.actualizar(dt); for (const c of cometas) c.actualizar(dt);
    }
    return { actualizar, planetas: sistema.planetas, sistema, poleth, fugaces, astronautas, mensajes, sorpresa };
}
