// ── AGUJEROS NEGROS CON LENTE GRAVITACIONAL ───────────────────────────────
// Cada píxel lanza un rayo de luz que se curva cerca del agujero (geodésica
// de Schwarzschild). Los rayos que escapan leen el cielo horneado, así que
// las estrellas de fondo se deforman de verdad; los que cruzan el disco
// recogen su brillo, con el lado que se acerca más luminoso (efecto Doppler).
import * as THREE from 'three';

const ALCANCE = 13; // en radios de Schwarzschild

export function crearAgujeroNegro({ scene, cielo, texRuido, uTiempo, esMovil, pos, rs, normal, paleta }) {
    const uCam = { value: new THREE.Vector3() };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        defines: { PASOS: esMovil ? 60 : 108 },
        uniforms: {
            u_cielo: { value: cielo }, u_ruido: { value: texRuido }, u_t: uTiempo, u_cam: uCam,
            u_n: { value: new THREE.Vector3(...normal).normalize() },
            u_hot: { value: paleta.hot }, u_warm: { value: paleta.warm }, u_cool: { value: paleta.cool }
        },
        vertexShader: /* glsl */`
            varying vec3 vP; uniform vec3 u_cam;
            void main(){
                // u_cam: cámara relativa al agujero, medida en radios de Schwarzschild
                vec3 z = normalize(u_cam), x = normalize(cross(vec3(0.,1.,0.), z)), y = cross(z, x);
                float d = length(u_cam);
                float s = ${ALCANCE.toFixed(1)}*d/sqrt(max(d*d - ${(ALCANCE * ALCANCE).toFixed(1)}, 4.));
                vP = (x*position.x + y*position.y)*s;
                gl_Position = projectionMatrix*viewMatrix*vec4(vP*${rs.toFixed(2)} + modelMatrix[3].xyz, 1.);
            }`,
        fragmentShader: /* glsl */`
            varying vec3 vP; uniform vec3 u_cam, u_n; uniform samplerCube u_cielo; uniform sampler2D u_ruido; uniform float u_t;
            uniform vec3 u_hot, u_warm, u_cool;
            vec4 disco(vec3 p, vec3 v){
                float r = length(p);
                if(r < 2.7 || r > 9.) return vec4(0.);
                vec3 e1 = normalize(cross(u_n, vec3(.31,.2,.93))), e2 = cross(u_n, e1);
                float a = atan(dot(p,e2), dot(p,e1))/6.28318;
                // Rotación kepleriana; dos fases cruzadas para que no se "enrolle" sin fin
                float w = 1.35/pow(r, 1.5), f1 = fract(u_t*.05), f2 = fract(u_t*.05 + .5);
                float n1 = textureLod(u_ruido, vec2(a*3. - w*f1*9., r*.21), 0.).r*.6 + textureLod(u_ruido, vec2(a*9. - w*f1*27., r*.7), 0.).g*.5;
                float n2 = textureLod(u_ruido, vec2(a*3. - w*f2*9. + .4, r*.21), 0.).r*.6 + textureLod(u_ruido, vec2(a*9. - w*f2*27., r*.7), 0.).g*.5;
                float n = mix(n1, n2, abs(f1*2. - 1.));
                float den = smoothstep(2.7, 3.3, r)*smoothstep(9., 5., r)*smoothstep(.22, .82, n);
                float calor = pow(3./r, 1.7);
                vec3 dirVel = normalize(cross(u_n, p));
                float beta = .62/sqrt(r - 1.);
                float doppler = pow(sqrt(1. - beta*beta)/(1. + beta*dot(dirVel, v)), 3.4);
                vec3 c = mix(u_cool, u_warm, smoothstep(.12, .5, calor));
                c = mix(c, u_hot, smoothstep(.42, 1.05, calor*(.55 + .45*doppler)));
                return vec4(c*(.25 + 1.35*calor)*doppler*(.45 + n), clamp(den*1.25, 0., .96));
            }
            void main(){
                vec3 v = normalize(vP - u_cam), p = u_cam;
                float b = length(cross(p, v));                     // parámetro de impacto
                float al = -dot(p, v), q = ${(ALCANCE * ALCANCE).toFixed(1)} - b*b;
                // El anillo de fotones es finísimo: de lejos se atenúa para que no se vea punteado
                float fino = 1./(1. + fwidth(b)*30.); int cruces = 0;
                if(q <= 0.) discard;
                p += v*max(al - sqrt(q), 0.);
                float h2 = dot(cross(p,v), cross(p,v));
                vec3 C = vec3(0.); float T = 1.; bool cae = false;
                float lado = dot(p, u_n);
                for(int i = 0; i < PASOS; i++){
                    float r = length(p);
                    if(r < 1.02){ cae = true; break; }
                    if(r > ${ALCANCE.toFixed(1)} + .6) break;
                    float dt = clamp(r*.11, .035, 1.1);
                    vec3 ac = -1.5*h2*p/(r*r*r*r*r);
                    v += ac*dt; vec3 p2 = p + v*dt;
                    float l2 = dot(p2, u_n);
                    if(l2*lado < 0.){
                        vec4 d = disco(mix(p, p2, lado/(lado - l2)), normalize(v));
                        C += T*d.rgb*d.a*(cruces > 0 ? fino : 1.);
                        if(r < 9.) cruces++;
                        T *= 1. - d.a;
                        if(T < .04) break;
                    }
                    lado = l2; p = p2;
                }
                float opaco = smoothstep(${ALCANCE.toFixed(1)}, ${(ALCANCE * .62).toFixed(1)}, b);
                if(!cae){ vec3 s = textureCube(u_cielo, v).rgb; C += T*opaco*s*s; }
                float alfa = 1. - T*(1. - (cae ? 1. : opaco));
                gl_FragColor = vec4(C, alfa);
            }`
    }));
    m.position.set(...pos); m.frustumCulled = false; m.renderOrder = -600;
    m.onBeforeRender = (r, s, cam) => { uCam.value.copy(cam.position).sub(m.position).divideScalar(rs); };
    scene.add(m);
    return m;
}
