# Les créatures de la Brume : machines mortes, haillons, os, lueur violette. Face vers +X. p = phase de marche (0 à 1).
from kit import *
import kit
DEF.update({'charbon':('#17181d','#0c0c10',.15,.42,'#5b6070',.7,.5,1,5),'porcelaine':('#b9ad98','#8d8068',0,.28,'#3a2c22',.7,.9,.15,4),'drap':('#23262b','#15171b',0,.95,'#4a4a48',.5,.9,.6,3),'capote':('#434e60','#2e3644',0,.92,'#6d7480',.5,1,.6,3),'drapr':('#3a1512','#210b0a',0,.95,'#5c3a30',.5,.9,.6,3),'goudron':('#0b0a0d','#050507',.1,.12,'#26222c',.3,.2,.5,2)})
EMI.update({'oeil':('#9a5cff',14),'brumef':('#8a3dff',2.6),'four':('#ff5a14',5)})
def s2(p,k=1,o=0): return k*math.sin(2*pi*(p+o))
def membre(a,b,r1,r2,mat,seg=14):
    a=Vector(a); b=Vector(b); d=b-a; L=d.length; q=d.to_track_quat('Z','Y').to_matrix().to_4x4(); STACK.append(STACK[-1]@Matrix.Translation(a)@q); lathe([(0,-r1*.5),(r1*.7,-r1*.35),(r1,0),(r2,L),(r2*.7,L+r2*.35),(0,L+r2*.5)],mat,seg,60); STACK.pop()
def plaque(a,b,w,d,mat):
    a=Vector(a); b=Vector(b); v=b-a; L=v.length; q=v.to_track_quat('Z','Y').to_matrix().to_4x4(); STACK.append(STACK[-1]@Matrix.Translation((a+b)/2)@q); box(w,d,L,mat,b=min(w,d)*.2); STACK.pop()
def jambe(p,s,h=.55,ec=.11,amp=26,r=.055,mat='drap',pied='cuir',pl=.20,x0=0,z0=0):
    """jambe s=±1 : hanche, genou, pied ; renvoie la position du pied"""
    q=p+(0 if s>0 else .5); a=rad(s2(q,amp)); g=rad(max(0,s2(q,amp*1.5,.22))+6); L=h/2; H=Vector((x0,s*ec,z0+h)); K=H+Vector((math.sin(a)*L,0,-math.cos(a)*L)); F=K+Vector((math.sin(a-g)*L,0,-math.cos(a-g)*L)); F.z=max(F.z,z0+.03)
    membre(H,K,r*1.15,r,mat); membre(K,F,r*.95,r*.75,mat); box(pl,r*1.9,.07,pied,x=F.x+pl*.22,y=F.y,z=F.z+.0,b=.02); return H,K,F
def bras(E,p,s,amp,L=.5,r=.045,mat='drap',plie=30,main='acier',leve=0,ec=.03):
    a=rad(s2(p+(0 if s<0 else .5),amp)+leve); k=rad(plie)+max(0,a)*.4; C1=Vector(E)+Vector((math.sin(a)*L/2,s*ec,-math.cos(a)*L/2)); M_=C1+Vector((math.sin(a+k)*L/2,-s*ec*.4,-math.cos(a+k)*L/2)); membre(E,C1,r*1.2,r,mat); membre(C1,M_,r,r*.8,mat); ball(r*1.05,main,12,x=M_.x,y=M_.y,z=M_.z); return M_
def yeux(x,y,z,r=.022): [ball(r,'oeil',10,x=x,y=s*y,z=z) for s in(-1,1)]
def haillon(P,L,mat='drap',n=9,ep=.012,seed=1,ond=0):      # pans de tissu déchirés sous une ligne de points
    q=random.Random(seed)
    for (a,b) in zip(P,P[1:]):
        a=Vector(a);b=Vector(b); l=L*q.uniform(.6,1.1); d=(b-a); nrm=Vector((-d.y,d.x,0)).normalized() if d.length>1e-6 else Vector((1,0,0)); sw=nrm*(ond*q.uniform(.3,1)+q.uniform(-.03,.03)); me=bpy.data.meshes.new('h'); w=d*.06; pts=[a-w,b+w,b+w*.4+Vector((0,0,-l*.6))+sw*.6,(a+b)/2+Vector((q.uniform(-.02,.02),0,-l))+sw,a-w*.4+Vector((0,0,-l*q.uniform(.5,.85)))+sw*.7]
        me.from_pydata([tuple(v) for v in pts],[],[(0,1,2,3,4)]); o=place(me,mat); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=ep
# ---------------------------------------------------------------- l'infanterie
def automate(p):
    b=abs(s2(p,.025)); 
    for s in(-1,1): jambe(p,s,.62,.085,27,.05,'capote','cuir',.19)
    with T(z=b,ry=5):
        lathe([(.17,.50),(.19,.60),(.13,.74),(.17,.96),(.20,1.06),(.12,1.13),(0,1.14)],'capote',18,sc=(.78,1.0,1)); P=[(.16*math.cos(t),.20*math.sin(t),.60) for t in np.linspace(.5,5.8,10)]; haillon(P,.36,'capote',seed=3,ond=.05+s2(p,.03))
        torus(.155,.022,'cuir',z=.72,seg=20,n=6,sc=(.8,1.05,1)); box(.05,.06,.06,'laitonv',x=.13,z=.72,b=.01); pipe([(.12,-.16,1.04),(.16,0,.88),(.08,.18,.76)],.018,'cuir')
        for s in(-1,1): blob((.07,.09,.06),'fonte',s+2,.1,y=s*.21,z=1.06)
        with T(x=.03,z=1.24,ry=6):         # masque de porcelaine fendu, calot
            ball(.115,'porcelaine',18,sz=1.12); box(.02,.012,.13,'verren',x=.112,y=.03,z=-.01,rx=14,b=.002); [box(.03,.04,.03,'verren',x=.10,y=s*.045,z=.015,b=.004) for s in(-1,1)]; yeux(.108,.045,.015,.017); lathe([(.185,.025),(.18,.045),(.135,.06),(.128,.11),(.08,.165),(0,.18)],'peintbleu',22,x=-.015); box(.22,.022,.045,'peintbleu',x=-.015,z=.18,b=.008); cyl(.03,.02,'laitonv',ax='x',x=.115,z=.10)
        with T(x=-.20,z=.90): cyl(.022,.16,'laitonv',ax='x'); gg=p*180; [torus(.062,.017,'laiton',ax='x',x=-.09,y=.065*math.cos(rad(gg+k*180)),z=.065*math.sin(rad(gg+k*180)),seg=14,n=6) for k in(0,1)]
        A=bras((.02,.21,1.04),p,1,10,.48,.042,'capote',66); B=bras((.02,-.21,1.04),p,-1,8,.48,.042,'capote',48)
        with T(x=.24,y=.03,z=.80,rz=24,ry=-16): box(.62,.035,.06,'noyer',x=-.02,b=.01); cyl(.014,.50,'acierbleu',ax='x',x=.40,z=.02); prism([(0,-.012),(.26,-.004),(.26,.004),(0,.016)],.008,'nickel',b=.001,x=.64,rx=90); box(.16,.04,.10,'noyer',x=-.36,z=-.03,ry=-12,b=.01)
def scaph(p):
    b=abs(s2(p,.03))
    for s in(-1,1): 
        H,K,F=jambe(p,s,.66,.13,20,.10,'toile','fonte',.26); torus(.10,.018,'laitonv',x=K.x,y=K.y,z=K.z,seg=18,n=6); box(.28,.17,.10,'fonte',x=F.x+.04,y=F.y,z=.06,b=.03)
    with T(z=b):
        lathe([(.20,.58),(.26,.70),(.27,.92),(.24,1.08),(.15,1.14),(0,1.15)],'toile',22,sc=(.86,1,1)); lathe([(.29,1.00),(.30,1.05),(.22,1.15),(.17,1.17)],'cuivre',26); [rivet(.02,'laiton',x=.262*math.cos(a),y=.262*math.sin(a),z=1.09,ry=50) for a in np.linspace(0,5.9,12)]; torus(.235,.026,'cuir',z=.72,seg=24,n=6,sc=(.9,1.05,1)); [box(.08,.10,.10,'fonte',x=.22*math.cos(a),y=.25*math.sin(a),z=.70,rz=math.degrees(a),b=.02) for a in(.7,-.7,2.4,-2.4)]
        with T(z=1.32):
            ball(.205,'cuivre',30); torus(.19,.028,'laiton',z=-.15,seg=28,n=8)
            for a,e in((0,0),(78,0),(-78,0),(0,58)):
                with T(rz=a,ry=-e): cyl(.10,.05,'laiton',ax='x',x=.185,seg=20); cyl(.074,.02,'brumef',ax='x',x=.212,seg=18); [box(.012,.15,.010,'laiton',x=.228,z=k*.035,b=.002) for k in(-1,0,1)]
        box(.18,.32,.40,'cuivre',x=-.27,z=.94,b=.04); [cyl(.07,.40,'verdet',x=-.38,y=s*.09,z=.94) for s in(-1,1)]; pipe([(-.36,.09,1.15),(-.30,.24,1.34),(-.12,.18,1.36)],.030,'caout'); pipe([(-.36,-.09,1.15),(-.34,-.28,1.28),(-.10,-.19,1.32)],.030,'caout')
        for s in(-1,1): M_=bras((0,s*.27,1.02),p,s,18,.62,.075,'toile',34,'fonte'); [ball(.03,'fonte',10,x=M_.x+.06,y=M_.y+k*.035,z=M_.z-.03) for k in(-1,0,1)]
def saboteur(p):
    b=abs(s2(p,.03))
    for s in(-1,1): jambe(p,s,.58,.08,36,.045,'drap','cuir',.18)
    with T(z=b,ry=22,x=-.06):
        lathe([(.21,.42),(.15,.62),(.16,.90),(.21,1.02),(.10,1.12),(0,1.13)],'drap',18,sc=(.8,1.05,1)); P=[(.20*math.cos(t)-.03,.24*math.sin(t),.98) for t in np.linspace(.9,5.4,11)]; haillon(P,.80,'drap',seed=7,ond=-.14+s2(p,.06)); haillon([(x*.9,y*.9,z-.18) for x,y,z in P],.62,'drapr',seed=9,ond=-.10+s2(p,.05,.2))
        with T(x=.07,z=1.16,ry=-10): lathe([(.13,-.10),(.155,0),(.14,.10),(.07,.19),(0,.21)],'drap',18,ry=-14); ball(.10,'verren',14,x=.045); yeux(.135,.045,.01,.022); torus(.10,.024,'drap',ax='x',x=.085,seg=20,n=6,sc=(1.15,1,1))
        A=bras((.02,.20,.98),p,1,24,.52,.04,'drap',50,'cuir',20); B=bras((.02,-.20,.98),p,-1,20,.52,.04,'drap',30,'cuir')
        with T(x=A.x,y=A.y,z=A.z,ry=-62): cyl(.022,.62,'acier',ax='x',x=.20); prism([(0,-.10),(.10,-.13),(.17,-.07),(.09,-.045),(.09,.045),(.17,.07),(.10,.13),(0,.10)],.045,'acier',b=.008,x=.50,rx=90)
def forgeron(p):
    b=abs(s2(p,.03))
    for s in(-1,1): jambe(p,s,.64,.16,20,.095,'cuir','fonte',.25)
    with T(z=b,ry=8):
        lathe([(.22,.55),(.30,.70),(.34,.98),(.33,1.18),(.20,1.30),(0,1.32)],'fonte',24,sc=(.84,1.08,1)); cyl(.15,.06,'acier',ax='x',x=.27,z=.96); cyl(.12,.05,'four',ax='x',x=.285,z=.96); [box(.03,.024,.26,'fonte',x=.32,y=k*.05,z=.96,b=.004) for k in(-1.5,-.5,.5,1.5)]
        prism([(-.22,-.42),(.22,-.42),(.26,0),(-.26,0)],.03,'cuir',b=.006,rx=90,rz=90,x=.26,z=.74,ry=6)
        for s in(-1,1): blob((.17,.15,.13),'rouille',s+4,.08,y=s*.40,z=1.20); [rivet(.02,'acier',x=.12*math.cos(a),y=s*.40+.10*math.sin(a),z=1.31) for a in(0,2,4)]
        with T(x=.12,z=1.38): lathe([(.13,-.06),(.14,.04),(.10,.13),(0,.15)],'acier',18); box(.05,.20,.04,'verren',x=.115,z=.02,b=.006); yeux(.135,.05,.02,.018); box(.10,.16,.09,'fonte',x=.06,z=-.08,b=.02)
        [lathe([(.05,0),(.045,.24),(.06,.26),(.06,.31),(.03,.31)],'rouille',14,x=-.24,y=s*.14,z=1.22) for s in(-1,1)]
        A=bras((.02,.42,1.14),p,1,22,.72,.08,'fonte',44,'fonte',16); B=bras((.02,-.42,1.14),p,-1,18,.72,.08,'fonte',30,'fonte')
        with T(x=B.x,y=B.y,z=B.z,ry=-46): cyl(.034,.95,'bois',ax='x',x=.18); box(.20,.22,.36,'acier',x=.62,b=.03); box(.05,.24,.38,'fonte',x=.62,b=.02)
def cuirassier(p):
    b=abs(s2(p,.025))
    for s in(-1,1): 
        H,K,F=jambe(p,s,.62,.17,17,.11,'fonte','fonte',.30); plaque(K+Vector((.09,0,-.02)),F+Vector((.10,0,.06)),.03,.20,'peintgris'); ball(.10,'acier',14,x=K.x+.04,y=K.y,z=K.z)
    with T(z=b):
        lathe([(.30,.52),(.38,.62),(.42,.90),(.42,1.12),(.36,1.32),(.22,1.42),(0,1.44)],'peintgris',30,sc=(.86,1.06,1)); [torus(.42 if z<1.2 else .39,.022,'acier',z=z,seg=36,n=6,sc=(.87,1.07,1)) for z in(.68,.98,1.24)]
        for z in(.68,.98,1.24): [rivet(.022,'acier',x=.378*math.cos(a),y=.46*math.sin(a),z=z+.05,ry=80,rz=math.degrees(a)) for a in np.linspace(0,5.9,14)]
        cyl(.13,.05,'fonte',ax='x',x=.345,z=.92); [box(.02,.22,.022,'laitonv',x=.375,z=.92+k*.05,b=.004) for k in(-1.5,-.5,.5,1.5)]
        for s in(-1,1): lathe([(0,.0),(.24,.02),(.23,.10),(.14,.22),(0,.25)],'peintgris',22,y=s*.46,z=1.16,rx=-24*s); [rivet(.02,'acier',x=.19*math.cos(a),y=s*.48+.19*math.sin(a),z=1.23) for a in np.linspace(0,5.2,7)]
        with T(x=.06,z=1.50): lathe([(.17,-.08),(.18,.06),(.15,.15),(.06,.20),(0,.21)],'acier',20); box(.06,.24,.035,'verren',x=.15,z=.05,b=.004); box(.05,.20,.018,'oeil',x=.158,z=.05,b=.002); [box(.03,.012,.10,'fonte',x=.172,y=k*.035,z=-.04,b=.002) for k in range(-2,3)]
        [lathe([(.07,0),(.055,.30),(.08,.33),(.08,.38),(.04,.38)],'fonte',14,x=-.30,y=s*.16,z=1.20) for s in(-1,1)]
        A=bras((.02,.50,1.14),p,1,14,.70,.09,'fonte',30,'acier'); B=bras((.02,-.50,1.14),p,-1,12,.70,.09,'fonte',54,'acier',8)
        with T(x=B.x+.10,y=B.y-.03,z=.80,rz=-14): prism([(-.30,-.55),(.30,-.55),(.36,.10),(.26,.48),(0,.58),(-.26,.48),(-.36,.10)],.05,'peintgris',b=.01,rx=90,rz=90); [rivet(.024,'acier',x=.03,y=y,z=z,ry=90) for y in(-.26,.26) for z in(-.45,-.15,.15,.40)]; box(.03,.05,.95,'acier',x=.03,b=.008); ball(.08,'fonte',14,x=.04)
        with T(x=A.x,y=A.y,z=A.z,ry=-70): cyl(.028,.9,'acier',ax='x',x=.25); ball(.12,'fonte',16,x=.72); [lathe([(.035,0),(0,.13)],'acier',8,x=.72+.10*a,y=.10*c,z=.10*d,ry=math.degrees(math.acos(max(-1,min(1,d))))*(1 if a>=0 else -1),rx=-90*c) for a,c,d in((0,0,1),(0,0,-1),(0,1,0),(0,-1,0),(1,0,0))]
def spectre(p):
    with T(z=.18+s2(p,.05)):
        for k in range(7):
            a=k*.9+p*6.28; h=.5+.25*math.sin(k*2+p*6.28); lathe([(0,0),(.09,.10),(.07,h*.5),(0,h)],'brumef',10,x=.15*math.cos(a),y=.15*math.sin(a),z=.0,ry=8*math.cos(a),rx=-8*math.sin(a))
        lathe([(0,.0),(.17,.14),(.20,.42),(.12,.80),(0,1.15)],'brumef',18)
        P=[(.23*math.cos(t),.25*math.sin(t),.80) for t in np.linspace(.7,5.6,12)]; haillon(P,.72,'drap',seed=11,ond=-.10+s2(p,.07)); haillon([(x*1.15,y*1.15,z-.22) for x,y,z in P],.55,'drap',seed=13,ond=-.14+s2(p,.08,.3)); lathe([(.24,.74),(.20,.90),(.14,1.02),(0,1.06)],'drap',16)
        with T(x=.07,z=1.08,ry=12): ball(.125,'porcelaine',18,sz=1.2); [ball(.034,'verren',12,x=.105,y=s*.048,z=.02,sz=1.3) for s in(-1,1)]; yeux(.128,.048,.015,.014); box(.03,.05,.05,'verren',x=.115,z=-.075,b=.008); lathe([(.15,-.02),(.155,.07),(.10,.17),(0,.19)],'drap',16,x=-.03)
        for s in(-1,1): M_=bras((.04,s*.20,.86),p,s,14,.52,.028,'os',30,'os',44); [membre(M_,M_+Vector((.11,k*.035,-.05)),.012,.005,'os',6) for k in(-1,0,1)]
# ---------------------------------------------------------------- les bêtes
def corps_rat(p,k=1,seed=0,queue=True):
    d=lambda o:s2(p,1,o)
    blob((.23,.115,.11),'rouille',seed,.16,3,2.4,x=-.04,z=.20); blob((.14,.09,.085),'rouille',seed+1,.12,3,2.4,x=.18,z=.205)
    for i in range(6): x=-.22+i*.075; torus(.112-.008*abs(i-2),.013,'fonte',ax='x',x=x,z=.205,seg=18,n=5); lathe([(.022,0),(0,.075)],'acier',5,x=x,z=.305)
    with T(x=.31,z=.225,ry=12+d(0)*4): lathe([(.0,-.08),(.075,-.03),(.07,.05),(.032,.16),(0,.19)],'acier',12,ax='x'); prism([(-.02,0),(.15,-.012),(.17,-.045),(.11,-.03),(.08,-.05),(.05,-.03),(.02,-.05)],.055,'nickel',b=.003,rx=90,z=-.035); yeux(.065,.045,.045,.020); [lathe([(.042,0),(.036,.016),(0,.02)],'cuir',10,x=-.02,y=s*.055,z=.07,rx=-40*s,ry=-20) for s in(-1,1)]
    for (x,s,o) in((.17,1,0),(.17,-1,.5),(-.16,1,.5),(-.16,-1,0)):
        a=rad(d(o)*34); K=Vector((x+math.sin(a)*.09,s*.11,.11)); F=Vector((x+math.sin(a)*.17,s*.125,.02+max(0,s2(p,.05,o+.25)))); membre((x,s*.08,.18),K,.032,.02,'fonte',8); membre(K,F,.02,.014,'acier',8); box(.07,.05,.018,'fonte',x=F.x+.025,y=F.y,z=F.z,b=.004)
    if queue: pipe([(-.26,0,.20),(-.40,.05*d(0),.18),(-.54,-.06*d(.1),.10),(-.70,.07*d(.25),.07)],.013,'cuivre')
def rat(p): corps_rat(p)
def escarbille(p):
    with T(z=.02+abs(s2(p,.06))): blob((.15,.13,.13),'charbon',3,.25,3,2.2,z=.18); blob((.10,.09,.09),'four',4,.3,4,2.2,z=.19,x=.05); yeux(.14,.05,.24,.02); [membre((0,s*.08,.12),(s2(p+(.5 if s>0 else 0),.10),s*.10,.02),.03,.02,'charbon',7) for s in(-1,1)]; [membre((.02,s*.10,.20),(.12+s2(p+(0 if s>0 else .5),.05),s*.18,.16),.026,.016,'charbon',7) for s in(-1,1)]
def vespere(p):
    f=s2(p,1); blob((.20,.09,.09),'fonte',2,.14,3,2.4); [torus(.092,.012,'laitonv',ax='x',x=x,seg=16,n=5) for x in(-.10,0,.09)]
    with T(x=.22,z=.04,ry=10): ball(.075,'acier',14); yeux(.06,.035,.02,.018); [lathe([(.03,0),(.022,.07),(0,.13)],'cuir',8,x=-.02,y=s*.045,z=.05,rx=-22*s) for s in(-1,1)]; prism([(0,0),(.09,-.01),(.07,-.03),(.02,-.03)],.05,'nickel',b=.002,rx=90,x=.04,z=-.03); 
    for s in(-1,1):
        up=rad(22+38*f); out=rad(8+30*s2(p,1,-.18)); S=Vector((.06,s*.07,.03)); E=S+Vector((.05,s*.34*math.cos(up),.34*math.sin(up))); W_=E+Vector((-.03,s*.42*math.cos(out),.42*math.sin(out))); membre(S,E,.018,.013,'laitonv',8); membre(E,W_,.013,.008,'laitonv',8)
        D=[S+Vector((-.22,s*.03,-.02))]+[E+Vector((-.34+.05*k,s*(.02+.13*k),-.06+(W_.z-E.z)*.33*k)) for k in range(3)]; [membre(E,q,.009,.005,'acier',6) for q in D[1:]]
        me=bpy.data.meshes.new('a'); V_=[S,E,W_]+D; me.from_pydata([tuple(v) for v in V_],[],[(0,1,4,3) if s>0 else (0,3,4,1),(1,5,4) if s>0 else (1,4,5),(1,6,5) if s>0 else (1,5,6),(1,2,6) if s>0 else (1,6,2)]); o=place(me,'bache'); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.008
def taupe(p):
    r=p*360
    with T(z=.02+abs(s2(p,.02))):
        blob((.46,.27,.24),'cuir',2,.10,2.6,2.4,x=-.10,z=.30)
        for i in range(5): x=-.42+i*.15; q=.275-.05*abs(i-2.3)*.6; tube(q+.02,q-.02,.12,'peintgris',ax='x',x=x,z=.31,seg=26,sc=(.95,1.06,1)); [rivet(.018,'acier',x=x,y=(q+.02)*math.sin(a)*1.05,z=.31+(q+.02)*math.cos(a)*.95,rx=-math.degrees(a)) for a in(-1,-.5,0,.5,1)]
        with T(x=.36,z=.30,rx=r):      # la vrille
            lathe([(.20,-.06),(.21,0),(.17,.10),(.03,.56),(0,.60)],'acier',22,ax='x'); n=60; pipe([((.02+.54*i/n),(.205-.18*i/n)*math.cos(i*.42),(.205-.18*i/n)*math.sin(i*.42)) for i in range(n+1)],.022,'nickel',raw=True,seg=3)
        torus(.215,.034,'laitonv',ax='x',x=.31,z=.30,seg=28,n=8); yeux(.22,.17,.47,.024)
        for (x,s,o) in((.12,1,0),(.12,-1,.5),(-.34,1,.5),(-.34,-1,0)):
            a=s2(p,.12,o); F=Vector((x+a+.06,s*.36,.05+max(0,s2(p,.07,o+.25)))); membre((x,s*.22,.22),F,.07,.05,'cuir',10); [membre(F,F+Vector((.13,k*.045,-.02)),.018,.004,'os',6) for k in(-1,0,1)]
        lathe([(.045,0),(.04,.16),(.055,.18),(.055,.22),(.02,.22)],'rouille',12,x=-.44,z=.48)
def araignee(p):
    with T(z=.02+abs(s2(p,.02))):
        ball(.24,'laitonv',26,x=-.16,z=.50,sz=.82); 
        with T(x=-.20,z=.66,ry=-20): cyl(.20,.05,'laiton'); cyl(.175,.02,'email',z=.025); [box(.035,.010,.006,'verren',x=.145*math.cos(k*pi/6),y=.145*math.sin(k*pi/6),z=.037,rz=k*30,b=.001) for k in range(12)]; box(.13,.014,.008,'verren',x=.05,z=.042,rz=0,b=.001); box(.10,.016,.008,'verren',x=.03*math.cos(p*6.28),y=.03*math.sin(p*6.28),z=.046,rz=p*360,b=.001)
        ball(.135,'fonte',20,x=.14,z=.46); torus(.13,.02,'laiton',ax='x',x=.05,z=.47,seg=22,n=6); yeux(.255,.04,.50,.022); yeux(.235,.085,.47,.014); ball(.07,'brumef',14,x=-.02,z=.38); [membre((.22,s*.05,.40),(.32,s*.03,.28),.022,.006,'nickel',8) for s in(-1,1)]
        for i,(a,o) in enumerate(((32,0),(68,.5),(108,.0),(146,.5))):
            for s in(-1,1):
                q=o if s>0 else o+.5; w=s2(p,11,q); l=max(0,s2(p,.09,q+.25)); an=rad(a+w); cx,sy=math.cos(an),s*math.sin(an); B=Vector((.10*cx,.12*s,.46)); K=B+Vector((.36*cx,.34*sy,.25)); F=K+Vector((.30*cx,.28*sy,-.71+l+.02)); membre(B,K,.026,.018,'laiton',8); ball(.034,'fonte',10,x=K.x,y=K.y,z=K.z); membre(K,F,.018,.006,'acierbleu',8)
def golem(p):
    b=abs(s2(p,.03)); q=random.Random(5)
    for s in(-1,1): 
        H,K,F=jambe(p,s,.58,.17,20,.05,'charbon','charbon',.12); [blob((.13,.12,.14),'charbon',q.randrange(9),.3,2.6,2.0,x=v.x,y=v.y,z=v.z) for v in((H+K)/2,(K+F)/2+Vector((0,0,.04)),F+Vector((.05,0,.06)))]
    with T(z=b,ry=9):
        blob((.27,.33,.30),'charbon',1,.26,2.4,2.0,z=.90); blob((.19,.24,.20),'four',2,.3,3,2.0,x=.10,z=.86); [blob((q.uniform(.09,.16),)*3,'charbon',q.randrange(9),.32,2.8,2.0,x=.24*math.cos(a)*q.uniform(.9,1.15),y=.33*math.sin(a),z=.80+q.uniform(-.1,.36)) for a in np.linspace(.62,5.7,13)]; blob((.34,.42,.17),'charbon',4,.3,2.4,2.0,x=-.05,z=1.18)
        with T(x=.17,z=1.36): blob((.14,.14,.13),'charbon',6,.26,2.6,2.0); yeux(.125,.05,.02,.022); box(.05,.13,.03,'four',x=.105,z=-.055,b=.004)
        for s in(-1,1):
            M_=bras((0,s*.42,1.14),p,s,24,.76,.05,'charbon',34,'charbon'); E=Vector((0,s*.42,1.14)); [blob((r_,r_,r_*1.1),'charbon',q.randrange(9),.3,2.6,2.0,x=E.x+(M_.x-E.x)*t,y=E.y+(M_.y-E.y)*t,z=E.z+(M_.z-E.z)*t) for t,r_ in((.05,.17),(.45,.12),(.98,.16))]
def goudron(p):
    a=s2(p,.05); q=random.Random(3); blob((.50+a,.44-a*.6,.30+a*.5),'goudron',1,.20,1.7,2.2,z=.24); blob((.30-a,.30,.30-a*.6),'goudron',2,.24,2,2.2,x=.08+a*.5,z=.52); 
    for i in range(12): t=i*2.4; r=.40+q.uniform(-.05,.1); ball(q.uniform(.05,.11),'goudron',14,x=r*math.cos(t),y=r*.88*math.sin(t),z=q.uniform(.06,.3),sz=.8)
    for i in range(5): g=(p+i*.2)%1; ball(.03+.05*g,'goudron',12,x=.24*math.cos(i*2.2),y=.24*math.sin(i*2.2),z=.62+.05*g)
    with T(x=.28,z=.60,ry=18): ball(.11,'os',16,sz=1.1); [ball(.032,'verren',10,x=.09,y=s*.042,z=.01) for s in(-1,1)]; yeux(.108,.042,.01,.014); box(.05,.07,.04,'os',x=.06,z=-.10,b=.008)
    with T(x=-.20,y=.22,z=.42,rx=-38,ry=22): cyl(.13,.30,'rouille'); [torus(.132,.012,'fonte',z=z,seg=22,n=5) for z in(-.12,0,.12)]
    membre((-.10,-.30,.36),(.02,-.46,.56),.035,.02,'os',8); [membre((.02,-.46,.56),(.06+k*.03,-.50-.02*k,.68),.012,.006,'os',6) for k in(-1,0,1)]
def egoutier(p):
    for i in range(6):
        a=i*60+10
        with T(rz=a): 
            with T(x=.42,rz=(-a+q_(i)) if 0 else 0): corps_rat(p+i*.17,seed=i,queue=False)
            pipe([(.16,0,.18),(.08,.05,.26),(0,0,.30)],.022,'cuivre')
    blob((.20,.20,.14),'rouille',3,.3,3,2.2,z=.30); 
    for i in range(7): torus(.13,.02,'cuivre',z=.36,rx=i*26,ry=i*40,seg=18,n=6)
    with T(z=.52+s2(p,.02)): blob((.16,.12,.11),'fonte',4,.16,3,2.4,x=.0); lathe([(0,-.05),(.08,0),(.05,.12),(0,.18)],'acier',12,ax='x',x=.12); yeux(.17,.05,.05,.024); torus(.12,.018,'laitonv',z=.11,seg=24,n=6); [lathe([(.022,0),(0,.13)],'laitonv',6,x=.12*math.cos(k*pi/4),y=.12*math.sin(k*pi/4),z=.11) for k in range(8)]
# ---------------------------------------------------------------- les deux monstres
def loco(p):
    r=p*360
    for s in(-1,1):
        for x,q in((-1.15,.36),(-.42,.36),(.31,.36)):
            with T(x=x,y=s*.52,z=q): tube(q,q*.80,.09,'fonte',ax='y',seg=36); cyl(q*.22,.14,'fonte',ax='y'); [box(q*1.62,.05,.05,'fonte',ry=r+k*45,b=.006) for k in range(4)]; box(.18,.06,q*.5,'fonte',x=q*.60*math.cos(rad(-r+180)),z=q*.60*math.sin(rad(-r+180)),ry=r,b=.02)
        with T(x=1.15,y=s*.46,z=.20): tube(.20,.15,.08,'fonte',ax='y',seg=24); [box(.32,.04,.035,'fonte',ry=r*1.8+k*60,b=.004) for k in range(3)]
        cx,cz=.20*math.cos(rad(-r)),.20*math.sin(rad(-r)); box(1.55,.05,.07,'acier',x=-.42+cx,y=s*.61,z=.36+cz,b=.01); cyl(.17,.44,'peintgris',ax='x',x=1.02,y=s*.56,z=.50); cyl(.05,.5,'acier',ax='x',x=.66+cx*.5,y=s*.60,z=.46)
    box(3.0,.80,.12,'fonte',x=-.10,z=.56,b=.02); lathe([(0,-1.0),(.44,-1.0),(.46,-.97),(.46,1.34),(.48,1.36),(.48,1.62),(.40,1.68),(0,1.70)],'fonte',40,ax='x',x=-.20,z=1.02); [torus(.475,.024,'laitonv',ax='x',x=x,z=1.02,seg=44,n=6) for x in(-.75,-.25,.25,.75,1.12)]
    for i in range(16): rivet(.022,'acier',x=1.44,y=.44*math.cos(i*pi/8),z=1.02+.44*math.sin(i*pi/8),ry=90)
    # la face : porte de chaudière en mâchoire, phare violet
    with T(x=1.52,z=1.02): cyl(.34,.05,'fonte',ax='x'); torus(.34,.03,'laitonv',ax='x',seg=40,n=8); [prism([(-.030,0),(.030,0),(0,.13)],.03,'os',b=.003,rx=90,rz=90,x=.05,y=(k-3)*.072,z=-.16+.0*k) for k in range(7)]; [prism([(-.030,0),(.030,0),(0,-.12)][::-1],.03,'os',b=.003,rx=90,rz=90,x=.05,y=(k-3)*.072,z=.02) for k in range(7)]; box(.03,.50,.14,'brumef',x=.03,z=-.07,b=.004); [ball(.075,'fonte',18,x=.04,y=s*.16,z=.15) for s in(-1,1)]; yeux(.10,.16,.15,.046)
    prism([(0,-.52),(.42,0),(0,.52),(-.08,.52),(-.08,-.52)],.10,'fonte',b=.02,x=1.50,z=.24); [membre((1.44,(k-4)*.115,.30),(1.62+.26*(1-abs(k-4)/4.2),(k-4)*.12,.05),.026,.014,'acier',8) for k in range(9)]
    lathe([(.17,0),(.14,.06),(.13,.36),(.20,.46),(.22,.50),(.15,.50),(.12,.3)],'fonte',26,x=1.02,z=1.44); lathe([(.16,0),(.18,.10),(.12,.22),(0,.25)],'laitonv',26,x=.35,z=1.44); lathe([(.14,0),(.15,.12),(.10,.2),(0,.22)],'fonte',22,x=-.25,z=1.44); [prism(ogive_(.10,.30),.03,'fonte',b=.004,rx=90,x=x,z=1.45) for x in(.70,.02,-.55)]
    box(.95,1.04,.62,'fonte',x=-1.36,z=.98,b=.03); [box(.36,.03,.30,'brumef',x=-1.36,y=s*.525,z=1.12,b=.004) for s in(-1,1)]; [box(.04,.05,.34,'fonte',x=-1.36,y=s*.53,z=1.12,b=.004) for s in(-1,1)]; [box(.03,.24,.26,'brumef',x=-.885,y=s*.36,z=1.36,b=.004) for s in(-1,1)]
    box(1.10,1.16,.07,'fonte',x=-1.38,z=1.56,b=.02); [box(1.0,.50,.05,'fonte',x=-1.38,y=s*.28,z=1.66,rx=-24*s,b=.012) for s in(-1,1)]; [lathe([(.03,0),(.02,.12),(0,.24)],'fonte',8,x=-1.38+k*.22,z=1.74) for k in(-2,-1,0,1,2)]
    for s in(-1,1): chain((1.2,s*.44,.86),(-.8,s*.50,.86),.034,'acier',.16)
def ogive_(w,h):
    P=[(-w/2,0),(w/2,0),(w/2,h*.55)]; P+=[(w/2*(1-t)**.7 if t<1 else 0,h*.55+h*.45*t) for t in(.4,.75)]; return P+[(0,h)]+[(-x,y) for x,y in P[-1:1:-1]]
def colosse(p):
    b=abs(s2(p,.05))
    for s in(-1,1):
        H,K,F=jambe(p,s,1.20,.36,18,.17,'fonte','fonte',.62); plaque(K+Vector((.16,0,-.02)),F+Vector((.18,0,.12)),.05,.34,'rouille'); ball(.21,'acier',20,x=K.x+.04,y=K.y,z=K.z); box(.66,.42,.20,'fonte',x=F.x+.12,y=F.y,z=max(.10,F.z+.06),b=.05); [box(.14,.09,.12,'acier',x=F.x+.50,y=F.y+k*.13,z=max(.08,F.z+.04),b=.02) for k in(-1,0,1)]; membre(H+Vector((-.1,0,0)),K+Vector((-.14,0,.1)),.05,.05,'nickel',10)
    with T(z=b,ry=6):
        lathe([(.40,1.12),(.50,1.24),(.62,1.60),(.70,2.02),(.66,2.36),(.42,2.58),(0,2.62)],'fonte',36,sc=(.84,1.08,1)); [torus(r,.035,'rouille',z=z,seg=44,n=8,sc=(.85,1.09,1)) for z,r in((1.30,.56),(2.12,.71))]
        # le fourneau ouvert, grille en ogives
        cyl(.34,.10,'acier',ax='x',x=.50,z=1.72); cyl(.29,.06,'four',ax='x',x=.535,z=1.72); torus(.33,.045,'rouille',ax='x',x=.56,z=1.72,seg=40,n=8); [box(.05,.035,.60,'fonte',x=.58,y=k*.115,z=1.72,b=.008) for k in(-2,-1,0,1,2)]
        for i in range(18): a=i*pi/9; rivet(.032,'acier',x=.62*math.cos(a)*.86,y=.72*math.sin(a),z=2.02,ry=80,rz=math.degrees(a))
        with T(x=.24,z=2.60): lathe([(.23,-.16),(.25,.04),(.20,.20),(.10,.30),(0,.32)],'acier',24); box(.10,.34,.06,'verren',x=.20,z=.04,b=.01); box(.06,.28,.032,'oeil',x=.225,z=.04,b=.004); [box(.05,.022,.17,'fonte',x=.235,y=k*.06,z=-.10,b=.004) for k in range(-2,3)]; [lathe([(.05,0),(.035,.16),(0,.34)],'fonte',10,x=-.02,y=s*.18,z=.16,rx=-26*s) for s in(-1,1)]
        for s in(-1,1):
            blob((.36,.30,.26),'fonte',s+5,.06,2,2.6,y=s*.84,z=2.30); [rivet(.034,'acier',x=.26*math.cos(a),y=s*.84+.22*math.sin(a),z=2.50) for a in np.linspace(0,5.2,7)]
            with T(x=-.34,y=s*.36,z=2.30,ry=-10): lathe([(.15,0),(.125,.50),(.17,.54),(.17,.64),(.10,.64),(.09,.5)],'rouille',20); torus(.155,.02,'acier',z=.30,seg=24,n=6)
            with T(x=-.10,y=s*.98,z=2.48): box(.12,.12,.26,'granit',z=.13,b=.02); lathe([(.10,.26),(.012,.62),(0,.62)],'granit',4,20,rz=45)
            M_=bras((.04,s*.90,2.18),p,s,16,1.55,.16,'fonte',26,'fonte'); E=Vector((.04,s*.90,2.18)); C_=E.lerp(M_,.5); ball(.20,'acier',18,x=C_.x-.05,y=C_.y,z=C_.z)
            with T(x=M_.x,y=M_.y,z=M_.z-.08): blob((.24,.22,.22),'fonte',s+7,.08,2,2.8); [box(.15,.10,.20,'acier',x=.12,y=k*.12,z=-.17,b=.03,ry=-14) for k in(-1,0,1)]
        chain((.44,-.60,2.10),(.44,.60,2.10),.06,'acier',.34); chain((-.50,.50,1.9),(-.55,.60,.9),.05,'acier',0)
LISTE={'rat':(rat,8),'automate':(automate,8),'scaph':(scaph,8),'vespere':(vespere,8),'goudron':(goudron,8),'taupe':(taupe,8),'spectre':(spectre,8),'loco':(loco,4),'araignee':(araignee,8),'golem':(golem,8),'saboteur':(saboteur,8),'forgeron':(forgeron,8),'egoutier':(egoutier,8),'cuirassier':(cuirassier,8),'colosse':(colosse,8),'escarbille':(escarbille,6)}
