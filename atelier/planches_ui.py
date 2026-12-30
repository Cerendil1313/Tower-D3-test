# compose les images de l'interface à partir des images du jeu : formes des tourelles, machines, créatures. Écrit css/icones.css
import json,os,sys,math
import numpy as np
from PIL import Image
import cv2
A='/home/claude/v3/assets/'; M=json.load(open(A+'meta.json')); KZ2=2*32*.6614378; PONT={1:.27,2:.31,3:.66,4:.74,5:.93,6:.82}; C_={}
def img(n):
    if n not in C_: a=np.asarray(Image.open(A+n+'.webp').convert('RGBA')).astype(np.float32)/255; C_[n]=np.dstack([a[...,:3]**2.2*2*a[...,3:],a[...,3]])
    return C_[n]
def cadre_(n,i): m=M[n]; w,h,c=m['w'],m['h'],m.get('cols') or 1; x,y=(i%c)*w,(i//c)*h; return img(n)[y:y+h,x:x+w],m['ax'],m['ay']
def compose(L,S=700):   # L = (nom, image, dx, dy en px image, échelle) ; ancre au centre
    T=np.zeros((S,S,4),np.float32); 
    for n,i,dx,dy in L:
        q,ax,ay=cadre_(n,i); x=int(round(S/2+dx-ax)); y=int(round(S/2+dy-ay)); h,w=q.shape[:2]; x0,y0=max(0,x),max(0,y); x1,y1=min(S,x+w),min(S,y+h); p=q[y0-y:y1-y,x0-x:x1-x]; T[y0:y1,x0:x1]=p+T[y0:y1,x0:x1]*(1-p[...,3:])
    return T
def ton(T,ex): a=T[...,3:]; c=T[...,:3]/np.maximum(a,1e-3)*ex; c=np.clip((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0,1)**(1/2.2); c=c+(c*c*(3-2*c)-c)*.25; return np.dstack([c,a])
def boite(T,s=.55):
    m=T[...,3]>s; ys=np.where(m.any(1))[0]; xs=np.where(m.any(0))[0]; return xs[0],ys[0],xs[-1]+1,ys[-1]+1
def pose(T,W,H,k,cx,cy,ax,ay):   # met le point (cx,cy) de T en (ax,ay) d'une case W×H, à l'échelle k
    Mx=np.float32([[k,0,ax-k*cx],[0,k,ay-k*cy]]); P=T.copy(); P[...,:3]*=P[...,3:]; f=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC
    if k<1: q=cv2.resize(P,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); O=np.zeros((H,W,4),np.float32); x=int(round(ax-k*cx)); y=int(round(ay-k*cy)); h,w=q.shape[:2]; x0,y0=max(0,x),max(0,y); x1,y1=min(W,x+w),min(H,y+h); O[y0:y1,x0:x1]=q[y0-y:y1-y,x0-x:x1-x]
    else: O=cv2.warpAffine(P,Mx,(W,H),flags=f)
    a=np.clip(O[...,3:],0,1); return np.dstack([np.clip(O[...,:3]/np.maximum(a,1e-3),0,1),a])
def grille(L,cols,W,H,nom,q=88):
    r=math.ceil(len(L)/cols); O=np.zeros((r*H,cols*W,4),np.float32)
    for i,c in enumerate(L):
        if c is not None: O[(i//cols)*H:(i//cols+1)*H,(i%cols)*W:(i%cols+1)*W]=c
    Image.fromarray((O*255).round().astype(np.uint8),'RGBA').save(A+nom+'.webp',quality=q,method=6,alpha_quality=90); print(nom,O.shape,os.path.getsize(A+nom+'.webp')//1024,'Ko')
CSS=['/* fait par rend/planches_ui.py */']
def regles(noms,cols,nom,pre):
    r=math.ceil(len(noms)/cols); CSS.append(','.join(f'.{pre}-{n}' for n in noms)+f'{{background-image:url(../assets/{nom}.webp);background-size:{cols*100}% {r*100}%;background-repeat:no-repeat}}')
    for i,n in enumerate(noms): x=0 if cols<2 else 100*(i%cols)/(cols-1); y=0 if r<2 else 100*(i//cols)/(r-1); CSS.append(f'.{pre}-{n}{{background-position:{x:.3f}% {y:.3f}%}}')
def tour(f,l,v):
    fx=f=='tesla' or (f=='phare' and v=='B'); b=f'b_{f}{l}'+((v or '') if fx else ''); L=[(b,0,0,0)]
    if not fx: L.append((f't_{f}{l}{v or ""}',{'gun':20,'mortar':21,'phare':20}[f] if v!='B' or f!='gun' else 19,0,-PONT[l]*KZ2))
    return L
if __name__=='__main__':
    FOR=[(1,None),(2,None),(3,None),(4,'A'),(5,'A'),(6,'A'),(4,'B'),(5,'B'),(6,'B')]; N=[];T=[]
    for f in('gun','mortar','tesla','phare'):
        for l,v in FOR:
            N.append(f'{f}{l}{v or ""}')
            try: T.append(compose(tour(f,l,v)))
            except Exception as e: T.append(None); print('manque',N[-1],e)
    W,H=240,264; BX=[boite(t) if t is not None else None for t in T]; ok=[b for b in BX if b]; x0=min(b[0] for b in ok)-350; x1=max(b[2] for b in ok)-350; y0=min(b[1] for b in ok)-350; y1=max(b[3] for b in ok)-350; print('boîte commune',x0,y0,x1,y1)
    L=[]
    for t,b in zip(T,BX):
        if t is None: L.append(None); continue
        cx=(b[0]+b[2])/2; k=min(1.18,(W-10)/(b[2]-b[0]),(H-12)/(b[3]-b[1])); L.append(pose(ton(t,2.7),W,H,k,cx,b[3],W/2,H-14))
    grille(L,9,W,H,'ui_formes'); regles(N,9,'ui_formes','fo')
    P=lambda n,i,x,y,z: (n,i,x*64,-y*64*.75-z*KZ2)
    def mach(t,n):
        L=[(f'r_{t}{n}',0,0,0)]
        if t=='ext': L+=[P('r_molette',1,-.25,.15,1.75+.15*n+.28)]
        if t=='glan': L+=[P(f'r_bras{n}',21,0,0,.74)]
        if t=='forge' and n>1: L+=[P('r_outils',1,.60,-.42,.62)]
        if t=='manu': L+=[P('r_roue',0,.62,-.36,.62),P('r_pignon',0,.98,-.36,.34)]
        return L
    N=[];T=[]
    for t in('depot','ext','glan','forge','fond','manu','capt'):
        for n in(1,2,3):
            N.append(f'{t}{n}')
            try:
                q=compose(mach(t,n))
                if t=='capt':     # le verre, teinté de Brume
                    g=compose([P(f'r_cloche{n}',0,0,0,.49)]); a=g[...,3:]*.55; col=np.array([.20,.07,.52],np.float32)*(.5+1.2*g[...,:3].mean(-1,keepdims=True)); q=np.dstack([col*a+q[...,:3]*(1-a),a+q[...,3:]*(1-a)])
                T.append(q)
            except Exception as e: T.append(None); print('manque',N[-1],e)
    W=H=200; L=[]
    for t in T:
        if t is None: L.append(None); continue
        b=boite(t); k=min((W-8)/(b[2]-b[0]),(H-8)/(b[3]-b[1])); L.append(pose(ton(t,2.5),W,H,k,(b[0]+b[2])/2,(b[1]+b[3])/2,W/2,H/2))
    grille(L,7,W,H,'ui_machines'); regles(N,7,'ui_machines','mc')
    BE=['rat','automate','scaph','vespere','goudron','taupe','spectre','loco','araignee','golem','escarbille','saboteur','forgeron','egoutier','cuirassier','colosse']
    regles(BE,8,'ui_betes','be')
    regles(['f','c','u','a','b','v','wagon','rail','barrage','barricade','surtension','lanterne'],6,'ui_petits','i'); open('/home/claude/v3/css/icones.css','w').write('\n'.join(CSS)+'\n')
