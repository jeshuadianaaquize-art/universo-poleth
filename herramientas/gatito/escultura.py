# Escultura del gatito por campos de distancia. Unidades = px de la hoja de vistas (x3)
import numpy as np
L=lambda *a: np.array(a,dtype=np.float32)
def lon(q): return np.sqrt((q*q).sum(-1))
def eli(p,c,r):
    q=(p-L(*c))/L(*r); k0=lon(q); k1=lon(q/L(*r)); return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(p,a,b,ra,rb):
    a=L(*a);b=L(*b);pa=p-a;ba=b-a;h=np.clip((pa*ba).sum(-1)/(ba*ba).sum(),0,1); return lon(pa-ba*h[...,None])-(ra+(rb-ra)*h)
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def tri2(px,py,V):
    P=np.stack([px,py],-1); d=None; sg=None; V=[L(*v) for v in V]
    area=(V[1][0]-V[0][0])*(V[2][1]-V[0][1])-(V[1][1]-V[0][1])*(V[2][0]-V[0][0]); s=np.sign(area)
    ins=np.full(px.shape,1e9,np.float32); d=np.full(px.shape,1e9,np.float32)
    for i in range(3):
        a=V[i];b=V[(i+1)%3];e=b-a;w=P-a;h=np.clip((w*e).sum(-1)/(e*e).sum(),0,1); d=np.minimum(d,lon(w-e*h[...,None])); ins=np.minimum(ins,s*(e[0]*w[...,1]-e[1]*w[...,0]))
    return np.where(ins>0,-d,d)
COLA=[(0,76,-190),(40,74,-310),(115,78,-392),(200,90,-398),(262,112,-338),(252,152,-262)]
# ── Diseños ───────────────────────────────────────────────────────────────
# ky: alturas (escultura base → este gatito) · kx: ancho por altura · kz: largo del lomo
# perfil: cuánto mira hacia arriba la cabeza en la vista de lado (alto, corrección arriba, desde, hasta)
DIS={
 'coral':   dict(cola=COLA,rc=[46,50,54,57,54,38],perfil=(48,.62,800,925),cab=(545,650,560,640)),
 'turquesa': dict(ojos=793,cola=[(0,72,-190),(60,64,-310),(150,60,-375),(245,60,-385),(325,60,-330),(352,62,-265)],rc=[46,52,54,54,50,40],perfil=(14,2.6,820,930),cab=(575,680,590,670),
   ky=([-200,0,330,480,600,668,697,767,935,1007,1100],[-200,0,330,480,612,692,728,796,941,1013,1106]),kx=([0,60,200,330,460,600,700,900,1000],[.97,.97,.92,.95,.98,.95,.885,.885,.91]),kz=1.06,lomo=42),
 'morado': dict(ojos=793,cola=[(0,72,-200),(60,66,-330),(140,66,-400),(225,80,-405),(275,104,-345),(262,146,-275)],rc=[48,54,57,58,54,40],perfil=(54,.75,800,925),cab=(575,680,590,670),
   ky=([-200,0,330,480,600,668,697,767,935,1007,1100],[-200,0,330,480,605,682,714,794,950,1014,1107]),kx=([0,60,200,330,460,600,700,900,1000],[1,1,1.03,1.02,1.0,1.0,.95,.93,.93]),kz=1.17,lomo=14),
 'gorro': dict(ojos=568,cola=[(0,82,-255),(-24,76,-345),(-58,96,-410),(-84,160,-428)],rc=[44,42,38,30],perfil=(72,1.3,625,745),cab=(425,505,430,500)),
}
def partes(p,dis='coral'):
    if dis=='gorro': return gorro(p)
    D=DIS[dis]; COLA=D['cola']; q0=p; esc_=1.
    if 'ky' in D:                                                      # deforma la escultura base a las medidas de este gatito
        y0=np.interp(p[...,1],D['ky'][1],D['ky'][0]).astype(np.float32); k=np.interp(p[...,1],D['kx'][0],D['kx'][1]).astype(np.float32)
        zz=p[...,2]-18*sm(360,300,p[...,1])*sm(40,110,p[...,2])-D['lomo']*sm(380,470,p[...,1])*sm(150,20,p[...,2]); p=np.stack([p[...,0],p[...,1],zz],-1)
        z0=np.where(p[...,2]<0,p[...,2]/(1+(D['kz']-1)*sm(560,400,p[...,1])),p[...,2]); p=np.stack([p[...,0]/k,y0,z0],-1).astype(np.float32); esc_=.8
        # hociquito hacia fuera, ojos y frente un poco hacia atrás (como en las fotos de perfil)
        X,Y,Z=p[...,0],p[...,1],p[...,2]; av=24*np.exp(-(X/56)**2-((Y-705)/72)**2)-15*sm(35,95,np.abs(X))*np.exp(-((Y-770)/95)**2)-10*np.exp(-((Y-860)/60)**2)
        p=np.stack([X,Y,Z-av*sm(120,240,Z)],-1).astype(np.float32)
    x,y,z=p[...,0],p[...,1],p[...,2]; ax=np.abs(x); s=np.stack([ax,y,z],-1)
    # cabeza
    h=eli(p,(0,768,128),(203,166,160))
    h=smin(h,eli(s,(112,700,150),(98,96,112)),50)
    h=smin(h,eli(p,(0,752,225),(70,78,86)),50)
    h=smin(h,eli(s,(38,668,258),(62,54,74)),26)
    h=smin(h,eli(p,(0,632,232),(62,40,68)),30)
    h=smin(h,eli(p,(0,697,318),(25,17,20)),14)
    # cuencas y ojos
    h=smax(h,-eli(s,(86,768,300),(40,38,34)),18)
    ojo=lon(s-L(84,767,243))-42
    cab=smin(h,ojo,5)
    # orejas
    t=tri2(ax,y,[(80,900),(186,800),(177,984)])-19
    copa=np.clip(-t/42,0,1); zc=96+10*sm(820,1000,y)+(ax-130)*(-.22 if dis=='coral' else -.62)
    o=smax(t,np.abs(z-(zc-34*copa))-((19 if dis=='coral' else 26)+14*sm(900,820,y)),5)
    cab=smin(cab,o,26)
    # cuerpo
    b=eli(p,(0,585,118),(150,120,124))
    b=smin(b,eli(p,(0,460,78),(183,150,168)),70)
    b=smin(b,eli(p,(0,330,-20),(186,175,182)),80)
    b=smin(b,eli(p,(0,175,-85),(205,172,165)),80)
    pat=cap(s,(98,350,122),(76,70,118),70,48)
    pat=smin(pat,eli(s,(68,33,160),(55,38,68)),22)
    for d in(-19,19): pat=smax(pat,-cap(s,(68+d,20,232),(68+d,56,220),4,4),9)
    b=smin(b,pat,34)
    mus=eli(s,(162,155,-88),(88,150,152))
    b=smin(b,mus,34)
    pz=eli(s,(172,36,14),(52,37,76))
    for d in(-17,17): pz=smax(pz,-cap(s,(172+d,20,94),(172+d,52,84),4,4),9)
    b=smin(b,pz,22)
    cola=None
    for i in range(len(COLA)-1):
        r=D['rc']; c=cap(q0,COLA[i],COLA[i+1],r[i],r[i+1]); cola=c if cola is None else smin(cola,c,24)
    todo=smin(b,cab,46)
    torso=smin(smin(eli(p,(0,585,105),(150,120,132)),eli(p,(0,460,78),(183,150,168)),70),eli(p,(0,330,-20),(186,175,182)),80)
    f=sm(60,190,z); y1=q0[...,1]; zz=q0[...,2]
    if dis=='coral':                                                   # suéter tejido con mangas
        dob=378-.36*z-26*np.exp(-(x/58)**2)*f
        esc=612-.44*(z+20)-62*np.exp(-(ax/85)**2)*f
        torso=smin(torso,cap(s,(98,350,112),(78,70,104),74,60),34)
        su=smax(smax(torso-19,(dob-y)*.9,16),(y-esc)*.9,16)
    elif dis=='turquesa':                                              # vestido con volantes
        dob=318-.55*zz+105*sm(100,200,zz); esc=607-.48*(zz-15)
        su=smax(smax(torso-11,(dob-y1)*.86,8),(y1-esc)*.88,8)
        an=np.arctan2(x,z+20); on=np.sin(an*17)*8
        vol=smax(np.abs((y1-dob)*.86+(torso-11)*.62+on+8)-11,np.maximum(torso-56,-torso-6),10)  # volante del ruedo
        vol=np.maximum(vol,(zz-105)*.8)
        qs=np.stack([np.abs(q0[...,0]),q0[...,1],q0[...,2]],-1); MG=[(40,338,205),(100,418,212),(162,482,172),(208,498,120),(226,450,62),(216,390,22),(200,325,8)]; man=None; ac=0.
        for i in range(6):                                              # volantes de las mangas: cordón ondulado
            A_=L(*MG[i]);B_=L(*MG[i+1]); ba=B_-A_; l=float(np.linalg.norm(ba)); hh=np.clip(((qs-A_)*ba).sum(-1)/(l*l),0,1); t=lon(qs-A_-ba*hh[...,None])-25-6*np.sin((ac+hh*l)*.16); ac+=l
            man=t if man is None else smin(man,t,14)
        su=np.minimum(su,np.minimum(vol,man))
    else:                                                              # chaleco de polar con ribetes
        dob=236-.48*zz+150*sm(100,200,zz); esc=655-.49*(zz+25)
        orilla=np.maximum(np.exp(-((y1-esc+22)/20)**2),np.exp(-((y1-dob-10)/12)**2))
        su=smax(smax(torso-13-7*orilla,(dob-y1)*.88,12),(y1-esc)*.88,12)
        br=cap(s,(98,350,122),(76,70,118),70,48); su=smin(su,smax(np.abs(br-7)-11,np.maximum(np.abs(torso-12)-12,(300-y1)*.8),8),8)
    todo=smin(todo,su,4)
    todo=smin(todo,cola,30)
    return todo*esc_,dict(su=su,cola=cola,ojo=ojo,cab=cab,oreja=o,b=b,h=h,nariz=lon(p-L(0,697,325)),ya=y)
def gorro(p0):                                                         # gatito bebé con gorro de osito y cuello
    E=.852; p=(p0/E).astype(np.float32); x,y,z=p[...,0],p[...,1],p[...,2]; a=0.; O=L(0,640,0)
    X=x-O[0];Y=y-O[1]; q=np.stack([X*np.cos(a)+Y*np.sin(a),-X*np.sin(a)+Y*np.cos(a)+640,z],-1); qs=np.stack([np.abs(q[...,0]),q[...,1],q[...,2]],-1); qx,qy=q[...,0],q[...,1]
    av=15*np.exp(-(qx/62)**2-((qy-575)/70)**2)-8*sm(45,120,np.abs(qx))*np.exp(-((qy-665)/90)**2); g=np.stack([qx,qy,z-av*sm(120,250,z)],-1); q0_,qs0=q,qs; q=g; qs=np.stack([np.abs(qx),qy,g[...,2]],-1)
    h=eli(q,(0,640,136),(228,196,204)); h=smin(h,eli(qs,(120,570,165),(110,100,130)),60)
    h=smin(h,eli(qs,(42,562,292),(72,58,78)),30); h=smin(h,eli(q,(0,632,246),(72,78,88)),50); h=smin(h,eli(q,(0,530,262),(76,46,74)),34)
    h=smin(h,eli(q,(0,600,362),(27,18,22)),14)
    h=smax(h,-eli(qs,(103,668,336),(46,44,36)),18); ojo=lon(qs-L(101,667,272))-49; h=smin(h,ojo,5); q,qs=q0_,qs0
    n=L(0,.78,-.626); c=L(0,700,112); pl=((q-c)*n).sum(-1)
    cop=smin(eli(q,(0,808,58),(246,160,222)),eli(q,(0,690,60),(258,232,226)),70); cop=smax(cop,-pl-4,24)
    u=L(0,.626,.78); aa=((q-c)*u).sum(-1); ang=np.arctan2(qx/262,aa/238); an=np.stack([qx-262*np.sin(ang),aa-238*np.cos(ang),pl],-1); ala=lon(an*L(1,1,.80))-37
    ore=eli(qs,(165,908,18),(66,72,46)); ore=smax(ore,-eli(qs,(165,916,66),(40,46,26)),14)
    gor=smin(smin(cop,ala,26),ore,26)
    cuello=np.stack([x-6,y-410+.36*(z-110),z-110],-1); an=np.arctan2(cuello[...,0]/158,cuello[...,2]/128); cu=np.stack([cuello[...,0]-158*np.sin(an),cuello[...,1],cuello[...,2]-128*np.cos(an)],-1)
    buf=lon(cu*L(1,.72,1))-62; buf=smin(buf,eli(p,(6,332,200),(160,90,70)),50)
    s=np.stack([np.abs(x-9),y,z],-1)
    b=smin(eli(p,(5,330,60),(188,175,175)),eli(p,(5,372,-90),(212,160,188)),90); b=smin(b,eli(p,(10,215,-130),(258,205,212)),90)
    pat=cap(s,(104,290,85),(100,70,70),74,62); pat=smin(pat,eli(s,(98,44,112),(74,46,76)),22)
    for d in(-24,24): pat=smax(pat,-cap(s,(98+d,24,192),(98+d,70,180),4,4),10)
    b=smin(b,pat,34); b=smin(b,eli(s,(170,165,-150),(98,150,152)),40); b=smin(b,eli(s,(190,42,-112),(58,42,88)),22)
    cola=None; C=DIS['gorro']['cola']; r=DIS['gorro']['rc']
    for i in range(len(C)-1):
        t=cap(p0,C[i],C[i+1],r[i],r[i+1]); cola=t if cola is None else smin(cola,t,20)
    su=np.minimum(gor,buf); todo=smin(b,h,40); todo=smin(todo,su,6)*E; todo=smin(todo,cola,26)
    return todo*.95,dict(su=su,cola=cola,ojo=ojo,cab=h,oreja=1e3*np.ones_like(h),b=b*E,h=h,nariz=lon(q-L(0,600,362)),ya=y,claro=lon(qs-L(165,920,70))-44)
ACT=['coral']
def sdf(p): return partes(p,ACT[0])[0]
LO=L(-310,-14,-460);HI=L(420,1050,400)
def rejilla(paso):
    n=np.ceil((HI-LO)/paso).astype(int)+1
    ejes=[LO[i]+paso*np.arange(n[i],dtype=np.float32) for i in range(3)]
    V=np.empty(n,np.float32)
    from concurrent.futures import ThreadPoolExecutor
    def f(i0): V[i0:i0+8]=sdf(np.stack(np.meshgrid(ejes[0][i0:i0+8],ejes[1],ejes[2],indexing='ij'),-1).astype(np.float32))
    with ThreadPoolExecutor(5) as ex: list(ex.map(f,range(0,n[0],8)))
    return V,ejes
