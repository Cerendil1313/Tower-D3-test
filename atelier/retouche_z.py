# Répare la couche « hauteur » au bord des silhouettes. Dans les planches (plusieurs poses par image), la position rendue par Cycles n'a pas
# tout à fait la même couverture que l'alpha : au bord, la hauteur devenait fausse et le jeu y posait des points noirs.
# Chaque pixel de bord reprend la hauteur du pixel plein le plus proche, dans sa propre case.
import sys,json,os
import numpy as np, cv2
from PIL import Image
A='/home/claude/v3/assets/'
def nettoie(alpha,z):          # alpha pleine taille (0..1), z à demi-taille ; une seule case
    plein=(cv2.erode((alpha>=.98).astype(np.uint8),np.ones((3,3),np.uint8))>0); h,w=z.shape; p=plein[:h*2,:w*2].reshape(h,2,w,2).all((1,3))
    if not p.any(): p=(alpha[:h*2,:w*2].reshape(h,2,w,2).mean((1,3))>.6)
    if not p.any(): return z
    dd,lab=cv2.distanceTransformWithLabels((~p).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(p); lut=np.zeros((lab.max()+1,2),np.int32); lut[lab[ys,xs]]=np.stack([ys,xs],1); j=lut[lab]; o=z[j[...,0],j[...,1]]
    loin=cv2.dilate((alpha>.02).astype(np.uint8),np.ones((9,9),np.uint8))[:h*2:2,:w*2:2]==0; o=np.where(loin,0,o); return o
def repare(n,M):
    m=M[n]; a=np.asarray(Image.open(A+n+'.webp').convert('RGBA'))[...,3].astype(np.float32)/255; g=np.asarray(Image.open(A+n+'_g.webp').convert('RGB')).astype(np.float32); H=g.shape[0]//3; z=g[2*H:,:,0].copy(); w,h=m['w']//2,m['h']//2; c=a.shape[1]//m['w']; r=a.shape[0]//m['h']; av=z.copy()
    for j in range(r):
        for i in range(c): z[j*h:(j+1)*h,i*w:(i+1)*w]=nettoie(a[j*2*h:(j+1)*2*h,i*2*w:(i+1)*2*w],z[j*h:(j+1)*h,i*w:(i+1)*w])
    g[2*H:]=z[...,None]; Image.fromarray(g.round().clip(0,255).astype(np.uint8),'RGB').save(A+n+'_g.webp',quality=90,method=5); return float(np.abs(av-z).max()),float((np.abs(av-z)>12).mean())
if __name__=='__main__':
    M=json.load(open(A+'meta.json')); L=sys.argv[1:] or [n for n in M if n!='carte' and os.path.exists(A+n+'_g.webp') and (n[:2] in('t_','m_') or n in('r_bras1','r_bras2','r_bras3','r_molette','r_roue','r_pignon','r_outils','r_rails','r_wagon','r_charge','r_tas','r_epaves','r_signes'))]
    for n in L: print(n,*['%.3f'%v for v in repare(n,M)])
