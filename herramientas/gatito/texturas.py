# Paso 1:  python texturas.py coral turquesa morado gorro
# (los *_hd.png y *_v.jpg que salen son intermedios: se pueden borrar al terminar)
# Pone la foto grande y más nítida de cada hoja sobre la vista de frente (que es pequeña).
import sys,numpy as np,cv2; from vistas import vistas
sift=cv2.SIFT_create(5000,contrastThreshold=.012)
def caja(sh,y0,y1): m=np.zeros(sh[:2],np.uint8); m[y0:y1]=255; return m
def afin(a,b,ma,mb,sim=False):
    ka,da=sift.detectAndCompute(cv2.cvtColor(a,6),ma); kb,db=sift.detectAndCompute(cv2.cvtColor(b,6),mb)
    m=[x for x,y in cv2.BFMatcher().knnMatch(da,db,2) if x.distance<.82*y.distance]; P,Q=np.float32([ka[x.queryIdx].pt for x in m]),np.float32([kb[x.trainIdx].pt for x in m])
    A,i=(cv2.estimateAffinePartial2D if sim else cv2.estimateAffine2D)(P,Q,ransacReprojThreshold=10); print(len(m),int(i.sum()),A.round(2).tolist()); return A
FUENTE={'coral':(40,0,620,790),'turquesa':(395,795,800,1246),'morado':(395,810,800,1232),'gorro':(364,815,795,1238)}
for n in sys.argv[1:]:
    ref,(F,_,_)=vistas(n); x0,y0,x1,y1=FUENTE[n]; G=ref[y0:y1,x0:x1]; bb=dict(flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    if n=='coral':
        Ac=afin(G,F,caja(G.shape,0,330),caja(F.shape,0,460)); Ab=afin(G,F,caja(G.shape,330,790),caja(F.shape,470,1080)); t=np.clip((np.arange(1080)-430)/90,0,1)[:,None,None]
        W=(cv2.warpAffine(G,Ac,(570,1080),**bb)*(1-t)+cv2.warpAffine(G,Ab,(570,1080),**bb)*t).astype(np.uint8); M=np.ones((1080,570),np.float32)
        yy,xx=np.mgrid[0:1080,0:570]; k=np.clip((xx-375)/35,0,1)*np.clip((yy-760)/60,0,1); M-=k.astype(np.float32)
    else:
        A=afin(G,F,None,caja(F.shape,0,620),True); W=cv2.warpAffine(G,A,(570,1080),**bb)
        m=np.zeros(G.shape[:2],np.float32); m[26:-30,26:-26]=1; M=cv2.GaussianBlur(cv2.warpAffine(m,A,(570,1080)),(0,0),9)
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); g=lambda i:cv2.GaussianBlur(cv2.cvtColor(i,6),(0,0),3)
    W=(W*M[...,None]+F*(1-M[...,None])).astype(np.uint8); fl=cv2.GaussianBlur(dis.calc(g(F),g(W),None),(0,0),9)
    yy,xx=np.mgrid[0:1080,0:570].astype(np.float32); H=cv2.remap(W,xx+fl[...,0],yy+fl[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    # mismo tono general que la vista de frente, para que no se note el empalme
    lo=lambda i:cv2.GaussianBlur(i.astype(np.float32),(0,0),40)
    if n!='coral': H=np.clip(H+(lo(F)-lo(H))*M[...,None],0,255).astype(np.uint8)
    cv2.imwrite(n+'_hd.png',(H*M[...,None]+F*(1-M[...,None])).astype(np.uint8))
