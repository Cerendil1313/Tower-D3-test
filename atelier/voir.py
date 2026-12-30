# relit les images produites comme le jeu les affichera : python3 voir.py sortie.png nom [nom…] [@largeur]
import sys,json
from PIL import Image
import numpy as np
A='/home/claude/v3/assets/'
def dec(n,bg=(.030,.032,.042),ex=1.25):
    a=np.asarray(Image.open(A+n+'.webp').convert('RGBA')).astype(np.float32)/255; lin=(a[...,:3]**2.2)*2; al=a[...,3:4]; x=(lin*al+np.array(bg)*(1-al))*ex; y=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return Image.fromarray((np.clip(y,0,1)**(1/2.2)*255).astype(np.uint8))
if __name__=='__main__':
    W=1500; N=[]; 
    for a in sys.argv[2:]:
        if a[0]=='@': W=int(a[1:])
        else: N.append(a)
    L=[dec(n) for n in N]; x=y=h=0; pos=[]
    for i in L:
        if x+i.width>W and x: x=0; y+=h+4; h=0
        pos.append((x,y)); x+=i.width+4; h=max(h,i.height)
    out=Image.new('RGB',(max(W,max(i.width for i in L)),y+h),(10,10,14)); [out.paste(i,p) for i,p in zip(L,pos)]; out.save(sys.argv[1]); print(out.size)
