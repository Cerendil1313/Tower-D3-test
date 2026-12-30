import sys
from monstres import *
def un(n):
    f,nf=LISTE[n]; reset(); lights(); O=[]
    for k in range(nf): f(k/nf); o=bake('m%d'%k); O.append(o)
    angs=(0,90,180,270); lo=np.array([1e9,1e9]); hi=-lo
    for o in O: l,h=bornes(coords(o),angs); lo=np.minimum(lo,l); hi=np.maximum(hi,h)
    lo=lo.astype(int); hi=hi.astype(int); P=[([O[k]],Matrix.Rotation(rad(a),4,'Z')) for a in angs for k in range(nf)]
    d,me=planche_poses(P,lo,hi,RAW+'m_'+n+'.exr',7 if n in('loco','colosse') else 8,cols=nf); me.update(nf=nf); return enc(d,'m_'+n,me,86,82)
if __name__=='__main__':
    for n in(sys.argv[1].split(',') if len(sys.argv)>1 else LISTE):
        if len(sys.argv)<2 and os.path.exists(OUT+'m_'+n+'_g.webp'): continue
        t=time.time(); ko=un(n); print('OK m_'+n,round(time.time()-t),'s',ko,'Ko',META['m_'+n],flush=True)
