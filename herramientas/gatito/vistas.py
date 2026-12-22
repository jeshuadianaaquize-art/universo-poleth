# Lleva las vistas de cada hoja a un mismo tamaño y posición (unidades de la escultura).
# frente: x del centro de la cara · perfil: x donde z=0 · espalda: x del centro · suelo: y del piso en cada vista
import numpy as np,cv2
HOJAS={
 'coral':   dict(s=3.0, frente=(727.3,371.7), perfil=(1018.3,371.7), espalda=(724,774.3)),
 'turquesa':dict(s=2.87,frente=(764.7,375),     perfil=(1033,375),     espalda=(764,781)),
 'morado':  dict(s=2.90,frente=(760,378),     perfil=(1046,377),     espalda=(752,790)),
 'gorro':   dict(s=2.6,frente=(716,354),     perfil=(1010,351),     espalda=(714,731)),
}
def vistas(n):
    h=HOJAS[n]; im=cv2.imread(n+'.webp'); s=h['s']; o=[]
    for (cx,gy),(ancho,c0) in zip((h['frente'],h['perfil'],h['espalda']),((570,262),(870,370),(705,282))):
        A=np.float32([[s,0,c0-cx*s],[0,s,1040-gy*s]]); o.append(cv2.warpAffine(im,A,(ancho,1080),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE))
    return im,o
def tps(P,Q,X):
    # curva suave que lleva los puntos P a los puntos Q, evaluada en X
    U=lambda r2: r2*np.log(np.maximum(r2,1e-9)); d=lambda a,b: ((a[:,None]-b[None])**2).sum(-1); n=len(P); P=P/500; X=X/500
    A=np.zeros((n+3,n+3)); A[:n,:n]=U(d(P,P))+np.eye(n)*1e-4; A[:n,n]=1; A[:n,n+1:]=P; A[n:,:n]=A[:n,n:].T
    w=np.linalg.solve(A,np.concatenate([Q,np.zeros((3,2))])); s=np.zeros((len(X),2))
    for i in range(0,len(X),60000): x=X[i:i+60000]; s[i:i+60000]=U(d(x,P))@w[:n]+w[n]+x@w[n+1:]
    return s
# Puntos de la cara en la foto de perfil: (dónde está en la escultura, dónde está en la foto) en (z, altura).
# 'F'/'B' = borde de delante / de atrás de la escultura a esa altura.
PERFIL={
 'turquesa':[('F',733,345,742),('F',800,305,815),(241,793,235,792),('F',662,310,668),('F',630,250,635),('F',880,270,875),(150,935,200,915),(72,1005,82,985),('B',810,10,825),('B',680,5,670),('B',600,12,602)],
 'morado':[('F',718,342,775),('F',800,305,840),(241,793,232,830),('F',660,308,680),('F',625,252,648),('F',880,275,915),(150,945,195,950),(72,1010,105,1025),('B',790,-20,810),('B',690,-33,700),('B',650,-33,652)],
 'gorro':[('F',511,328,575),('F',600,285,650),(238,568,232,622),('F',448,305,482),('F',723,270,725),(110,822,120,815),(40,780,22,785),('B',724,-141,724),('B',450,-68,450)],
}
def alinear_perfil(n,S,borde):
    fijo={'turquesa':560,'morado':560,'gorro':370}[n]; P=[];Q=[]
    for a,y,z2,y2 in PERFIL[n]: P.append((borde(a,y) if isinstance(a,str) else a,y)); Q.append((z2,y2))
    for y in range(fijo,-41,-110):
        for z in range(-450,391,140): P.append((z,y)); Q.append((z,y))
    c,f=np.meshgrid(np.arange(0,870,3),np.arange(0,1080,3)); r=tps(np.float64(P),np.float64(Q),np.stack([370.-c.ravel(),1040.-f.ravel()],1)).reshape(*c.shape,2)
    r=cv2.resize(r.astype(np.float32),(870,1080),interpolation=1); return cv2.remap(S,370-r[...,0],1040-r[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def enderezar(F):
    # gorro: la foto tiene la cabeza ladeada. Se endereza y se usa la misma mitad a los dos lados
    c,f=np.meshgrid(np.arange(570.),np.arange(1080.)); x=c-262; y=1040-f; t=np.clip((y-385)/75,0,1); t=t*t*(3-2*t); a=.148*t
    def toma(x):
        X=x*np.cos(a)-(y-568)*np.sin(a)-22*t; Y=x*np.sin(a)+(y-568)*np.cos(a)+568-t; return cv2.remap(F,(X+262).astype(np.float32),(1040-Y).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    A=toma(x); lado=LADO*np.abs(x); B=toma(lado); return np.clip(A*(1-t[...,None])+B*t[...,None],0,255).astype(np.uint8)
LADO=1
if __name__=='__main__':
    import sys
    for n in sys.argv[1:]:
        _,v=vistas(n); g=np.concatenate(v,1)
        for y in range(40,1080,100): cv2.line(g,(0,y),(2145,y),(0,255,255),1); cv2.putText(g,str(1040-y),(2,y-3),0,.6,(0,255,255),1)
        for x0,c0 in ((0,262),(570,370),(1440,282)):
            for d in (-300,-200,-100,0,100,200,300): cv2.line(g,(x0+c0+d,0),(x0+c0+d,1080),(255,255,0) if d else (0,0,255),1)
        cv2.imwrite(f'{n}_v.jpg',g)
