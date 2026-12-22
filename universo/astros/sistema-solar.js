// ── SISTEMA SOLAR: planetas, sus órbitas y la Luna ────────────────────────
import * as THREE from 'three';
import { crearPlaneta } from './planeta.js';
import { texturaAnillo } from './anillos.js';

export function crearSistemaSolar({ scene, conTextura, nubes }) {
    const planetas = [];      // { p, radio, ang, vel, giro }
    const g = grados => THREE.MathUtils.degToRad(grados);
    const orbita = (p, radio, vel, giro) => { scene.add(p.grupo); planetas.push({ p, radio, ang: Math.random() * 6.283, vel, giro }); return p; };

    conTextura(orbita(crearPlaneta({ radio: 12, color: '#7a7872', rugoso: 1.5, sat: .12, gana: .95 }), 180, .003, .004), 'mercurio');
    conTextura(orbita(crearPlaneta({ radio: 13, color: '#d8c79a', atm: [1, .80, .45], atmF: .85, rugoso: .35, sat: .72, gana: 1.25, incl: g(3) }), 230, .0026, .003), 'venus');
    const tierra = conTextura(orbita(crearPlaneta({ radio: 28, color: '#1c3f66', tierra: true, nubes, atm: [.26, .55, 1], atmF: 1, rugoso: .8, sat: .82, incl: g(23.4), noche: [.022, .030, .055] }), 345, .002, .006), 'tieramor');
    conTextura(orbita(crearPlaneta({ radio: 10, color: '#9c5a3c', atm: [1, .55, .34], atmF: .35, rugoso: 1.2, sat: .74, gana: 1.15, incl: g(25) }), 460, .0024, .006), 'marte');
    conTextura(orbita(crearPlaneta({ radio: 38, color: '#d9c39a', atm: [.95, .78, .58], atmF: .42, atmAlto: 1.06, sat: .62, gana: 1.05, incl: g(3) }), 640, .0019, .010), 'jupiter');
    const aroSat = { in: 40, out: 76, tex: texturaAnillo('saturno'), color: [1.05, .97, .84] };
    const saturno = conTextura(orbita(crearPlaneta({ radio: 30, color: '#c9b27e', atm: [1, .86, .58], atmF: .40, atmAlto: 1.06, sat: .72, gana: 1.1, incl: g(-24), inclX: g(8), anillo: aroSat }), 790, .0013, .009), 'saturno');
    const aroUr = { in: 31, out: 52, tex: texturaAnillo('urano'), color: [.8, .84, 1], min: .10 };
    conTextura(orbita(crearPlaneta({ radio: 22, color: '#bdeef0', atm: [.50, .90, 1], atmF: .7, atmAlto: 1.09, sat: .8, gana: 1.5, incl: g(98), inclX: g(16), anillo: aroUr, noche: [.05, .07, .085] }), 940, .0017, .006), 'urano');
    conTextura(orbita(crearPlaneta({ radio: 21, color: '#3a5fcf', atm: [.25, .48, 1], atmF: .8, atmAlto: 1.09, sat: .95, gana: 1.6, incl: g(28), noche: [.045, .06, .10] }), 1060, .0015, .006), 'neptuno');
    conTextura(orbita(crearPlaneta({ radio: 6, color: '#b8a89a', rugoso: 1.2, sat: .8, gana: .78, incl: g(-57), noche: [.06, .06, .07] }), 1140, .0014, .003), 'pluton');

    // Luna: gira alrededor de la Tierra
    const luna = conTextura(crearPlaneta({ radio: 7.5, color: '#8a857c', rugoso: 1.8, sat: .4, gana: 1.15 }), 'luna');
    scene.add(luna.grupo);
    const lunaDat = { ang: Math.random() * 6.283 };

    return {
        planetas, tierra, saturno, texAnillo: aroSat.tex,
        actualizar(k, t) {
            for (const o of planetas) {
                o.ang += o.vel * k; o.p.mesh.rotation.y += o.giro * k;
                o.p.grupo.position.set(Math.cos(o.ang) * o.radio, 0, Math.sin(o.ang) * o.radio);
                o.p.sincronizar();
            }
            tierra.uniforms.u_nubesX.value = (t * .0012) % 1;
            lunaDat.ang += .004 * k; luna.mesh.rotation.y = -lunaDat.ang;
            luna.grupo.position.set(Math.cos(lunaDat.ang) * 52, Math.sin(lunaDat.ang) * 5, Math.sin(lunaDat.ang) * 52).add(tierra.grupo.position);
            luna.sincronizar();
        }
    };
}
