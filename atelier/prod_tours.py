import sys
from armes import *
import armes
NA=24; FORMES=[(1,None),(2,None),(3,None),(4,'A'),(5,'A'),(6,'A'),(4,'B'),(5,'B'),(6,'B')]
def nom(f,rg,v): return f'{f}{rg}{v or ""}'
def fixe(f,rg,v): return f=='tesla' or (f=='phare' and v=='B')
def tete(f,rg,v):
    reset(); kit_fam(f); lights(); m=getattr(armes,f)(rg,v); o=bake('tete'); co=coords(o); angs=[i*360/NA for i in range(NA)]; lo,hi=bornes(co,angs)
    d,me=planche_poses([([o],Matrix.Rotation(rad(a),4,'Z')) for a in angs],lo,hi,RAW+'t_'+nom(f,rg,v)+'.exr',8); me.update(z0=PONT_[rg],**m); return enc(d,'t_'+nom(f,rg,v),me)
def socle_tour(f,rg,v=None,fx=False):
    reset(); lights(); assise(rg,f); m={}
    if fx:
        with T(z=PONT_[rg],rz=0 if f=='tesla' else -72): m=getattr(armes,f)(rg,v)
    o=bake('base')
    if not fx: p=cyl(.42,.55,'fonte',z=PONT_[rg]+.36); p.visible_camera=False; p['fini']=1
    n='b_'+nom(f,rg,v if fx else None); d,me=seul(o,RAW+n+'.exr',16); me.update(z0=0,**m); return enc(d,n,me)
def kit_fam(f): import kit; kit.FAMC[0]=f
if __name__=='__main__':
    J=[]
    for f in('gun','mortar','tesla','phare'):
        for rg in range(1,7):
            if f=='tesla' or 0: continue
            J.append((socle_tour,(f,rg)))
        for rg,v in FORMES: J.append((socle_tour,(f,rg,v,True)) if fixe(f,rg,v) else (tete,(f,rg,v)))
    noms=[('t_' if fn is tete else 'b_')+nom(*a[:2],a[2] if len(a)>2 else None) for fn,a in J]
    if sys.argv[1]=='liste': print(' '.join(noms)); sys.exit()
    fn,a=J[noms.index(sys.argv[1])]; t=time.time(); ko=fn(*a); print('OK',sys.argv[1],round(time.time()-t),'s',ko,'Ko',flush=True)
