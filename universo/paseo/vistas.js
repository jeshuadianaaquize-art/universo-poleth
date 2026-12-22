// Desde dónde se mira cada parada. Todo se mueve, así que se calcula en cada
// frame: centro (qué se mira), dir (hacia dónde queda la cámara), radio (cuánto
// debe caber en pantalla) y maximo (sin alejarse más que eso).
import * as THREE from 'three';

const Y = new THREE.Vector3(0, 1, 0);

export function crearVistas({ sistema, poleth, gatitos }) {
    // Del lado iluminado: hacia el sol, un poco girada y desde arriba
    const planeta = (grupo, radio, giro = .7, alto = .28) => v => {
        v.centro.copy(grupo.position); v.radio = radio;
        v.dir.copy(grupo.position).negate().normalize().applyAxisAngle(Y, giro); v.dir.y = alto;
    };
    const fijo = (centro, radio, dir, maximo) => v => { v.centro.set(...centro); v.radio = radio; v.dir.set(...dir); v.maximo = maximo; };
    // Hacia el sol desde un objeto muy lejano
    const lejano = (centro, radio, maximo) => fijo(centro, radio, centro.map(n => -n), maximo);

    const vistas = {
        sol: fijo([0, 0, 0], 112, [-1, .26, .75]),     // desde el lado contrario al Planeta Poleth
        tierra: planeta(sistema.tierra.grupo, 40),
        saturno: planeta(sistema.saturno.grupo, 76, .8, .42),
        agujero: lejano([-3000, 1800, 1600], 330),
        corazon: lejano([-2750, 1080, -4700], 1250, 3900),
        poleth: v => { v.centro.copy(poleth.grupo.position); v.centro.y += 30; v.radio = 72; v.dir.set(1, .10, .55); }
    };
    gatitos.forEach((o, i) => {
        vistas['gatito' + i] = v => {
            const a = o.g.rotation.y + .32;
            v.centro.copy(o.centro); v.centro.y += 6; v.radio = 38; v.dir.set(Math.sin(a), .10, Math.cos(a));
        };
    });
    return vistas;
}
