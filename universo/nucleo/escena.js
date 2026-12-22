// ── ESCENA: renderer, cámara, controles y valores compartidos ─────────────
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { $, esMovil } from './config.js';
import { crearPost } from './post.js';

export let renderer;
try {
    // El suavizado de bordes lo hace post.js sobre la imagen interna
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
} catch (e) {
    $('texto-carga').textContent = 'Este navegador no puede mostrar gráficos 3D 😿 Prueba con Chrome, Edge o Safari actualizado.';
    throw e;
}
renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement);

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 30000);
camera.position.set(0, 440, 2700);
export const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = .06;
controls.autoRotate = true; controls.autoRotateSpeed = .5;
controls.enablePan = false;
controls.minDistance = 90; controls.maxDistance = 4000;

// Valores compartidos por todos los shaders
export const uTiempo = { value: 0 }, uPx = { value: 1 }, uPulso = { value: 0 };
export const post = crearPost({ renderer, esMovil, uPx });

let tRes = 0;
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    clearTimeout(tRes); tRes = setTimeout(post.dimensionar, 60);
});
