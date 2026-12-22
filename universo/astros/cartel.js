// ── CARTEL SOBRE EL PLANETA POLETH ────────────────────────────────────────
// ✏️  El texto se cambia en "lineas".
import * as THREE from 'three';

export function crearCartel() {
    const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 900;
    const ctx = cv.getContext('2d');
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff69b4'; ctx.shadowBlur = 30; ctx.fillStyle = '#ffe0f0';
    ctx.font = 'italic bold 62px Segoe UI, sans-serif'; ctx.fillText('Poleth…', 700, 80);
    ctx.shadowBlur = 8; ctx.fillStyle = '#ffffff'; ctx.font = '28px Segoe UI, sans-serif';
    const lineas = ['si algún día el universo dejara de tener estrellas,', 'igual seguiría siendo hermoso porque tú existirías dentro de él.', '', 'Entre galaxias, canciones suaves y Misha flotando por el espacio,', 'encontré mi lugar favorito… y eres tú.', 'Cada planeta de este pequeño universo guarda algo', 'de lo mucho que me haces sentir:', 'calma, felicidad, ternura y esa sensación bonita de hogar.', '', 'Ojalá pudieras verte como yo te veo:', 'como la estrella más linda en un cielo infinito. ✨', '', 'Y si algún día te pierdes entre el ruido del mundo,', 'recuerda esto: en algún rincón del universo siempre habrá', 'un lugar hecho solo para ti…', 'donde Misha flota, la música nunca termina', 'y mi corazón te seguirá eligiendo una y otra vez. 🐾💫'];
    let yL = 160; lineas.forEach(l => { if (l === '') { yL += 18; return; } ctx.fillText(l, 700, yL); yL += 42; });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const cartel = new THREE.Mesh(new THREE.PlaneGeometry(90, 58), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    cartel.position.y = 68; cartel.renderOrder = 5;
    return cartel;
}
