// ── SOL ───────────────────────────────────────────────────────────────────
// Fotosfera con granulación, manchas y oscurecimiento del limbo + una corona
// con rayos y protuberancias. Los valores pasan de 1 a propósito (HDR): el
// brillo que "se derrama" lo hace el bloom de post.js.
import * as THREE from 'three';
import { RUIDO } from '../nucleo/glsl.js';

export const RADIO_SOL = 50;

export function crearSol({ scene, texRuido, uTiempo, uPulso }) {
    const sol = new THREE.Mesh(new THREE.SphereGeometry(RADIO_SOL, 96, 64), new THREE.ShaderMaterial({
        uniforms: { u_t: uTiempo, u_pulso: uPulso },
        vertexShader: `varying vec3 vP, vN, vV; void main(){ vP = normalize(position); vN = normalMatrix*normal; vec4 m = modelViewMatrix*vec4(position,1.); vV = -m.xyz; gl_Position = projectionMatrix*m; }`,
        fragmentShader: /* glsl */`
            uniform float u_t, u_pulso; varying vec3 vP, vN, vV;
            ${RUIDO}
            void main(){
                vec3 p = normalize(vP); float t = u_t;
                vec3 w = vec3(gn(p*2.6 + t*.020), gn(p*2.6 + 9. - t*.017), gn(p*2.6 + 21.));
                float conveccion = fbm3(p*4.2 + w*1.5 + vec3(0., t*.03, 0.));
                // Granulación: celdas pequeñas que hierven, con bordes oscuros
                float g = gn(p*21. + w*2.6 + t*.14), g2 = gn(p*44. - w*2. - t*.22);
                float granos = 1. - abs(g)*1.5; granos = granos*.75 + g2*.35;
                // Fáculas: hilos brillantes de campo magnético
                float hilos = pow(max(1. - abs(gn(p*6.5 + w*3. + t*.05))*2.4, 0.), 4.);
                // Manchas solares, en dos franjas a cada lado del ecuador
                float zona = smoothstep(.62, .38, abs(p.y))*smoothstep(.03, .16, abs(p.y));
                float m = gn(p*3.6 + 40. + t*.004) + gn(p*11. + 7.)*.22;
                float mancha = smoothstep(.36, .56, m)*zona;

                float T = .56 + conveccion*.62 + (granos - .45)*.26 + hilos*.34;
                T = T*(1. - mancha*.78);
                float mu = clamp(dot(normalize(vN), normalize(vV)), 0., 1.);
                T *= .52 + .48*pow(mu, .55);               // oscurecimiento del limbo

                T = (T - .30)*1.25 + .20;                   // más contraste entre celdas
                vec3 c = mix(vec3(.16,.012,.0), vec3(.62,.11,.004), smoothstep(.02,.38,T));
                c = mix(c, vec3(1.12,.40,.045), smoothstep(.32,.66,T));
                c = mix(c, vec3(1.9,1.12,.36), smoothstep(.62,1.10,T));
                c += vec3(1.2,.26,.03)*pow(1. - mu, 4.)*.6; // cromosfera en el borde
                gl_FragColor = vec4(c*(1.12 + u_pulso*.22), 1.);
            }`
    }));
    scene.add(sol);

    const ESC = 9; // la corona llega a 9 radios
    const corona = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { u_t: uTiempo, u_ruido: { value: texRuido }, u_pulso: uPulso },
        vertexShader: /* glsl */`
            varying vec2 vQ; varying float vLimbo;
            void main(){
                vec4 c = modelViewMatrix*vec4(0.,0.,0.,1.);
                float k = ${RADIO_SOL.toFixed(1)}/length(c.xyz);
                vLimbo = 1./sqrt(max(1. - k*k, .08));       // radio aparente con perspectiva
                vQ = position.xy*${ESC.toFixed(1)};
                // plano perpendicular a la línea de visión, no a la pantalla
                vec3 z = normalize(-c.xyz), x = normalize(cross(vec3(0.,1.,0.), z)), y = cross(z, x);
                c.xyz += (x*vQ.x + y*vQ.y)*${RADIO_SOL.toFixed(1)};
                gl_Position = projectionMatrix*c;
            }`,
        fragmentShader: /* glsl */`
            varying vec2 vQ; varying float vLimbo; uniform float u_t, u_pulso; uniform sampler2D u_ruido;
            void main(){
                float r = length(vQ)/vLimbo;
                if(r < .97 || length(vQ) > ${ESC.toFixed(1)}) discard;
                float a = atan(vQ.y, vQ.x)/6.28318, h = r - 1.;
                #define R(x) textureLod(u_ruido, x, 0.)
                float r1 = R(vec2(a*2., h*.035 - u_t*.0035)).r;
                float r2 = R(vec2(a*5. + .3, h*.05 - u_t*.0062)).g;
                float r3 = R(vec2(a*13., h*.02 - u_t*.004)).b;
                float rayos = smoothstep(.22, .88, r1*.55 + r2*.35 + r3*.25);
                float base = exp(-h*2.6)*.95 + .20/(1. + h*h*3.2) + .035/(1. + h*.9);
                float luz = base*(.28 + rayos*1.0)*.85;
                vec3 col = mix(vec3(1.,.27,.30), vec3(1.,.60,.24), exp(-h*1.5))*luz;
                // Protuberancias: lenguas de plasma pegadas al borde
                float p1 = R(vec2(a*3. + u_t*.0006, .37)).b, p2 = R(vec2(a*11., h*1.5 - u_t*.011)).a, p3 = R(vec2(a*27., h*3. - u_t*.02)).r;
                float alto = smoothstep(.50, .78, p1)*.34 + .022;
                float lengua = smoothstep(alto, alto*.15, h)*smoothstep(.36, .68, p2*.65 + p3*.4);
                col += vec3(1.9,.40,.07)*lengua*1.25;
                float fin = smoothstep(${ESC.toFixed(1)}, ${(ESC * .35).toFixed(1)}, length(vQ));
                gl_FragColor = vec4(col*fin*(1. + u_pulso*.55)*smoothstep(.97, 1.005, r), 1.);
            }`
    }));
    corona.frustumCulled = false; corona.renderOrder = -10;
    scene.add(corona);
    return { sol, actualizar(k) { sol.rotation.y += .0004 * k; } };
}
