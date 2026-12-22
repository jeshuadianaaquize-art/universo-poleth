// ── ELEMENTOS EN PANTALLA DE LOS PORTALES: etiqueta, destello y video ─────
// Su aspecto está en estilos/portales.css.
export function crearPantalla() {
    const hintEl = document.createElement('div');
    hintEl.id = 'portal-hint';
    hintEl.innerHTML = `<span class="punto"></span><span id="portal-hint-texto">Click para explorar</span>`;
    document.body.appendChild(hintEl);
    const hintTexto = hintEl.querySelector('#portal-hint-texto');

    const flashEl = document.createElement('div');
    flashEl.id = 'portal-flash';
    document.body.appendChild(flashEl);

    const videoOverlayEl = document.createElement('div');
    videoOverlayEl.id = 'portal-video-overlay';
    videoOverlayEl.innerHTML = `
        <video id="portal-video" playsinline muted preload="auto"></video>
        <div class="portal-error" id="portal-error-texto"></div>
        <button id="portal-cerrar-btn">✕ Volver al universo</button>
    `;
    document.body.appendChild(videoOverlayEl);
    const videoEl = videoOverlayEl.querySelector('#portal-video');
    const errorEl = videoOverlayEl.querySelector('#portal-error-texto');
    const cerrarBtn = videoOverlayEl.querySelector('#portal-cerrar-btn');

    // Sin audio: son videos de timelapse/paisaje, no necesitan sonido, y
    // así nos evitamos por completo el bloqueo de autoplay-con-sonido de
    // los navegadores.
    videoEl.muted = true;

    videoEl.addEventListener('error', () => {
        const codigo = videoEl.error ? videoEl.error.code : '?';
        errorEl.style.display = 'block';
        errorEl.textContent = `No se pudo reproducir "${videoEl.src.split('/').pop()}" (código de error ${codigo}). ` +
            `Revisa que el archivo exista en esa ruta y que sea un .mp4 válido (H.264).`;
        console.error('[portal-video] Error al cargar/reproducir', videoEl.src, videoEl.error);
    });

    return { hintEl, hintTexto, flashEl, videoOverlayEl, videoEl, errorEl, cerrarBtn };
}
