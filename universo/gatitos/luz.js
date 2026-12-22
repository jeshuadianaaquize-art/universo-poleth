// Luz del sol que comparten el gatito, su casco y su meteorito (GLSL)
export const LUZ = /* glsl */`
    vec3 iluminar(vec3 alb, vec3 N, vec3 V, vec3 w, float amb){
        vec3 L = normalize(-w); float nl = dot(N, L);
        float borde = pow(1. - max(dot(N, V), 0.), 3.);
        return alb*(vec3(1.18,1.08,.98)*smoothstep(-.35, 1., nl) + vec3(1.,.90,1.02)*amb*(.80 + .20*N.y))
             + alb*borde*(vec3(1.,.62,.85)*.38 + vec3(1.,.75,.45)*max(-dot(V, L), 0.)*1.6);
    }`;
