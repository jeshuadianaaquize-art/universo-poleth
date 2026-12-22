// ── FRAGMENTOS ESPACIALES: cinturones, asteroides y restos de mundos ──────
import { crearRocas } from './rocas.js';

export function crearFragmentos({ scene, saturno, uTiempo, esMovil }) {
    const m = esMovil ? .42 : 1, q = n => Math.round(n * m);
    saturno.grupo.add(crearRocas({ n: q(520), rMin: 42, rMax: 78, alto: 1.1, tamMin: .16, tamMax: .95, vel: .11, tono: [.62, .54, .42], uTiempo }));
    // Cinturón principal entre Marte y Júpiter
    scene.add(crearRocas({ n: q(1500), rMin: 485, rMax: 592, alto: 17, tamMin: .45, tamMax: 3.6, vel: .026, tono: [.40, .35, .30], uTiempo }));
    scene.add(crearRocas({ n: q(360), rMin: 490, rMax: 588, alto: 13, tamMin: 1.2, tamMax: 6.5, vel: .024, tono: [.34, .32, .31], uTiempo, detalle: 2, semilla: 77 }));
    // Asteroides grandes con cráteres y cinturón exterior helado
    scene.add(crearRocas({ n: esMovil ? 7 : 16, rMin: 700, rMax: 1500, alto: 190, tamMin: 7, tamMax: 24, vel: .009, tono: [.38, .34, .30], uTiempo, detalle: esMovil ? 7 : 13, semilla: 1234 }));
    scene.add(crearRocas({ n: q(700), rMin: 1260, rMax: 1720, alto: 85, tamMin: .8, tamMax: 5.5, vel: .007, tono: [.44, .52, .62], uTiempo, semilla: 21, ambiente: .06 }));
    // Restos de mundos rotos: nubes de fragmentos a la deriva
    for (const [pos, radio, n, tono] of [[[-880, 230, -620], 130, 170, [.46, .36, .30]], [[960, -260, 640], 150, 190, [.36, .37, .42]], [[260, 420, 1080], 95, 90, [.45, .33, .38]], [[-1250, -340, 900], 170, 170, [.38, .34, .30]]]) {
        const c = crearRocas({ n: q(n), rMin: 0, rMax: radio, alto: radio * .42, tamMin: .7, tamMax: 13, vel: .010, tono, uTiempo, detalle: 3, semilla: 400 + n, cumulo: true, ambiente: .05 });
        c.position.set(...pos); c.rotation.set(pos[1] * .003, 0, pos[0] * .0004); scene.add(c);
    }
}
