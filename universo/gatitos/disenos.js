// ── DISEÑOS DE LOS GATITOS 3D ─────────────────────────────────────────────
// Cada diseño está esculpido a partir de su hoja de referencia (frente, perfil
// y espalda) con las herramientas de herramientas/gatito/.
//
// Datos de cada diseño. casco: color del aro (null = sin casco) · perfil: ajuste
// de la vista de lado sobre la cabeza · big: bigotes (alto, fondo, ancho, giro)
export const DISENOS = {
    coral:    { casco: '#ff6f9f', altoCasco: 0,  cuello: [0, 610, 60], cola: [0, 76, -190], perfil: [48, .62, 800, 925], cab: [545, 650], espalda: 1,  big: [0, 0, 1, 0] },
    turquesa: { casco: '#1fb6c4', altoCasco: 24, cuello: [0, 640, 50], cola: [0, 72, -190], perfil: [0, 0, 0, 1], cab: [575, 680], espalda: 1,  big: [31, 14, .9, 0] },
    morado:   { casco: '#a874f0', altoCasco: 22, cuello: [0, 640, 50], cola: [0, 72, -200], perfil: [0, 0, 0, 1], cab: [575, 680], espalda: 1,  big: [16, 14, .95, 0] }
};

// Dónde está cada gatito con su meteorito. giro: hacia dónde se sienta mirando
export const LUGARES = [
    { p: [-215, 150, 590], giro: .75 }, { p: [250, 265, 430], giro: -.8 }, { p: [330, -150, 330], giro: -.6 },     // cerca de la entrada
    { p: [-880, 262, -590], giro: .7 }, { p: [930, -210, 600], giro: -.7 }, { p: [270, 470, 1010], giro: .5 }, { p: [-1190, -290, 860], giro: .8 },   // en las nubes de fragmentos
    { p: [-520, -170, -330], giro: -.7 }, { p: [470, 210, -500], giro: .7 }, { p: [-470, -120, 420], giro: .65 }, { p: [60, 300, -640], giro: -.6 }, { p: [690, 120, 90], giro: .6 }
];
