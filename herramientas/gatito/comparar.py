# Comprueba la silueta de la escultura sobre las vistas:  python comparar.py turquesa
import sys,numpy as np,cv2; from escultura import *; from vistas import vistas
for n in sys.argv[1:]:
    ACT[0]=n; paso=8; V,_=rejilla(paso); _,vs=vistas(n); sal=[]
    for (eje,inv,ancho,col) in ((2,True,570,lambda c:c-262),(0,True,870,lambda c:370-c),(2,False,705,(lambda c:282-c) if n=='gorro' else (lambda c:c-282))):
        W=np.flip(V,eje) if inv else V; d=np.argmax(W<0,eje); hay=(W<0).any(eje); m=W.shape[eje]; z=((m-1-d) if inv else d)*float(paso)
        if eje: hay,z=hay.T,z.T
        z=np.where(hay,z if inv else -z,(z if inv else -z)[hay].min()); z=cv2.GaussianBlur(z,(0,0),.8); gy,gx=np.gradient(z,paso); N=np.stack([-gx,-gy,np.ones_like(z)],-1); N/=np.sqrt((N**2).sum(-1,keepdims=True))
        s=np.clip(N@np.array([-.35,.5,.8]),0,1)*hay; o=LO[2] if eje==0 else LO[0]
        mx,my=np.meshgrid(((col(np.arange(ancho))-o)/paso).astype(np.float32),((1040-np.arange(1080)-LO[1])/paso).astype(np.float32))
        S=cv2.remap(s.astype(np.float32),mx,my,1); H=cv2.remap(hay.astype(np.float32),mx,my,1); a=vs[len(sal)].copy(); c,_=cv2.findContours((H>.5).astype(np.uint8),0,1); cv2.drawContours(a,c,-1,(0,255,255),2)
        sal.append(np.concatenate([a,np.repeat((S*255).astype(np.uint8)[...,None],3,2)],0))
    cv2.imwrite(f'{n}_v.jpg',cv2.resize(np.concatenate(sal,1),None,fx=.6,fy=.6,interpolation=3))
