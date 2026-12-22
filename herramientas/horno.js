// ── HORNO DE TEXTURAS ─────────────────────────────────────────────────────
// Los efectos caros (nebulosas volumétricas, cielo, galaxias, nubes) se
// calculan UNA sola vez y se guardan como imagen. En la página, cada frame
// solo tiene que leerla.
//
// Se trabaja por "teselas" (trocitos) para que ninguna orden a la GPU dure
// demasiado: evita congelar la página y que el driver la reinicie.
import * as THREE from 'three';
import { VERT_PANTALLA } from '../universo/nucleo/glsl.js';

export function crearHorno(renderer, alAvanzar = () => { }) {
    const gl = renderer.getContext();
    const escena = new THREE.Scene();
    const camara = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    quad.frustumCulled = false;
    escena.add(quad);

    const pausa = () => new Promise(r => setTimeout(r, 0));
    async function esperarGPU() {
        const senal = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        if (!senal) return pausa();
        const limite = performance.now() + 4000;
        do { await pausa(); }
        while (gl.clientWaitSync(senal, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() < limite);
        gl.deleteSync(senal);
    }

    async function pintar(material, destino, cara, teselas) {
        const { width, height, texture } = destino;
        const lado = Math.ceil(Math.sqrt(teselas));
        const autoClear = renderer.autoClear;
        const conMips = texture.userData.conMips;
        for (let i = 0; i < lado * lado; i++) {
            const x0 = Math.floor((i % lado) * width / lado), x1 = Math.floor((i % lado + 1) * width / lado);
            const y0 = Math.floor(Math.floor(i / lado) * height / lado), y1 = Math.floor((Math.floor(i / lado) + 1) * height / lado);
            destino.scissorTest = true;
            destino.scissor.set(x0, y0, x1 - x0, y1 - y0);
            // Los mipmaps solo hacen falta al terminar la última tesela
            texture.generateMipmaps = conMips && i === lado * lado - 1;
            quad.material = material;
            renderer.autoClear = false;
            renderer.setRenderTarget(destino, cara);
            renderer.render(escena, camara);
            renderer.setRenderTarget(null);
            renderer.autoClear = autoClear;
            await esperarGPU();
        }
        destino.scissorTest = false;
    }

    function materialDe(frag, uniforms) {
        return new THREE.ShaderMaterial({
            vertexShader: VERT_PANTALLA, fragmentShader: frag, uniforms,
            depthTest: false, depthWrite: false, blending: THREE.NoBlending
        });
    }

    async function hornear({ frag, uniforms = {}, ancho, alto = ancho, teselas = 1, repetir = false, mips = true }) {
        const destino = new THREE.WebGLRenderTarget(ancho, alto, {
            depthBuffer: false, magFilter: THREE.LinearFilter,
            minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
            wrapS: repetir ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping,
            wrapT: repetir === true ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping,
            generateMipmaps: mips
        });
        destino.texture.userData.conMips = mips;
        const mat = materialDe(frag, uniforms);
        await pintar(mat, destino, 0, teselas);
        mat.dispose();
        alAvanzar();
        return destino;
    }

    async function hornearCubo({ frag, uniforms = {}, lado, teselas = 4 }) {
        const destino = new THREE.WebGLCubeRenderTarget(lado, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter });
        destino.texture.userData.conMips = false;
        const mat = materialDe(frag, { ...uniforms, u_cara: { value: 0 } });
        for (let c = 0; c < 6; c++) {
            mat.uniforms.u_cara.value = c;
            await pintar(mat, destino, c, teselas);
            alAvanzar();
        }
        mat.dispose();
        return destino;
    }

    return { hornear, hornearCubo };
}
