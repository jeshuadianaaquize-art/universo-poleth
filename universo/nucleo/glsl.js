// ── TROZOS DE GLSL COMPARTIDOS ────────────────────────────────────────────
// Ruido de gradiente 3D sin sin() (el truco del sin() da resultados distintos
// según la GPU y en celulares se ve "roto").
export const RUIDO = /* glsl */`
    vec3 h33(vec3 p){
        p = fract(p * vec3(.1031, .1030, .0973));
        p += dot(p, p.yxz + 33.33);
        return fract((p.xxy + p.yxx) * p.zyx);
    }
    float h31(vec3 p){
        p = fract(p * .1031);
        p += dot(p, p.zyx + 31.32);
        return fract((p.x + p.y) * p.z);
    }
    float gn(vec3 x){
        vec3 i = floor(x), f = fract(x);
        vec3 u = f*f*f*(f*(f*6. - 15.) + 10.);
        #define G(o) dot(h33(i + o)*2. - 1., f - o)
        return mix(mix(mix(G(vec3(0,0,0)), G(vec3(1,0,0)), u.x),
                       mix(G(vec3(0,1,0)), G(vec3(1,1,0)), u.x), u.y),
                   mix(mix(G(vec3(0,0,1)), G(vec3(1,0,1)), u.x),
                       mix(G(vec3(0,1,1)), G(vec3(1,1,1)), u.x), u.y), u.z);
    }
    const mat3 GIRO = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
    float fbm2(vec3 p){ return gn(p)*.6 + gn(GIRO*p*2.03)*.3; }
    float fbm3(vec3 p){ float v = gn(p)*.55; p = GIRO*p*2.03; v += gn(p)*.28; p = GIRO*p*2.01; return v + gn(p)*.14; }
    float fbm5(vec3 p){
        float v = 0., a = .55;
        for(int i = 0; i < 5; i++){ v += a*gn(p); p = GIRO*p*2.03; a *= .52; }
        return v;
    }
    // Ruido con crestas: filamentos finos, como los de los remanentes de supernova
    float crestas(vec3 p){
        float v = 0., a = .55;
        for(int i = 0; i < 4; i++){ float n = 1. - abs(gn(p))*2.2; v += a*n*n; p = GIRO*p*2.07; a *= .5; }
        return v;
    }
`;

export const VERT_PANTALLA = /* glsl */`
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
`;
