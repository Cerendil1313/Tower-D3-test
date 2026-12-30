import sys
from recolte3d import *
def I(rz=0,x=0,y=0,z=0): return Matrix.Translation((x,y,z))@Matrix.Rotation(rad(rz),4,'Z')
def fixe(n,f,fam='atelier',spp=16,ombre=(.9,.5),**k):
    reset(); kit.FAMC[0]=fam; lights(); m=f() or {}; o=bake(); d,me=seul(o,RAW+n+'.exr',spp,ombre=ombre); me.update({a:b for a,b in m.items()} if isinstance(m,dict) else {}); me.update(k); return enc(d,n,me)
def serie(n,fs,rots=(0,),fam='atelier',spp=10,cols=None,noms=None,par_obj=True,**k):
    """fs = liste de fonctions (une par objet) ; rots = angles rendus pour chacune"""
    reset(); kit.FAMC[0]=fam; lights(); O=[]; meta={}
    for i,f in enumerate(fs): r=f(); isinstance(r,dict) and meta.update(r); O.append(bake('o%d'%i))
    lo=np.array([1e9,1e9]); hi=-lo
    for o in O: l,h=bornes(coords(o),rots); lo=np.minimum(lo,l); hi=np.maximum(hi,h)
    P=[([o],Matrix.Rotation(rad(a),4,'Z')) for o in O for a in rots]; d,me=planche_poses(P,lo.astype(int),hi.astype(int),RAW+n+'.exr',spp,cols=cols); me.update(meta); me.update(k); noms and me.update(noms=noms); return enc(d,n,me)
L=lambda f,*a: (lambda: f(*a))
R24=[i*15 for i in range(24)]
J={}
for m in MACH:
    for n in(1,2,3): J[f'r_{m}{n}']=L(fixe,f'r_{m}{n}',L(MACH[m],n))
for n in(1,2,3): J[f'r_bras{n}']=L(lambda n=n: serie(f'r_bras{n}',[L(fleche_grue,n)],R24))
def roue_fr(f,k,n): 
    def g(i):
        with T(ry=360/k*i/n): f()
    return [L(g,i) for i in range(n)]
J['r_molette']=lambda: serie('r_molette',roue_fr(molette,4 and 4*1,6)); J['r_roue']=lambda: serie('r_roue',roue_fr(grande_roue,20,4)); J['r_pignon']=lambda: serie('r_pignon',roue_fr(petite_roue,12,4))
J['r_outils']=lambda: serie('r_outils',[trepan,marteau,grappin],noms=['trepan','marteau','grappin'])
for n in(1,2,3): J[f'r_cloche{n}']=L(lambda n=n: serie(f'r_cloche{n}',[L(cloche,n)]))
J['r_rails']=lambda: serie('r_rails',[L(tuile,t) for t in TUILES],noms=TUILES,cols=5,spp=14)
J['r_ponth']=lambda: fixe('r_ponth',L(pont,False)); J['r_pontv']=lambda: fixe('r_pontv',L(pont,True))
J['r_wagon']=lambda: serie('r_wagon',[wagon3],[0,45,90,135])
J['r_charge']=lambda: serie('r_charge',[L(charge,k,p) for k in 'fcuabv' for p in(0,1)]+[L(piece,False),L(piece,True)],noms=[k+str(p) for k in 'fcuabv' for p in(0,1)]+['piece','mun'],cols=7)
J['r_tas']=lambda: serie('r_tas',[L(tas3,k,r,h,n,3,s) for k in 'fcu' for r,h,n,s in((1.02,.62,150,1.05),(.78,.42,90,1.0),(.52,.24,46,.9))],noms=[k+str(i) for k in 'fcu' for i in(3,2,1)],cols=3)
J['r_epaves']=lambda: serie('r_epaves',[L(epave,i) for i in range(5)],[0,120],cols=5); J['r_grosse']=lambda: serie('r_grosse',[grosse_epave])
for t in 'nbvr': J[f'r_socle_{t}']=L(lambda t=t: fixe(f'r_socle_{t}',L(socle3,t),fam='phare'))
J['r_signes']=lambda: serie('r_signes',[L(signe,f,d) for f in('gun','mortar','tesla','phare') for d in 'ASI'],noms=[f+d for f in('gun','mortar','tesla','phare') for d in 'ASI'],cols=6,fam='gun')
J['r_barh']=lambda: fixe('r_barh',L(barricade3,False)); J['r_barv']=lambda: fixe('r_barv',L(barricade3,True)); J['r_lanterne']=lambda: fixe('r_lanterne',lanterne3,fam='gun',spp=24)
if __name__=='__main__':
    if sys.argv[1]=='liste': print(' '.join(J)); sys.exit()
    t=time.time(); ko=J[sys.argv[1]](); print('OK',sys.argv[1],round(time.time()-t),'s',ko,'Ko',flush=True)
