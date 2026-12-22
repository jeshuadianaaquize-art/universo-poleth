// ── PLANETAS ──────────────────────────────────────────────────────────────
// Se iluminan con el sol real (origen 0,0,0): día, noche, relieve, atmósfera
// y sombra de los anillos, en una sola pasada por objeto.
import * as THREE from 'three';
import { crearAnillo } from './anillos.js';

const texColor = hex => {
    const c = new THREE.Color(hex);
    const t = new THREE.DataTexture(new Uint8Array([...c.toArray().map(x => Math.round(x * 255)), 255]), 1, 1);
    t.needsUpdate = true; return t;
};

const VERT = /* glsl */`
    varying vec2 vUv; varying vec3 vW, vN;
    void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = mat3(modelMatrix)*normal; gl_Position = projectionMatrix*viewMatrix*w; }`;

/**
 * op: { radio, color (provisional), atm:[r,g,b], atmF (fuerza), rugoso, sat, noche:[r,g,b] (brillo propio),
 *       gana, tierra:bool, nubes:tex, incl (inclinación del eje), anillo:{in,out,tex,color} }
 */
export function crearPlaneta(op) {
    const eje = new THREE.Group(); eje.rotation.z = op.incl || 0; eje.rotation.x = op.inclX || 0;
    const uCentro = { value: new THREE.Vector3() }, uAnN = { value: new THREE.Vector3(0, 1, 0) };
    const u = {
        u_map: { value: texColor(op.color) }, u_texel: { value: new THREE.Vector2(1 / 1024, 1 / 512) },
        u_atm: { value: op.atm || [0, 0, 0] }, u_atmF: { value: op.atmF || 0 }, u_rugoso: { value: op.rugoso || 0 },
        u_sat: { value: op.sat ?? 1 }, u_gana: { value: op.gana ?? 1 }, u_noche: { value: op.noche || [.035, .04, .055] },
        u_nubes: { value: op.nubes || null }, u_nubesX: { value: 0 }, u_centro: uCentro, u_R: { value: op.radio },
        u_anN: uAnN, u_an: { value: op.anillo ? new THREE.Vector2(op.anillo.in, op.anillo.out) : new THREE.Vector2() },
        u_anTex: { value: op.anillo?.tex || null }
    };
    const defines = {}; if (op.tierra) defines.TIERRA = 1; if (op.anillo) defines.ANILLO = 1;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(op.radio, 96, 64), new THREE.ShaderMaterial({
        defines, uniforms: u, vertexShader: VERT,
        fragmentShader: /* glsl */`
            varying vec2 vUv; varying vec3 vW, vN;
            uniform sampler2D u_map, u_nubes, u_anTex; uniform vec2 u_texel, u_an;
            uniform vec3 u_atm, u_noche, u_centro, u_anN;
            uniform float u_atmF, u_rugoso, u_sat, u_gana, u_nubesX, u_R;
            float lum(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
            vec3 mapa(vec2 p){
                // funde la costura izquierda/derecha del mapa consigo misma
                float k = .5*smoothstep(.035, 0., min(p.x, 1. - p.x));
                vec3 c = texture2D(u_map, p).rgb;
                return k > 0. ? mix(c, texture2D(u_map, vec2(1. - p.x, p.y)).rgb, k) : c;
            }
            void main(){
                vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(-vW), N0 = N;
                vec3 alb = mapa(vUv);
                float l0 = lum(alb);
                if(u_rugoso > 0.){
                    vec3 P = normalize(vW - u_centro);
                    vec3 Q1 = dFdx(vW), Q2 = dFdy(vW); vec2 s1 = dFdx(vUv), s2 = dFdy(vUv);
                    vec3 T = Q1*s2.y - Q2*s1.y, B = Q2*s1.x - Q1*s2.x;
                    float k = inversesqrt(max(max(dot(T,T), dot(B,B)), 1e-20));
                    float du = lum(texture2D(u_map, vUv + vec2(u_texel.x*1.5,0.)).rgb) - l0, dv = lum(texture2D(u_map, vUv + vec2(0.,u_texel.y*1.5)).rgb) - l0;
                    float det = sign(dot(cross(Q1,Q2), N))*sign(s1.x*s2.y - s1.y*s2.x + 1e-20);
                    N = normalize(N - (T*k*du + B*k*dv)*det*u_rugoso*sign(dot(N,N0)));
                }
                alb = max(mix(vec3(l0), alb, u_sat), 0.);
                float nl0 = dot(N0, L), nl = dot(N, L);
                float luz = max(nl, 0.)*smoothstep(-.02, .12, nl0);
                luz = mix(luz, smoothstep(-.18, 1., nl0)*.92, u_atmF*.38);     // el aire suaviza el terminador
                #ifdef ANILLO
                { // sombra del anillo sobre el planeta
                    vec3 o = vW - u_centro; float dn = dot(L, u_anN);
                    float t = -dot(o, u_anN)/(abs(dn) < 1e-3 ? 1e-3 : dn);
                    if(t > 0.){ float r = (length(o + L*t) - u_an.x)/(u_an.y - u_an.x); if(r > 0. && r < 1.) luz *= 1. - texture2D(u_anTex, vec2(r,.5)).a*.78; }
                }
                #endif
                vec3 sol = vec3(1.42,1.32,1.18)*u_gana;
                vec3 noche = u_noche;
                #ifdef TIERRA
                float mar = smoothstep(.02, .16, alb.b - max(alb.r, alb.g)*.92);
                alb = mix(alb, vec3(.012,.055,.15) + alb*.42, mar*.75);
                float nb = texture2D(u_nubes, vec2(vUv.x + u_nubesX, vUv.y)).r;
                float sn = texture2D(u_nubes, vec2(vUv.x + u_nubesX + .004, vUv.y + .003)).r;
                vec3 H = normalize(L + V);
                float brillo = pow(max(dot(N0, H), 0.), 70.)*mar*(1. - nb)*1.5;
                alb = mix(alb*(1. - sn*.32), vec3(.93,.95,1.), nb*.90);
                vec3 col = alb*(sol*luz + noche) + vec3(1.,.86,.62)*brillo*smoothstep(0.,.2,nl0);
                float ciudad = texture2D(u_nubes, vUv).g*(1. - mar)*(1. - nb*.8)*smoothstep(.93,.8,abs(vUv.y*2.-1.));
                col += vec3(1.,.62,.26)*ciudad*smoothstep(.06, -.16, nl0)*1.5;
                #else
                vec3 col = alb*(sol*luz + noche);
                #endif
                float f = 1. - max(dot(N0, V), 0.);
                float dia = smoothstep(-.32, .45, nl0);
                col += u_atm*u_atmF*(pow(f, 2.6)*1.15 + .07)*dia;
                col += vec3(1.,.36,.12)*exp(-pow((nl0 - .01)*9., 2.))*(.012 + f*f*.30)*u_atmF*.8;  // atardecer
                gl_FragColor = vec4(col, 1.);
            }`
    }));
    eje.add(mesh);
    if (op.atmF) eje.add(crearAtmosfera(op, uCentro));
    if (op.anillo) eje.add(eje.userData.anillo = crearAnillo(op, uCentro, uAnN));

    return {
        grupo: eje, mesh, uniforms: u,
        // Refresca centro y normal del anillo en coordenadas del mundo (1 vez por frame)
        sincronizar() {
            eje.updateWorldMatrix(true, false);
            uCentro.value.setFromMatrixPosition(eje.matrixWorld);
            uAnN.value.set(0, 1, 0).transformDirection(eje.matrixWorld);
        },
        ponerTextura(t) { u.u_map.value.dispose(); u.u_map.value = t; u.u_texel.value.set(1 / t.image.width, 1 / t.image.height); }
    };
}

// Halo de aire alrededor del planeta
function crearAtmosfera(op, uCentro) {
    const RA = op.radio * (op.atmAlto || 1.13);
    return new THREE.Mesh(new THREE.SphereGeometry(RA, 64, 40), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { u_c: uCentro, u_col: { value: op.atm }, u_f: { value: op.atmF }, u_R: { value: op.radio }, u_RA: { value: RA }, u_prop: { value: op.atmPropia || .04 } },
        vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
        fragmentShader: /* glsl */`
            varying vec3 vW; uniform vec3 u_c, u_col; uniform float u_f, u_R, u_RA, u_prop;
            void main(){
                vec3 v = normalize(vW - cameraPosition), o = u_c - cameraPosition;
                vec3 P = cameraPosition + v*dot(o, v) - u_c;       // punto del rayo más cercano al planeta
                float h = (length(P) - u_R)/(u_RA - u_R);
                float a = h > 0. ? exp(-h*4.6)*(1. - h) : 0.;
                a /= 1. + fwidth(h)*3.2;                          // de lejos es más fina que un píxel: se atenúa en vez de verse dentada
                float s = dot(normalize(P), normalize(-u_c));
                float mie = pow(max(dot(v, normalize(-u_c)), 0.), 6.);  // contraluz: el borde se enciende
                vec3 c = mix(u_col, vec3(1.,.55,.28), exp(-pow(s*3.2, 2.))*.42);
                gl_FragColor = vec4(c*a*u_f*(smoothstep(-.45,.6,s)*1.15 + mie*1.3 + u_prop), 1.);
            }`
    }));
}
