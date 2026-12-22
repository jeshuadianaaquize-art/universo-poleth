// Lleva la cámara y el punto al que mira de un lugar a otro, frenando al llegar.
export function volarCamara({ camera, controls, posFinal, targetFinal, duracion, alLlegar }) {
    const posInicial = camera.position.clone(), targetInicial = controls.target.clone();
    const inicio = performance.now();

    function tick(ahora) {
        const t = Math.min(1, (ahora - inicio) / duracion);
        const suave = 1 - Math.pow(1 - t, 3); // ease-out cúbico
        camera.position.lerpVectors(posInicial, posFinal, suave);
        controls.target.lerpVectors(targetInicial, targetFinal, suave);
        controls.update();
        if (t < 1) requestAnimationFrame(tick); else alLlegar();
    }
    requestAnimationFrame(tick);
}
