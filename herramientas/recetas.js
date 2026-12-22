// ── RECETAS DE LO QUE SE HORNEA ───────────────────────────────────────────
// Shaders pesados que se ejecutan UNA vez en tu computadora (ver hornear.html)
// y se guardan como imágenes en imagenes/web/cielo/.
import { RUIDO } from '../universo/nucleo/glsl.js';

// ── Texturas de apoyo ─────────────────────────────────────────────────────
// Ruido repetible 2D: 4 canales independientes. Lo usan la corona del sol,
// los discos de los agujeros negros, los cometas y el fluir de las nebulosas.
export const FRAG_RUIDO = /* glsl */`
    varying vec2 vUv;
    vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q += dot(q, q.yzx+33.33); return fract((q.xx+q.yz)*q.zy)*2.-1.; }
    float g(vec2 x, float per, float s){
        vec2 i = floor(x), f = fract(x), u = f*f*(3.-2.*f);
        #define E(o) dot(h22(mod(i+o, per)+s), f-o)
        return mix(mix(E(vec2(0,0)),E(vec2(1,0)),u.x), mix(E(vec2(0,1)),E(vec2(1,1)),u.x), u.y);
    }
    float f(float s){ float v=0., a=.6, p=6.; for(int i=0;i<5;i++){ v += a*g(vUv*p, p, s); p*=2.; a*=.55; s+=17.; } return clamp(v*.95+.5,0.,1.); }
    void main(){ gl_FragColor = vec4(f(3.), f(131.), f(271.), f(419.)); }
`;

export const FRAG_CIELO = /* glsl */`
    varying vec2 vUv;
    uniform float u_cara, u_lado;
    uniform vec3 u_gn, u_gc;
    ${RUIDO}
    vec3 direccion(vec2 s){
        if(u_cara < .5) return vec3( 1., -s.y, -s.x);
        if(u_cara < 1.5) return vec3(-1., -s.y,  s.x);
        if(u_cara < 2.5) return vec3( s.x,  1.,  s.y);
        if(u_cara < 3.5) return vec3( s.x, -1., -s.y);
        if(u_cara < 4.5) return vec3( s.x, -s.y,  1.);
        return vec3(-s.x, -s.y, -1.);
    }
    // Estrellitas tan débiles que solo se notan como "grano" de la galaxia
    vec3 polvoEstelar(vec3 d, float f, float cantidad){
        vec3 p = d*f, i = floor(p), q = fract(p) - .5;
        vec3 r = h33(i + 7.);
        float hay = step(1. - cantidad, r.x);
        float b = smoothstep(.34, .0, length(q - (h33(i)-.5)*.35));
        return hay * b * b * mix(vec3(1.,.72,.48), vec3(.68,.8,1.), r.y) * (.25 + r.z*r.z*1.5);
    }
    void main(){
        vec3 d = normalize(direccion(vUv*2. - 1.));
        float lat = dot(d, u_gn);
        float alCentro = dot(d, u_gc);
        vec3 w = vec3(fbm3(d*2.2 + 3.), fbm3(d*2.2 + 11.), fbm3(d*2.2 + 23.));
        float l = lat + w.x*.10;
        float nubes = fbm5(d*5.5 + w*1.6);
        float fino = fbm5(d*17. + w*3.);

        // Disco visto desde dentro + bulbo central cálido
        float ancho = mix(.10, .19, smoothstep(.2, 1., alCentro));
        float disco = exp(-pow(abs(l)/ancho, 1.55));
        float bulbo = exp(-(pow(l*4.6, 2.) + pow(acos(clamp(alCentro,-1.,1.))*1.7, 2.)));
        float brillo = disco*(.38 + .62*smoothstep(-1., 1., alCentro)) * (.52 + nubes*1.5 + fino*.9) + bulbo*(.80 + nubes*.6 + fino*.8);
        brillo = max(brillo, 0.);

        // Vetas de polvo oscuro que parten la banda en dos
        float vetas = crestas(d*4.2 + w*2.2 + 5.) + fino*.7;
        float polvo = smoothstep(.30, .85, vetas + nubes*.7) * exp(-pow((l + nubes*.07)/.070, 2.))*1.35;
        polvo += smoothstep(.12, .5, fbm5(d*9. + w*3.4 + 40.) + fino*.3) * exp(-pow(l/.15, 2.))*1.0;
        float paso = exp(-polvo*2.5);

        vec3 tono = mix(vec3(.42,.52,1.), vec3(1.,.50,.80), clamp(bulbo*1.4 + smoothstep(.1,1.,alCentro)*.55, 0., 1.));
        vec3 col = tono * brillo * .115 * mix(vec3(1.), vec3(.95,.34,.72), clamp(polvo*.8,0.,1.)) * paso * mix(.62, 1.25, smoothstep(.2, 1.5, brillo));

        // Regiones H II (rosadas) salpicadas en los brazos
        float hii = smoothstep(.30, .62, fbm5(d*9. + 60.)) * disco;
        col += vec3(.95,.22,.32) * hii * .10 * paso;

        // Nubes de colores: cada zona del cielo tiene su tono (domina el rosado) y
        // entre ellas queda cielo oscuro, para que haya contraste
        float cuerpo = fbm5(d*2.1 + w*1.5 + 80.) + fbm5(d*6.5 + w*2.6 + 95.)*.42;
        float den = smoothstep(-.14, .52, cuerpo + disco*.16);
        float hebras = crestas(d*3.3 + w*2.4 + 33.);
        den = den*den*(.30 + 1.05*hebras*hebras)*exp(-polvo*.9);
        float ha = fbm3(d*1.25 + w*.5 + 200.), hb = fbm3(d*1.25 + w*.5 + 240.), hc = fbm3(d*1.4 + w*.5 + 280.);
        vec3 nube = mix(vec3(1.,.11,.50), vec3(.56,.10,1.), smoothstep(-.02, .26, ha));
        nube = mix(nube, vec3(.02,.86,.36), smoothstep(.02, .20, hb));
        nube = mix(nube, vec3(.08,.26,1.), smoothstep(.14, .34, hc)*.75);
        float hd = fbm3(d*1.5 + w*.5 + 320.);
        nube = mix(nube, vec3(1.,.04,.08), smoothstep(.03, .20, -hb));          // rojos
        nube = mix(nube, vec3(1.,.20,.26), smoothstep(.16, .36, hd)*.8);        // corales
        nube = mix(nube, vec3(1.,.78,.95), smoothstep(.55, 1.25, den)*.45);
        col += nube*den*.36;
        col = max(mix(vec3(dot(col, vec3(.30,.55,.15))), col, 1.30), 0.);      // más vivo, menos gris
        col += vec3(.0012,.0014,.0028);

        float f = u_lado*.16;
        float dens = .035 + disco*.26*paso + bulbo*.25*paso;
        col += polvoEstelar(d, f, dens)*(.10 + .22*disco*paso);
        col += polvoEstelar(d.zxy, f*.62, dens*.35)*.42;

        // Se guarda en raíz cuadrada (más precisión en los oscuros) + tramado
        gl_FragColor = vec4(sqrt(col) + (h31(d*917.)-.5)/255., 1.);
    }
`;

export const FRAG_NEBULOSA = /* glsl */`
    varying vec2 vUv;
    uniform vec3 u_cIn, u_cMed, u_cExt, u_estrella;
    uniform float u_semilla, u_frec, u_polvo;
    #ifndef PASOS
      #define PASOS 40
    #endif
    ${RUIDO}
    #if TIPO == 3
    // Distancia al borde de un corazón (negativa dentro)
    float corazon(vec2 p){
        p = p*.70 + vec2(0., .53); p.x = abs(p.x);
        if(p.y + p.x > 1.) return length(p - vec2(.25,.75)) - .35355;
        vec2 a = p - vec2(0.,1.), b = p - .5*max(p.x + p.y, 0.);
        return sqrt(min(dot(a,a), dot(b,b)))*sign(p.x - p.y);
    }
    #endif

    float forma(vec3 p, float n){
        #if TIPO < 3           // deformación amplia: ninguna nebulosa real es una bola
            vec3 b = p*1.25 + u_semilla*1.7;
            p += vec3(fbm2(b), fbm2(b + 17.), fbm2(b + 31.))*.85;
        #endif
        float r = length(p);
        #if TIPO == 0          // nube de emisión irregular (tipo Orión)
            float e = 1. - length(p*vec3(1.15,1.75,1.25));
            float d0 = smoothstep(.0, .95, e*.85 + n*2.1 - .12);
            return pow(d0, 1.7)*(.55 + .75*crestas(p*u_frec*1.7 + u_semilla + n*1.6));
        #elif TIPO == 1        // cáscara (tipo Hélice / Roseta)
            r = length(p*vec3(1.,1.28,1.)); float a = r + n*.34;
            float hb = crestas(p*u_frec*1.5 + u_semilla + n*1.2);
            return (exp(-pow((a-.52)/.105, 2.))*(1. - .80*abs(p.z)/max(r,.05)) + exp(-pow((a-.76)/.05, 2.))*.22)*pow(hb,1.5)*1.25*smoothstep(-.35,.25,n) + .035*smoothstep(.5,.1,r);
        #elif TIPO == 2        // filamentos (tipo Velo / Cangrejo)
            float c = crestas(p*u_frec*.9 + u_semilla + n*.9);
            return pow(smoothstep(.50, 1.15, c),1.6)*2.6*smoothstep(1., .25, length(p*vec3(.95,1.5,1.)) + n*.7) + .03*smoothstep(.8,.1,r);
        #else
            vec3 q = p*2.3 + u_semilla;
            float s = corazon(p.xy + vec2(fbm3(q), fbm3(q + 9.))*.15 + vec2(fbm2(p*8. + 3.), fbm2(p*8. + 21.))*.035) + n*.05;
            float grosor = clamp(-s*2.2, .06, .5);
            float hilos = crestas(p*3.6 + u_semilla + n*2.2), finos = crestas(p*8.5 + n*3.);
            float textura = pow(hilos, 1.7)*1.25 + finos*finos*.35;
            float borde = exp(-pow((s + .062)/mix(.030, .075, smoothstep(-.3, .3, fbm2(p*2.7 + 60.))), 2.))*1.7;   // borde encendido, de grosor irregular
            float dentro = smoothstep(.02, -.12, s)*(.16 + max(n + .08, 0.)*1.25);
            float halo = exp(-abs(s)*8.)*.12*(.5 + n*1.5);                // gas que se escapa alrededor
            return (borde*textura + dentro*(.62 + .30*textura))*smoothstep(grosor*1.4, grosor*.2, abs(p.z)) + halo*textura;
        #endif
    }
    float densidad(vec3 p, out float polvo){
        vec3 q = p*u_frec + u_semilla;
        vec3 w = vec3(fbm2(q), fbm2(q+5.2), fbm2(q+9.7));
        float n = fbm5(q + w*1.5);
        float borde = smoothstep(.99, .72, length(p));
        polvo = smoothstep(.10, .40, fbm5(q*1.1 + w*1.6 + 31.) + n*.30)*borde*u_polvo;
        return max(forma(p, n), 0.)*borde;
    }
    void main(){
        vec2 uv = vUv*2. - 1.;
        if(dot(uv,uv) > 1.){ gl_FragColor = vec4(0.); return; }
        float semi = sqrt(1. - dot(uv,uv));
        #if TIPO >= 3
        semi = min(semi, .6);
        #endif
        float dt = 2.*semi/float(PASOS);
        vec3 p = vec3(uv, semi - dt*h31(vec3(vUv*911., u_semilla)));
        float T = 1.; vec3 C = vec3(0.);
        for(int i = 0; i < PASOS; i++){
            float po, po2;
            float d = densidad(p, po);
            #if TIPO >= 3
              po *= smoothstep(.0,.3,d);
            #endif
            if(d + po > .01){
                vec3 aEstrella = u_estrella - p; float r = length(aEstrella);
                // una muestra hacia la estrella = sombras propias baratas
                float sombra = exp(-(densidad(p + aEstrella/r*.13, po2) + po2)*1.5);
                float ion = exp(-r*r*2.2);
                float n2 = fbm2(p*2.6 + u_semilla + 50.);
                vec3 tono = mix(u_cExt, u_cMed, smoothstep(.92, .42, r + n2*.55));
                tono = mix(tono, u_cIn, clamp(ion*1.15*(1.1 - d*.6), 0., .92));
                tono = max(mix(vec3(dot(tono, vec3(.33))), tono, 1.35), 0.);
                float luz = .10 + sombra*(.42 + 2.5*ion);
                C += T * tono * d * luz * dt * 2.3;
                T *= exp(-(d*.55 + po*3.4)*dt);
            }
            p.z -= dt;
            if(T < .03) break;
        }
        // resplandor de las estrellas jóvenes del centro
        float re = length(uv - u_estrella.xy);
        C += u_cIn*(exp(-re*re*26.)*.10)*T*smoothstep(1.,.6,length(uv));
        vec3 s = sqrt(clamp(C, 0., 1.4)/1.4);
        gl_FragColor = vec4(s + (h31(vec3(vUv*1777., 3.))-.5)/255.*step(.004, 1.-T), 1. - T);
    }
`;

export const FRAG_GALAXIA = /* glsl */`
    varying vec2 vUv;
    uniform float u_semilla, u_incl, u_brazos, u_enrolle, u_barra;
    ${RUIDO}
    void main(){
        vec2 q = vUv*2. - 1.;
        vec3 C = vec3(0.); float A = 0.;
        float ci = cos(u_incl), si = sin(u_incl);
        // 9 cortes a lo grueso del disco: da volumen también vista de canto
        for(int k = 0; k < 9; k++){
            float z = (float(k)-4.)*.022;
            vec2 p = vec2(q.x, (q.y - z*si)/max(ci, .09));
            float r = length(p);
            float a = atan(p.y, p.x);
            float esp = u_brazos > 0. ? pow(.5 + .5*cos(a*u_brazos - log(r+.03)*u_enrolle*u_brazos + fbm3(vec3(p*3.,u_semilla))*2.2), 2.) : 0.;
            float n = fbm5(vec3(p*6., z*9. + u_semilla));
            float disco = exp(-r*3.4)*exp(-z*z*900.*(.4+r));
            float brazo = disco*esp*(1. + n*1.5)*smoothstep(.04,.2,r);
            float nudos = smoothstep(.22,.55, fbm3(vec3(p*16.,u_semilla+5.)))*esp*exp(-r*2.7)*exp(-z*z*1600.);
            float polvo = smoothstep(.05,.45, fbm3(vec3(p*8.,u_semilla+9.)) + esp*.35 - .12)*exp(-z*z*3000.)*smoothstep(.05,.2,r)*disco;
            C += vec3(1.,.80,.56)*disco*.10*(u_brazos > 0. ? 1. : 0.);
            C += vec3(.50,.68,1.)*max(brazo,0.)*.42 + vec3(1.,.32,.46)*nudos*.10;
            C *= 1. - clamp(polvo*1.5, 0., .55);
        }
        float rb = length(q*vec2(1., mix(1., 1.35, si)));
        float bulbo = exp(-rb*13.)*1.1 + exp(-rb*30.)*1.3;
        if(u_brazos < .5) bulbo += exp(-length(q*vec2(1.,1.45))*5.5)*.75;
        if(u_barra > 0.) bulbo += exp(-(pow(q.x*6.,2.)+pow(q.y/max(ci,.2)*22.,2.)))*.6;
        C += vec3(1.,.83,.60)*bulbo;
        C *= smoothstep(1., .55, length(q));
        gl_FragColor = vec4(sqrt(clamp(C*.8,0.,1.)), 1.);
    }
`;

// Nubes (R) y manchas de población (G) de la Tierra, en mapa equirectangular
export const FRAG_NUBES = /* glsl */`
    varying vec2 vUv; ${RUIDO}
    void main(){
        float lo = vUv.x*6.28318, la = (vUv.y - .5)*3.14159;
        vec3 d = vec3(-cos(lo)*cos(la), sin(la), sin(lo)*cos(la));
        vec3 w = vec3(fbm3(d*2.4 + 4.), fbm3(d*2.4 + 14.)*.5, fbm3(d*2.4 + 24.));
        float n = fbm5(d*vec3(3.2,5.2,3.2) + w*2.3) + fbm3(d*16. + w*3.)*.22;
        float bandas = .10*cos(la*6.) + .06*cos(la*2.);
        float nubes = smoothstep(.02, .48, n + bandas);
        float ciudades = smoothstep(.12, .5, fbm3(d*9. + 50.))*smoothstep(.12, .62, gn(d*70.) + gn(d*150.)*.6);
        gl_FragColor = vec4(nubes, ciudades, nubes, 1.);
    }`;
