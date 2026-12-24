// Datos del cielo que comparten la página y la herramienta de horneado.
import * as THREE from 'three';

// Plano de la galaxia (compartido por el cielo horneado y las estrellas)
export const NORMAL_GALAXIA = new THREE.Vector3(.38, .86, .34).normalize();
export const CENTRO_GALAXIA = new THREE.Vector3(.35, 0, -1).projectOnPlane(NORMAL_GALAXIA).normalize();

// ── Lista de nebulosas ────────────────────────────────────────────────────
// p: posición · s: tamaño · g: grande (más resolución) · f: detalle · polvo: vetas oscuras
// i / m / e: color del centro, del medio y del borde
// t: 0 nube · 1 cáscara · 2 filamentos · 3 corazón
// apagada: no se dibuja ni se descarga (quítalo para volver a verla)
// Si cambias algo aquí hay que volver a generarlas con herramientas/hornear.html
export const NEBULOSAS = [
    // Gigantes de fondo
    { apagada: 1, p: [1500, 2500, -6600], s: 7600, t: 0, g: 1, f: 1.55, polvo: .55, i: [.62, 1, .84], m: [.05, .84, .44], e: [1, .12, .58] },
    { p: [-6200, -1500, 4900], s: 4600, t: 0, g: 1, f: 1.9, polvo: .6, i: [1, .70, .90], m: [1, .16, .60], e: [.58, .10, .95] },
    { p: [5400, -2100, 5200], s: 4300, t: 2, g: 1, f: 1.7, polvo: .2, i: [1, .50, .50], m: [1, .04, .08], e: [1, .08, .46] },
    { p: [-300, 2500, 7000], s: 7000, t: 0, g: 1, f: 1.7, polvo: .55, i: [.74, 1, .74], m: [.08, .92, .34], e: [1, .14, .50] },
    // Medianas
    { apagada: 1, p: [3300, 1150, -2900], s: 2500, t: 1, f: 2.0, polvo: .3, i: [1, .82, .92], m: [1, .20, .60], e: [1, .06, .16] },
    { apagada: 1, p: [-3300, -1250, -3500], s: 2900, t: 0, f: 2.1, polvo: .6, i: [.50, 1, .96], m: [.04, .72, .92], e: [.10, .30, 1] },
    { p: [4700, 450, 1800], s: 2300, t: 0, f: 2.3, polvo: .5, i: [.86, 1, .72], m: [.24, .96, .28], e: [.04, .72, .66] },
    { apagada: 1, p: [-4600, 1950, -3500], s: 1500, t: 1, f: 2.3, polvo: .2, i: [.58, 1, .82], m: [.05, .84, .50], e: [1, .12, .34] },
    { apagada: 1, p: [-3900, -1600, 3400], s: 1700, t: 2, f: 1.9, polvo: .1, i: [1, .76, .86], m: [1, .14, .42], e: [.72, .12, .95] },
    { apagada: 1, p: [-300, -2300, 5600], s: 1900, t: 0, f: 2.2, polvo: .6, i: [1, .54, .46], m: [1, .07, .07], e: [1, .06, .40] },
    { apagada: 1, p: [-5600, -500, -1300], s: 1700, t: 1, f: 2.6, polvo: .2, i: [.76, 1, .82], m: [.10, .96, .42], e: [1, .18, .54] },
    { apagada: 1, p: [2900, -2600, -4700], s: 2300, t: 2, f: 2.1, polvo: .1, i: [1, .70, .88], m: [1, .16, .56], e: [.26, .20, .90] },
    // Nebulosa corazón 💗
    { p: [-2750, 1080, -4700], s: 2750, t: 3, g: 1, f: 2.4, polvo: .18, i: [1, .66, .70], m: [1, .08, .20], e: [.95, .10, .72] },
    // Más color por todo el cielo
    { p: [-3300, 1650, 1150], s: 2300, t: 0, f: 2.0, polvo: .4, i: [1, .84, .96], m: [1, .28, .68], e: [.46, .14, .95] },
    { apagada: 1, p: [5200, -900, -3300], s: 2100, t: 0, f: 2.2, polvo: .4, i: [1, .70, .60], m: [1, .08, .12], e: [.70, .06, .60] },
    { p: [-900, -3000, -4600], s: 3000, t: 0, f: 1.8, polvo: .5, i: [.70, 1, .88], m: [.05, .82, .52], e: [.10, .34, 1] },
    { apagada: 1, p: [3000, 3600, 3000], s: 2700, t: 2, f: 1.8, polvo: .1, i: [1, .86, .96], m: [1, .24, .68], e: [.56, .14, 1] },
    { p: [4300, 2300, -4300], s: 2500, t: 0, f: 2.0, polvo: .35, i: [1, .44, .46], m: [1, .04, .08], e: [.92, .08, .58] },
    { apagada: 1, p: [-5400, 700, 1500], s: 2100, t: 2, f: 1.9, polvo: .1, i: [1, .52, .50], m: [1, .08, .12], e: [.62, .10, .86] },
    { apagada: 1, p: [-4300, 3300, -900], s: 2300, t: 1, f: 2.1, polvo: .2, i: [.78, 1, .80], m: [.12, .92, .36], e: [.10, .52, 1] },
];
