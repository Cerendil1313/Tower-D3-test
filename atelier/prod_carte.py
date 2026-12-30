import sys
from carte import *
k=sys.argv[1]; t=time.time(); scene(); ambiance(k)
import cv2
from PIL import Image
def c8(rgb,kc=KC): return (np.clip(rgb/kc,0,1)**(1/2.2)*255).round().astype(np.uint8)
if k=='nuit':
    d=rendre(k,X0,X1,YH,YB,34,2,bandes=4); H_,W=d['c'].shape[:2]; Image.fromarray(c8(d['c'][...,:3]),'RGB').save(OUT+'carte.webp',quality=88,method=5)
    ds=lambda v: cv2.resize(v.astype(np.float32),(W//2,H_//2),interpolation=cv2.INTER_AREA)
    n=ds(d['n']); n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-3); z=np.repeat((np.clip(ds(d['p'][...,2]),0,ZMAX)/ZMAX)[...,None],3,-1); g=np.concatenate([np.clip(ds(d['a']),0,1)**(1/2.2),n*.5+.5,z],0); Image.fromarray((np.clip(g,0,1)*255).round().astype(np.uint8),'RGB').save(OUT+'carte_g.webp',quality=86,method=5)
    mt=json.load(open(OUT+'meta.json')); mt['carte']=dict(x0=X0,y0=YH,w=X1-X0,h=YB-YH,becs=[[round(v*(32 if i==0 else -32),1) for i,v in enumerate(bec_pos(b))]+[1.80] for b in BECS]); json.dump(mt,open(OUT+'meta.json','w'),separators=(',',':'))
else:
    d=rendre(k,X0,X1,YH,YB,26,1,bandes=2,ss=1); Image.fromarray(c8(d['c'][...,:3],1. if k=='becs' else KC),'RGB').save(OUT+f'carte_{k}.webp',quality=86,method=5)
print('OK carte',k,round(time.time()-t),'s',flush=True)
