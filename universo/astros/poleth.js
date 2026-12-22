// ── PLANETA POLETH ────────────────────────────────────────────────────────
// Tiene luz propia: su lado nocturno brilla con sus nebulosas rosadas.
import * as THREE from 'three';
import { crearPlaneta } from './planeta.js';
import { crearRocas } from './rocas.js';
import { crearCartel } from './cartel.js';

export function crearPoleth({ scene, conTextura, texAnillo, uTiempo, esMovil }) {
    const g = THREE.MathUtils.degToRad;
    const grupo = new THREE.Group(); grupo.position.set(100, 20, 100); scene.add(grupo);
    const pPol = conTextura(crearPlaneta({
        radio: 30, color: '#ff88bb', atm: [1, .42, .78], atmF: .95, atmPropia: .55, rugoso: .25, gana: 1.05, noche: [.92, .70, .92], incl: g(-9), inclX: g(6),
        anillo: { in: 40, out: 64, tex: texAnillo, color: [1.1, .72, .84], min: .30 }
    }), 'planeta_poleth');
    grupo.add(pPol.grupo);
    pPol.grupo.add(crearRocas({ n: esMovil ? 160 : 340, rMin: 41, rMax: 64, alto: 1.3, tamMin: .16, tamMax: .95, vel: .13, tono: [.62, .42, .48], uTiempo, ambiente: .20 }));
    const cartel = crearCartel(); grupo.add(cartel);

    return {
        grupo, mesh: pPol.mesh,
        actualizar(k, camera) {
            pPol.mesh.rotation.y += .003 * k; pPol.sincronizar();
            cartel.quaternion.copy(camera.quaternion);
        }
    };
}
