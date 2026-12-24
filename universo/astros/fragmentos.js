// ── FRAGMENTOS ESPACIALES: cinturones y asteroides ──────
import { crearRocas } from './rocas.js';

export function crearFragmentos({ scene, saturno, uTiempo, esMovil }) {
    const m = esMovil ? .42 : 1, q = n => Math.round(n * m);
    saturno.grupo.add(crearRocas({ n: q(520), rMin: 42, rMax: 78, alto: 1.1, tamMin: .16, tamMax: .95, vel: .11, tono: [.62, .54, .42], uTiempo }));
    // Cinturón principal entre Marte y Júpiter
    scene.add(crearRocas({ n: q(800), rMin: 485, rMax: 592, alto: 17, tamMin: .45, tamMax: 3.6, vel: .026, tono: [.40, .35, .30], uTiempo }));
    scene.add(crearRocas({ n: q(120), rMin: 490, rMax: 588, alto: 13, tamMin: 1.2, tamMax: 6.5, vel: .024, tono: [.34, .32, .31], uTiempo, detalle: 2, semilla: 77 }));
    // Asteroides grandes con cráteres
    scene.add(crearRocas({ n: esMovil ? 3 : 6, rMin: 700, rMax: 1500, alto: 190, tamMin: 7, tamMax: 24, vel: .009, tono: [.38, .34, .30], uTiempo, detalle: esMovil ? 7 : 13, semilla: 1234 }));
}
