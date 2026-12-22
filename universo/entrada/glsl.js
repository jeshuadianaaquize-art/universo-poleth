// Shaders de la pantalla de inicio. Todo se suma sobre el fondo oscuro (luz).
const RUIDO = /* glsl */`
    float azar(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
    float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
        return mix(mix(azar(i), azar(i + vec2(1,0)), f.x), mix(azar(i + vec2(0,1)), azar(i + vec2(1,1)), f.x), f.y); }
    float nube(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 4; i++){ s += a*ruido(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p + 3.1; a *= .5; } return s; }`;

// ── La huella ─────────────────────────────────────────────────────────────
export const HUELLA_V = /* glsl */`varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`;
export const HUELLA_F = /* glsl */`
    uniform sampler2D u_huella; uniform float u_t, u_leer, u_ida, u_ver, u_cerca; varying vec2 vU; ${RUIDO}
    float h(vec2 u){ return texture2D(u_huella, u).r; }
    void main(){
        vec2 c = (vU - .5)*vec2(.8, 1.); float r = length(c)*2., e = .0022;
        float cresta = h(vU), luz = cresta - h(vU + vec2(-e, e));                       // relieve iluminado de lado
        float halo = texture2D(u_huella, vU, 4.5).r;
        vec3 col = mix(vec3(1., .42, .72), vec3(.62, .45, 1.), smoothstep(.1, .95, vU.y + .15*sin(u_t*.5)));
        float late = .5 + .5*sin(r*5.5 - u_t*2.1);                                      // un latido que sale del centro
        float brillo = .62 + .30*late*late + .35*u_cerca;
        float linea = u_leer*1.24 - .12, d = vU.y - linea, leyendo = step(.001, u_leer)*step(u_leer, .999);
        float leida = u_leer > 0. ? smoothstep(.02, -.05, d) : 0.;
        brillo += leida*.85 + leyendo*exp(-d*d*900.)*2.2;
        vec3 s = col*cresta*brillo + vec3(1., .86, .95)*max(luz, 0.)*.40*brillo + col*halo*(.13 + .10*late + leida*.16);
        s += leyendo*vec3(1., .72, .90)*(exp(-abs(d)*150.)*.9 + exp(-abs(d)*22.)*.16)*smoothstep(1.06, .62, abs(c.x)*2.5);
        float sale = .52*(1. - min(r, 1.)) + .10*ruido(vU*22.);                         // se deshace del borde al centro
        s *= 1. - smoothstep(sale, sale + .10, u_ida);
        gl_FragColor = vec4(s*u_ver, 0.);
    }`;

// ── Las chispas: primero son la huella, luego caen al punto y al final Misha ──
export const CHISPAS_V = /* glsl */`
    attribute vec2 aGata; attribute vec4 aAz; uniform float u_t, u_ida, u_gata, u_fin, u_px, u_alto; uniform vec2 u_punto; varying vec4 vC;
    void main(){
        vec2 p; float br, tam;
        float sale = .52*(1. - min(position.z, 1.)) + .10*aAz.x, k = clamp((u_ida - sale)/.40, 0., 1.);
        if(u_gata <= 0.){
            float q = k*k*(3. - 2.*k), g = q*q*(2.6 + 1.6*aAz.y); vec2 d = position.xy - u_punto; d *= 1. - q;
            d = mat2(cos(g), sin(g), -sin(g), cos(g))*d; p = u_punto + d + (aAz.zw - .5)*sin(k*3.1416)*u_alto*.07;
            br = smoothstep(0., .06, k)*(1. - smoothstep(.93, 1., k)*.6); tam = mix(1.7, 2.6, aAz.y)*(1. + k);
            vC = vec4(mix(mix(vec3(1.,.42,.72), vec3(.62,.45,1.), aAz.z), vec3(1.,.90,.96), k*.6), br*.55);
        } else {
            float v = fract(u_t*(.22 + .25*aAz.x) + aAz.y), nace = smoothstep(aAz.z*.55, aAz.z*.55 + .45, u_gata);
            vec2 m = u_punto + aGata*u_alto; float s = nace*nace*(3. - 2.*nace);
            p = mix(u_punto, m, s) + vec2(sin(aGata.y*9. + u_t*2. + aAz.w*6.)*s*(1. - s)*.30*u_alto, 0.);
            p += vec2(sin(v*5. + u_t*.9 + aAz.w*20.)*v*.055 - aGata.x*v*.35*step(.8, aGata.y), v*(.03 + .16*aAz.w*aAz.w))*u_alto*s;
            vec2 f = p - u_punto - vec2(0., .55*u_alto); p += f*u_fin*u_fin*(1.2 + 3.*aAz.w) + vec2(0., u_fin*u_fin*.25*u_alto);
            br = sin(3.1416*v)*smoothstep(0., .12, nace)*(1. - u_fin);
            vec2 e = (p - u_punto)/u_alto; br *= smoothstep(.026, .046, min(length(e - vec2(-.0625, .788)), length(e - vec2(.070, .781))));   // nada sobre sus ojitos
            tam = mix(1.1, 3.4, pow(aAz.w, 4.))*(1. + u_fin);
            vC = vec4(mix(vec3(1., .30, .50), vec3(1., .74, .90), aAz.x), br*mix(.28, .95, aAz.x*aAz.x));
        }
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 0., 1.); gl_PointSize = max(1.5, tam*u_px*2.);
    }`;
export const CHISPAS_F = /* glsl */`varying vec4 vC; void main(){ vec2 q = gl_PointCoord*2. - 1.; float r = dot(q, q); if(r > 1.) discard; gl_FragColor = vec4(vC.rgb*vC.a*exp(-r*3.2)*(1. - r)*1.5, 0.); }`;

// ── El punto de luz ───────────────────────────────────────────────────────
export const PUNTO_F = /* glsl */`
    uniform float u_punto; varying vec2 vU;
    void main(){ vec2 q = vU*2. - 1.; float r = length(q); if(r > 1. || u_punto <= 0.) discard;
        float n = exp(-r*r*900.)*2.6 + exp(-r*20.)*1.1 + exp(-r*6.)*.24 + exp(-abs(q.y)*260.)*exp(-abs(q.x)*7.)*.8;
        gl_FragColor = vec4(mix(vec3(1., .40, .68), vec3(1., .95, .98), exp(-r*26.))*n*(1. - r)*u_punto, 0.); }`;

// ── Misha de humo y fuego rosado ──────────────────────────────────────────
// vP: 1 = alto de Misha, con el origen en el punto de donde sale.
export const HUMO_V = /* glsl */`varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`;
export const HUMO_F = /* glsl */`
    uniform sampler2D u_misha; uniform float u_t, u_gata, u_fin; varying vec2 vP; ${RUIDO}
    vec2 enTextura(vec2 p){ return clamp(vec2((p.x*560. + 300.)/1200., (p.y*560. + 56.)/700.), vec2(.002), vec2(.498, .998)); }
    float dist(vec2 p){ return (texture2D(u_misha, enTextura(p)).r - .502)*.285; }      // en unidades de alto; + dentro
    void main(){
        float g = u_gata, sube = 1. - pow(1. - g, 2.4), t = u_t;
        vec2 p = vP; p /= vec2(mix(.09, 1., sube), mix(.06, 1., sube))*(1. + u_fin*u_fin*.55);
        // El humo se retuerce mucho al nacer; después, sobre todo en las orillas
        float cola = 1. - smoothstep(.10, .55, p.y), amp = mix(.46, .062, smoothstep(.10, .95, g)) + cola*.10 + u_fin*.55, ampCara = mix(.20, .018, smoothstep(.0, .55, g)) + u_fin*.05;   // su carita casi no se tuerce
        float cabeza = smoothstep(.62, .80, p.y)*smoothstep(.4, .9, g)*(1. - u_fin); amp *= 1. - .55*cabeza;     // orejitas siempre reconocibles
        vec2 w = vec2(nube(p*3.4 + vec2(0., -t*.55)), nube(p*3.4 + vec2(7.3, -t*.55 + 2.1))) - .47;
        vec2 f = vec2(ruido(p*13. + vec2(0., -t*1.6)), ruido(p*13. + vec2(4., -t*1.6))) - .5;
        vec2 q = p + w*amp + f*(.012 + amp*.12);
        float denso = nube(p*4.6 + w*2.2 + vec2(0., -t*.60)), fino = nube(p*11. + w*4. + vec2(0., -t*1.1));
        float d = dist(q), roto = ((denso - .47)*.13 + (fino - .47)*.07)*(1. - .55*cabeza);                  // la orilla se deshilacha
        float dentro = smoothstep(-.012, .060, d + roto), cerca = smoothstep(-.135, -.03, d);
        vec2 pc = p + w*ampCara; float cara = texture2D(u_misha, enTextura(pc) + vec2(.5, 0.)).r;
        cara = mix(.42, cara, smoothstep(.42, .60, p.y));
        // Volutas que se desprenden hacia arriba y se abren
        float voluta = 0.; for(int i = 1; i < 8; i++){ float k = float(i); voluta += smoothstep(-.03, .07, dist(q + vec2((w.x*.30 + sin(p.y*7. - t*1.4)*.018)*k, -.040*k)) + roto)*(1. - k/8.); }
        voluta *= (1. - dentro*.85)*smoothstep(.36, .80, denso*.65 + fino*.40)*.62;
        float llama = nube(p*vec2(8., 4.5) + w*3. + vec2(0., -t*1.9)), zona = smoothstep(.44, .66, nube(p*2.6 + vec2(3., -t*.45)) + cola*.22);
        float borde = exp(-abs(d + roto*.8)*30.)*pow(clamp(llama*1.75, 0., 1.4), 3.4)*(.10 + zona)*cerca;
        vec3 humo = mix(vec3(.16, .05, .33), vec3(1., .70, .90), smoothstep(.14, .92, cara));
        humo = mix(humo, vec3(.50, .30, .95), smoothstep(.62, .25, denso)*.55);
        float cuerpo = mix(.20 + 1.35*denso*denso*1.6, .55 + .75*denso, smoothstep(.50, .66, p.y));   // la carita, más nítida
        vec3 s = humo*dentro*cuerpo*(.22 + 1.25*cara);
        s += mix(vec3(.42, .20, .78), vec3(1., .52, .80), fino)*voluta;
        s += mix(vec3(1., .14, .40), vec3(1., .72, .84), smoothstep(.55, 1.15, llama))*borde*1.5;
        s += vec3(.85, .22, .55)*exp(-max(-d, 0.)*11.)*(1. - dentro)*cerca*.13;               // resplandor alrededor
        s += vec3(1., .38, .58)*cola*dentro*pow(clamp(llama*1.5, 0., 1.), 2.4)*.9;       // la cola arde un poco
        vec2 b = smoothstep(vec2(.53, 1.14), vec2(.36, .98), vec2(abs(vP.x), vP.y));
        gl_FragColor = vec4(s*smoothstep(0., .10, g)*(1. - smoothstep(.35, 1., u_fin))*b.x*b.y*smoothstep(-.12, -.03, vP.y), 0.);
    }`;
