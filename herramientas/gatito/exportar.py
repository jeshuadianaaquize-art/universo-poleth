# Paso 2:  python exportar.py coral turquesa morado gorro   (varios a la vez: uno por ventana)
# Genera imagenes/web/gatito_*.bin (malla) y gatito_*.webp (colores). Necesita numpy, scipy y opencv-python.
import sys; import numpy as np,cv2,time; from escultura import *; from scipy.ndimage import map_coordinates,distance_transform_edt
from vistas import *
n=sys.argv[1]; ACT[0]=n; D=DIS[n]; ESP=-1 if n=='gorro' else 1
t0=time.time(); OUT='../../imagenes/web/'
V8,e8=rejilla(8)
def malla(paso):
    V,ej=rejilla(paso); s=V<0; idx=-np.ones(V.shape,int); n=[k-1 for k in V.shape]
    C=np.zeros((*n,8)); 
    corn=[(i,j,k) for i in(0,1) for j in(0,1) for k in(0,1)]
    vals=np.stack([V[i:n[0]+i,j:n[1]+j,k:n[2]+k] for i,j,k in corn],-1); neg=vals<0; act=neg.any(-1)&~neg.all(-1)
    I=np.argwhere(act); v=vals[act]; ac=np.zeros((len(I),3)); m=np.zeros(len(I))
    for a in range(8):
        for ax in range(3):
            if corn[a][ax]==0:
                b=[c for c in range(8) if all(corn[c][q]==(1 if q==ax else corn[a][q]) for q in range(3))][0]
                cr=(v[:,a]<0)!=(v[:,b]<0); t=np.where(cr,v[:,a]/np.where(cr,v[:,a]-v[:,b],1),0)
                pt=np.array(corn[a],float)[None]+0; pt=np.repeat(pt,len(I),0); pt[:,ax]=t; ac+=pt*cr[:,None]; m+=cr
    P=(I+ac/m[:,None])*paso+LO; id3=-np.ones(n,int); id3[act]=np.arange(len(I)); F=[]
    for ax in range(3):
        u,w=[(1,2),(2,0),(0,1)][ax]; sl=[slice(None)]*3; a=s[tuple(slice(0,-1) if q==ax else slice(None) for q in range(3))]; b=s[tuple(slice(1,None) if q==ax else slice(None) for q in range(3))]
        E=np.argwhere(a!=b); dirc=a[tuple(E.T)]; ok=(E[:,u]>0)&(E[:,w]>0)&(E[:,u]<V.shape[u]-1)&(E[:,w]<V.shape[w]-1); E=E[ok];dirc=dirc[ok]
        def q(du,dw): e=E.copy(); e[:,u]-=du; e[:,w]-=dw; return id3[tuple(e.T)]
        A,B,Cc,D=q(1,1),q(0,1),q(0,0),q(1,0); f=np.stack([A,B,Cc,D],1); f[~dirc]=f[~dirc][:,::-1]; F.append(f)
    Q=np.concatenate(F); P=P.astype(np.float32)
    def grad(p,h=2.):
        return np.stack([sdf(p+L(*(h*(q==i) for q in range(3))))-sdf(p-L(*(h*(q==i) for q in range(3)))) for i in range(3)],-1)/(2*h)
    P0=P.copy(); _,q0=partes(P,ACT[0]); filo=(q0['oreja']<14)&(q0['ya']>870)     # orejas: son finas y ajustarlas las pliega
    for _ in range(3):
        g=grad(P); P=P-np.clip(sdf(P),-paso*.4,paso*.4)[:,None]*g/np.maximum((g*g).sum(-1,keepdims=True),.25)
    P=np.where(filo[:,None],P0,P).astype(np.float32); N=grad(P,3.); N/=np.maximum(lon(N)[:,None],1e-6); T=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
    fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); 
    if (fn*N[T[:,0]]).sum()<0: T=T[:,::-1]; fn=-fn
    fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    def junta(v):
        M=np.zeros_like(P,dtype=np.float64)
        for k in range(3): np.add.at(M,T[:,k],v)
        return M/np.maximum(lon(M)[:,None],1e-9)
    M=junta(fn); M=junta(M[T].sum(1)*.6+fn/np.maximum(lon(fn)[:,None],1e-9)); N=np.where((filo|((N*M).sum(-1)<0))[:,None],M,N)
    return P.astype(np.float32),N,T
def vis(P,N,d):
    d=L(*d); r=np.ones(len(P)); p0=P+N*7
    for t in np.arange(8,760,9.): r=np.minimum(r,np.clip(map_coordinates(V8,((p0+d*t-LO)/8).T,order=1,mode='constant',cval=99)/9*1.0+.55,0,1))
    return r
n0=n
def cola_u(P):
    u=np.zeros(len(P)); best=np.full(len(P),1e9); ac=0; C=D['cola']
    for i in range(len(C)-1):
        a=L(*C[i]);b=L(*C[i+1]);h=np.clip(((P-a)*(b-a)).sum(-1)/((b-a)**2).sum(),0,1); d=lon(P-a-(b-a)*h[:,None]); l=np.linalg.norm(b-a); k=d<best; best[k]=d[k]; u[k]=(ac+h*l)[k]; ac+=l
    return u,ac
def color_gorro(P,N,pt,cor):
    x,y,z=P.T; c=np.repeat(L(142,130,130)[None],len(P),0); cl=sm(90,60,y)*sm(-190,-120,z); cl=np.maximum(cl,sm(40,120,z)*sm(260,200,y)); c=c*(1-cl[:,None])+L(212,198,188)*cl[:,None]
    k=pt['h']<6; c[k]=L(168,152,146); s=pt['su']<8; c[s]=cor; c[s&(pt['claro']<0)]=L(226,205,190)
    co=(pt['cola']<pt['b']-6)&(pt['cola']<12); u,ac=cola_u(P); an=.5+.5*np.sin(u*.115); t=L(96,86,88)+(L(150,138,138)-L(96,86,88))*an[:,None]; return np.where(co[:,None],t,c),co,u/ac
def color(P,N,pt):
    x,y,z=P.T; gris=L(104,98,97); bl=L(214,203,196); cor={'coral':L(226,92,82),'turquesa':L(20,116,132),'morado':L(140,96,178),'gorro':L(72,76,54)}[n0]; osc=L(62,54,52); COLA=D['cola']
    if n0=='gorro': return color_gorro(P,N,pt,cor)
    c=np.repeat(gris[None],len(P),0); 
    def pon(m,q): nonlocal c; c=c*(1-m[:,None])+q*m[:,None]
    pon(sm(60,190,z)*sm(640,560,y)*sm(150,90,abs(x)),bl)                # pecho y barriga
    pon(sm(20,120,z)*sm(700,640,y)*sm(130,80,abs(x)),bl)
    pon(sm(82,66,y)*sm(-75,-35,z),bl)                                  # patitas
    pata=sm(20,60,z)*sm(400,340,y); 
    if n0=='coral': pon(pata*sm(10,-10,x),bl); pon(pata*sm(60,30,x),bl)
    else: pon(pata*sm(260,190,y),bl)
    pon((pt['su']<5).astype(float),cor)
    co=(pt['cola']<pt['b']-6)&(pt['cola']<12); u,ac=cola_u(P)
    an=.5+.5*np.sin(u*.115); rayas=1 if n0=='coral' else .25; tono=osc*.85+(gris*1.22-osc*.85)*(sm(.25,.75,an)*sm(520,440,u)*rayas)[:,None]
    c=np.where(co[:,None],tono,c); return c,co,u/ac
def atributos(P,N):
    _,pt=partes(P,n); x,y,z=P.T; hc=D['cab']; nx,ny,nz=N.T
    cab=sm(hc[2],hc[3],y)
    c,co,u=color(P,N,pt)
    f=np.maximum(nz+.10,0)**2.6*vis(P,N,(0,0,1)); lado=np.where(x>=0,1.,-1.)
    sd=np.where(lado>0,vis(P,N,(1,0,0)),vis(P,N,(-1,0,0)))*np.maximum(nx*lado,0)**2.6
    b=np.maximum(-nz,0)**2.6*vis(P,N,(0,0,-1))
    f*=1+2.2*cab*sm(100,200,z)                                          # la cara manda
    f*=1-sm(255,300,x)*0
    leg=(sm(20,60,z)*sm(420,380,y)); sd*=1-leg*(x<0)*(n=='coral')                     # pata derecha: blanca entera
    sd*=1-(.9 if n=='coral' else np.where(y>D['ojos']-60,.93,.55))*sm(190,280,z)*cab
    su=(pt['su']<5)                                                      # bordes del suéter: que no mezcle pelo
    f[co]*=.0; sd[co]*=0; b[co]*=0
    oreja=(pt['oreja']<4)&(pt['ya']>880); b[oreja&(nz>-.1)]=0; sd[oreja]*=.25
    r=.035+.25*np.maximum(ny,0)**3*(y<500); w=np.stack([f,sd,b,np.broadcast_to(r,f.shape)],1); w/=w.sum(1,keepdims=True)
    ojo=pt['ojo']<3; nariz=pt['nariz']<34
    pelo=np.ones(len(P)); pelo[su]={'coral':0,'turquesa':0,'morado':.32,'gorro':.62}[n]; pelo[ojo|nariz]=0; pelo*=1-.75*sm(75,55,y); pelo*=1-.8*sm(150,240,z)*cab; pelo[co]=1.5 if n=='coral' else 1.2; pelo[oreja&(nz>0)]=.3
    if n!='coral': pelo[pt['oreja']<6]=.05                                  # orejas limpias, sin pelitos sueltos
    return w,c,pelo,cab,np.where(co,u,0)
import struct
datos=[];cab=[]
for paso in ((13,27) if n=='coral' else (15,28)):
    P,N,T=malla(paso); w,c,pelo,hc,cola=atributos(P,N)
    v=np.zeros(len(P),dtype=[('p','<i2',4),('n','i1',4),('w','u1',4),('c','u1',4),('e','u1',4)])
    v['p'][:,:3]=np.round(P*20); v['n'][:,:3]=np.round(N*127); v['w']=np.round(w*255); v['c'][:,:3]=np.clip(c,0,255); 
    v['e'][:,0]=np.clip(pelo*160,0,255); v['e'][:,1]=hc*255; v['e'][:,2]=cola*255
    datos+=[v.tobytes(),T.astype('<u2').tobytes()+(b'\0\0' if T.size%2 else b'')]; cab+=[len(P),T.size]; print(paso,len(P),len(T),round(time.time()-t0,1)); assert len(P)<65536
open(OUT+f'gatito_{n}.bin','wb').write(struct.pack('<4I',*cab)+b''.join(datos))
# ── atlas ──
_,(_,S0,B0)=vistas(n); F=cv2.imread(n+'_hd.png')
if n!='coral':
    cz=(V8<0).any(0); zz=np.arange(cz.shape[1])*8+LO[2]
    def borde(q,y): f=zz[cz[int(round((y-LO[1])/8))]]; return float(f.max()+4 if q=='F' else f.min()-4)
    S0=alinear_perfil(n,S0,borde)
if n=='gorro': F=enderezar(F)
def silueta(eje,ancho,colde):
    h=(V8<0).any(eje); h=h.T if eje!=0 else h
    mx,my=np.meshgrid(colde(np.arange(ancho)).astype(np.float32),((1040-np.arange(1080)-LO[1])/8).astype(np.float32)); return cv2.remap(h.astype(np.float32),mx,my,1)>.5
sF=silueta(2,570,lambda c:(c-262-LO[0])/8); sS=silueta(0,870,lambda c:(370-c-LO[2])/8); sB=silueta(2,705,lambda c:((c-282)*ESP-LO[0])/8)
def limpia(img,s,ero):
    m=np.full(s.shape,cv2.GC_BGD,np.uint8); m[cv2.dilate(s.astype(np.uint8),np.ones((45,45)))>0]=cv2.GC_PR_BGD; m[s]=cv2.GC_PR_FGD; m[cv2.erode(s.astype(np.uint8),np.ones((61,61)))>0]=cv2.GC_FGD
    ch=cv2.resize(img,None,fx=.5,fy=.5,interpolation=3); mm=m[::2,::2].copy()[:ch.shape[0],:ch.shape[1]]; cv2.grabCut(ch,mm,None,np.zeros((1,65)),np.zeros((1,65)),3,cv2.GC_INIT_WITH_MASK)
    g=((mm==1)|(mm==3)).astype(np.uint8); g=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((9,9))); g=cv2.resize(g,(img.shape[1],img.shape[0]),interpolation=1); g=cv2.erode(g,np.ones((ero,ero)))>0
    ix=distance_transform_edt(~g,return_distances=False,return_indices=True); r=img[ix[0],ix[1]]; bl=cv2.GaussianBlur(r,(0,0),5); r[~g]=bl[~g]; return r
rF=limpia(F,sF,9); rS=limpia(S0,sS,13); rB=limpia(B0,sB,13)
A=np.zeros((1080,1024,3),np.uint8); A[:,:570]=rF; A[:540,574:1009]=cv2.resize(rS,(435,540),interpolation=3); A[540:,574:926]=cv2.resize(rB,(352,540),interpolation=3)
cv2.imwrite(OUT+f'gatito_{n}.webp',A,[cv2.IMWRITE_WEBP_QUALITY,88]); cv2.imwrite(n+'_v.jpg',A); print('fin',round(time.time()-t0,1))
