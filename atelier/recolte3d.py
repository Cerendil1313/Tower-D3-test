# La récolte : bois et tôle au niveau 1, acier et laiton au niveau 2, fonte ouvragée, laiton et verre au niveau 3. Bloc de 2,5 × 2,5.
from armes import *
import kit
DEF.update({'brique':('#4b2b23','#2f1a16',0,.85,'#6b4c40',.4,1,1.0,3.4),'ardoise':('#262a33','#191c23',0,.45,'#4a4e58',.5,.8,.5,3),'charbon':('#17181d','#0c0c10',.15,.42,'#5b6070',.7,.5,1,5),'minerai':('#8a4526','#2f5c4c',.35,.55,'#d08a5c',.7,.7,.9,4),'lingot':('#8fa7b8','#5f7382',1,.32,'#d8e6ee',.5,.4,.1,3),'lingotb':('#a87a30','#6d4a1c',1,.32,'#f0cc80',.5,.5,.1,3)})
EMI['four']=('#ff7a1e',4); EMI['brumef']=('#8a3dff',2.0); EMI['lueur']=('#ff9d45',.75)
def dalle(mat='bois',w=2.3):
    if mat=='bois':
        for i in range(9): box(w,w/9*.93,.07,'bois',b=.01,y=-w/2+w/9*(i+.5),z=.045,x=R.uniform(-.03,.03))
        for x in(-w*.42,w*.42): box(.12,w,.06,'bois',x=x,z=.02,b=.01)
    elif mat=='pave':
        for i in range(8):
            for j in range(8): box(w/8*.94,w/8*.94,.12,'granit',b=.02,x=-w/2+w/8*(i+.5),y=-w/2+w/8*(j+.5),z=.05+R.uniform(-.01,.01))
    else:
        box(w,w,.10,'peintgris',z=.05,b=.02); [rivet(.022,'acier',x=x*w*.47,y=y*w*.47,z=.10) for x in np.linspace(-1,1,9) for y in(-1,1)]; [rivet(.022,'acier',x=x*w*.47,y=y*w*.47,z=.10) for y in np.linspace(-1,1,9) for x in(-1,1)]
def cheminee(x,y,z,h,r,mat='brique',cou='fonte'): 
    with T(x=x,y=y,z=z): lathe([(r*1.15,0),(r,.06),(r*.82,h-.10),(r*1.05,h-.07),(r*1.05,h),(r*.7,h),(r*.6,h*.6)],mat,20); torus(r*.92,.018,cou,z=h*.5,seg=24,n=6)
def toit(sx,sy,h,z,mat,y=0,x=0,faite='acier'):         # toit à deux pans, faîte selon X
    for s in(-1,1):
        L=math.hypot(sy/2,h); box(sx,L+.06,.05,mat,x=x,y=y+s*sy/4,z=z+h/2,rx=-s*math.degrees(math.atan2(h,sy/2)),b=.01); [box(.03,L,.03,'fonte',x=x+q*sx*.5,y=y+s*sy/4,z=z+h/2+.03,rx=-s*math.degrees(math.atan2(h,sy/2)),b=.004) for q in np.linspace(-.96,.96,6)]
    cyl(.035,sx+.06,faite,ax='x',x=x,y=y,z=z+h+.03); [prism([(y-sy/2+.03,z),(y+sy/2-.03,z),(y,z+h-.02)],.04,'bois' if mat=='rouille' else 'fonte',b=0,rx=90,rz=90,x=x+q*(sx/2-.06)) for q in(-1,1)]
def murs(sx,sy,h,mat,z=0,x=0,y=0): box(sx,sy,h,mat,x=x,y=y,z=z+h/2,b=.02)
def fenetre_og(x,y,z,w=.18,h=.34,face='y',mat='fonte',vit='vitrail'):
    rz={'y':0,'x':90}[face]; s=-1 if face=='y' else 1
    with T(x=x,y=y,z=z,rz=rz): prism(ogive(w,h,6),.03,vit,b=0,rx=90); prism([(-w*.75,-.04),(w*.75,-.04),(w*.75,h*.75),(0,h*1.22),(-w*.75,h*.75)],.05,mat,b=.006,rx=90,y=-.005,holes=[ogive(w,h,6)]); box(.014,.05,h*.9,mat,z=h*.45,b=.002)
def depot(n):
    dalle('bois' if n==1 else 'pave')
    if n==1:
        for x in(-.95,.95):
            for y in(-.10,1.0): cyl(.05,.95 if y>0 else .78,'bois',x=x,y=y,z=.5)
        box(2.1,.05,.72,'bois',y=1.0,z=.46); [box(.05,1.05,.72,'bois',x=s*.98,y=.48,z=.46) for s in(-1,1)]; o=box(2.25,1.38,.03,'bache',y=.45,z=1.02,rx=8,b=.008); [box(.04,1.4,.04,'bois',x=x,y=.45,z=1.05,rx=8,b=.008) for x in(-1.05,-.35,.35,1.05)]
        caisse(.5,.4,.36,'',x=-.62,y=.55,z=.27); caisse(.42,.36,.3,'',x=-.10,y=.62,z=.24,rz=12); caisse(.4,.34,.28,'',x=-.60,y=.58,z=.60,rz=-8); [cyl(.15,.42,'rouille',x=.45+.32*i,y=.62,z=.29) for i in(0,1)]; petite_lampe(-90,.02,.80)
    else:
        m='brique' if n==2 else 'granit'; murs(2.15,1.15,.80,m,.08,0,.52); [box(.10,.10,.86,'granit' if n==2 else 'fonte',x=x,y=-.06,z=.50,b=.015) for x in(-1.05,-.36,.36,1.05)]
        for x in(-.70,.0,.70):
            if n==2: box(.50,.04,.56,'bois',x=x,y=-.07,z=.38,b=.01); box(.54,.05,.05,'acier',x=x,y=-.08,z=.52,b=.006); box(.54,.05,.05,'acier',x=x,y=-.08,z=.24,b=.006)
            else: fenetre_og(x,-.07,.14,.40,.62)
        toit(2.3,1.35,.42,.88,'rouille' if n==2 else 'ardoise',y=.52)
        if n==3:
            for x in(-.6,0,.6): box(.34,.50,.05,'vitrail',x=x,y=.20,z=1.12,rx=32,b=.004)
            with T(y=.52,z=1.30): lanternon(.22,.30,()); fleche(.52,.21,.33); 
            for s in(-1,1): 
                with T(x=s*1.08,y=-.06,z=.90): pinacle(.6,.06)
        else: cyl(.10,.3,'acier',x=.7,y=.52,z=1.40); lathe([(.16,0),(.02,.12),(0,.12)],'acier',16,x=.7,y=.52,z=1.55)
    box(2.2,.36,.14,'bois' if n==1 else 'granit',y=-.42,z=.15,b=.02); [cyl(.05,.16,'fonte',x=x,y=-.62,z=.16) for x in(-1.0,-.35,.35,1.0)]
def ext(n):
    dalle('bois' if n==1 else 'acier',2.2 if n==1 else 2.1); H=1.75+.15*n; m={1:'bois',2:'peintgris',3:'fonte'}[n]; cx,cy=-.25,.15
    P=[(.62,.52),(-.62,.52),(-.62,-.52),(.62,-.52)]
    for (x,y) in P: pipe([(cx+x,cy+y,.08),(cx+x*.22,cy+y*.22,H)],.05 if n==1 else .04,m,raw=True)
    for k in(.22,.48,.72):
        q=1-.78*k; z=.08+(H-.08)*k; Q=[(cx+x*q,cy+y*q,z) for x,y in P]; [pipe([Q[i],Q[(i+1)%4]],.028 if n==1 else .022,m,raw=True) for i in range(4)]
    for i in range(4):
        for k0,k1 in((.02,.22),(.22,.48),(.48,.72)):
            a=P[i];b=P[(i+1)%4]; f=lambda p,k:(cx+p[0]*(1-.78*k),cy+p[1]*(1-.78*k),.08+(H-.08)*k); pipe([f(a,k0),f(b,k1)],.016,m if n>1 else 'bois',raw=True); n>1 and pipe([f(b,k0),f(a,k1)],.016,m,raw=True)
    box(.42,.36,.06,m,x=cx,y=cy,z=H+.02,b=.012); cyl(.20,.10,'fonte',x=cx,y=cy,z=.14); tube(.26,.18,.16,'acier' if n>1 else 'granit',x=cx,y=cy,z=.16)
    # machine à vapeur
    if n==1: box(.55,.40,.28,'bois',x=.72,y=.62,z=.22); cyl(.14,.50,'bois',ax='y',x=.72,y=.62,z=.48); [cyl(.20,.04,'bois',ax='y',x=.72,y=.62+s*.27,z=.48) for s in(-1,1)]; pipe([(.72,.62,.62),(cx+.05,cy,H+.02)],.014,'bois',raw=True)
    else:
        with T(x=.66,y=.60): cyl(.22,.72,'peintgris' if n==2 else 'laitonv',ax='x',z=.36); [torus(.225,.018,'laiton',ax='x',x=x,z=.36,seg=28,n=6) for x in(-.24,0,.24)]; cyl(.10,.03,'braise',ax='x',x=-.37,z=.33); cheminee(.22,0,.52,.55,.07,'fonte','laiton'); box(.66,.34,.10,'fonte',z=.12)
        pipe([(.5,.60,.58),(.2,.5,.8),(cx+.1,cy+.1,.9)],.03,'cuivre')
    # goulotte vers l'avant
    with T(x=.42,y=-.52,z=.30,rx=24): box(.42,.80,.03,'bois' if n==1 else 'acier',b=.006); [box(.03,.80,.14,'bois' if n==1 else 'acier',x=s*.21,z=.07,b=.006) for s in(-1,1)]
    if n==3:
        with T(x=cx,y=cy,z=H+.04): fleche(.55,.16)
        for (x,y) in P: ball(.06,'bronze',14,x=cx+x,y=cy+y,z=.16)
        for a in range(4): 
            with T(x=cx,y=cy,z=.08+(H-.08)*.30,rz=a*90): prism(ogive(.42,.46,8),.02,'vitrail',b=0,rx=90,rz=90,x=.40-.02,ry=-14)
    petite_lampe(200,1.0,.10,'laitonv')
def molette():        # la grande poulie du chevalement : tourne
    tube(.24,.19,.06,'fonte',ax='y',seg=40); cyl(.05,.10,'laiton',ax='y'); [box(.40,.03,.03,'fonte',ry=k*45,b=.004) for k in range(4)]
def trepan(): cyl(.045,1.15,'acier',z=.62); lathe([(0,0),(.05,.03),(.11,.14),(.10,.26),(.05,.32)],'acierbleu',16); [torus(.055,.014,'laiton',z=z,seg=16,n=6) for z in(.55,.95)]
def glan(n):
    dalle({1:'bois',2:'acier',3:'pave'}[n],2.2)
    if n==1: [pipe([(.75*math.cos(a),.75*math.sin(a),.08),(.12*math.cos(a),.12*math.sin(a),.62)],.05,'bois',raw=True) for a in(.8,2.36,3.93,5.5)]; cyl(.14,.62,'bois',z=.38); cyl(.20,.08,'rouille',z=.70)
    else:
        lathe([(.78,.10),(.80,.14),(.72,.20),(.50,.24),(.42,.40),(.38,.58),(.44,.64),(.46,.70),(0,.70)],'peintgris' if n==2 else 'fonte',44); [rivet(.02,'acier',x=.72*math.cos(a),y=.72*math.sin(a),z=.18) for a in np.linspace(0,6,18)]; torus(.45,.03,'laiton',z=.68,seg=44,n=8)
        if n==3: 
            for i,c in ring(8,.44,.24): 
                with c: prism(ogive(.17,.28,6),.02,'vitrail',b=0,rx=90,rz=90,x=-.03)
            for i,c in ring(4,.98,.10,a0=45):
                with c: pinacle(.62,.07)
    with T(x=.72,y=-.74,z=.08): [box(.62,.04,.30,'bois' if n==1 else 'acier',y=s*.27,z=.16,b=.008) for s in(-1,1)]; [box(.04,.54,.30,'bois' if n==1 else 'acier',x=s*.30,z=.16,b=.008) for s in(-1,1)]
def fleche_grue(n):            # bras de grue : pivot au centre, vers +X
    m={1:'bois',2:'peintbleu',3:'laitonv'}[n]
    cyl(.30,.10,'fonte',z=.05); box(.46,.40,.34,'bois' if n==1 else 'peintgris' if n==2 else 'fonte',x=-.24,z=.28,b=.03); cyl(.15,.34,'fonte',ax='y',x=-.30,z=.50); [torus(.15,.014,'laiton',ax='y',x=-.30,y=y,z=.50,seg=20,n=6) for y in(-.10,0,.10)]
    for s in(-1,1): pipe([(.05,s*.13,.14),(1.42,s*.04,1.06)],.032,m,raw=True)
    for k in range(6): t=k/6; a=Vector((.05+1.37*t,.13-.09*t,.14+.92*t)); b=Vector((.05+1.37*(t+.16),-(.13-.09*(t+.16)),.14+.92*(t+.16))); pipe([a,b],.014,m,raw=True); pipe([(a.x,-a.y,a.z),(b.x,-b.y,b.z)],.014,m,raw=True)
    pipe([(-.30,0,.62),(-.10,0,1.02),(1.40,0,1.08)],.012,'caout',rf=.05); [pipe([(-.18,s*.12,.44),(-.08,0,1.04)],.026,'fonte',raw=True) for s in(-1,1)]; cyl(.09,.10,'laiton',ax='y',x=1.44,z=1.05); 
    if n==3: box(.24,.02,.20,'vitrail',x=-.24,y=-.21,z=.32,b=.002)
    return dict(bout=(1.44,1.0))
def grappin():
    cyl(.045,.10,'laiton',z=.36); ball(.07,'fonte',14,z=.30)
    for a in range(4):
        with T(rz=a*90+20): pipe([(.03,0,.28),(.17,0,.20),(.18,0,.06),(.05,0,-.04)],.022,'acier',rf=.06); 
def forge3(n):
    dalle({1:'pave',2:'acier',3:'pave'}[n]); 
    if n==1:
        box(1.0,.80,.62,'brique',x=-.30,y=.40,z=.38,b=.02); box(.46,.06,.30,'braise',x=-.30,y=.01,z=.30,b=0); box(.62,.10,.08,'granit',x=-.30,y=-.02,z=.50,b=.01); cheminee(-.55,.55,.68,.85,.19); box(1.5,1.3,.03,'rouille',x=-.05,y=.35,z=1.16,rx=7,b=.006); [cyl(.04,1.05,'bois',x=x,y=y,z=.6) for x in(-.95,.75) for y in(-.25,.95)]
        box(.30,.16,.30,'bois',x=.62,y=-.38,z=.25); prism([(-.24,.0),(.16,0),(.16,.12),(.08,.14),(-.14,.14),(-.30,.10)],.14,'acier',b=.012,rx=90,x=.62,y=-.38,z=.40); lathe([(.30,0),(.26,.10),(.06,.44),(0,.44)],'cuir',24,x=.55,y=.52,z=.10,rx=0)
    else:
        k=1 if n==2 else 1.12; 
        with T(x=-.30,y=.32,z=.10): lathe([(.62*k,0),(.64*k,.10),(.50*k,.36),(.46*k,.92),(.52*k,1.02),(.34*k,1.20),(.32*k,1.34),(.20,1.34),(.18,1.1)],'peintgris' if n==2 else 'fonte',40); [torus(r*k,.026,'acier' if n==2 else 'laiton',z=z,seg=44,n=8) for z,r in((.12,.64),(.40,.50),(.70,.475),(.98,.52))]; [rivet(.02,'acier',x=.47*k*math.cos(a),y=.47*k*math.sin(a),z=.84,ry=90,rz=math.degrees(a)) for a in np.linspace(0,6,14)]
        with T(x=-.30,y=.32): prism(ogive(.42,.40,8),.10,'braise',b=0,rx=90,y=-.56*k,z=.12); prism([(-.30,0),(.30,0),(.30,.34),(0,.56),(-.30,.34)],.12,'fonte',b=.012,rx=90,y=-.55*k,z=.10,holes=[ogive(.42,.40,8)])
        [cheminee(x,y,.10,1.55+.2*(n==3),.12,'fonte' if n==3 else 'brique','laiton') for x,y in((.42,.80),(.76,.72))][:n]; pipe([(-.1,.5,1.35),(.1,.7,1.50),(.42,.80,1.2)],.07,'rouille' if n==2 else 'cuivre'); pipe([(.2,.3,.45),(.55,.35,.50),(.76,.60,.6)],.05,'cuivre')
        box(.60,.34,.16,'fonte',x=.60,y=-.45,z=.18,b=.02); [cyl(.045,1.0,'acier' if n==2 else 'bronze',x=.60+s*.24,y=-.40,z=.62) for s in(-1,1)]; box(.66,.22,.16,'peintgris' if n==2 else 'fonte',x=.60,y=-.40,z=1.16,b=.02); cyl(.10,.26,'laitonv',x=.60,y=-.40,z=1.34)
        if n==3: 
            for i,c in ring(4,0,0,a0=45):
                with c: 
                    with T(x=1.05,z=.10) if i!=3 else T(x=1.05,z=.10,sc=.01): pinacle(.75,.075)
def marteau(): box(.34,.24,.26,'acier',b=.03); box(.10,.10,.30,'acierbleu',z=.26,b=.01)
def fond3(n):
    dalle({1:'pave',2:'pave',3:'pave'}[n]); q={1:.86,2:1,3:1.1}[n]
    for s in(-1,1): prism([(-.42,0),(.42,0),(.16,.80*q),(-.16,.80*q)],.10,{1:'bois',2:'peintgris',3:'fonte'}[n],b=.012,rx=90,x=-.12,y=.25+s*.52*q,z=.10,holes=[[(-.20,.10),(.20,.10),(.06,.50*q),(-.06,.50*q)]] if n<3 else [[(a,b+.08) for a,b in ogive(.36,.50,8)]]); cyl(.10,.16,'laiton',ax='y',x=-.12,y=.25+s*.52*q,z=.10+.80*q)
    with T(x=-.12,y=.25,z=.10+.80*q,rx=24): lathe([(0,-.50*q),(.20*q,-.48*q),(.38*q,-.34*q),(.43*q,-.08*q),(.41*q,.20*q),(.30*q,.42*q),(.25*q,.56*q),(.22*q,.56*q),(.24*q,.40*q),(0,.30*q)],{1:'rouille',2:'cuivre',3:'cuivre'}[n],40); cyl(.24*q,.03,'four' if 'four' in EMI else 'braise',z=.44*q); [torus(r*q,.024,'laiton',z=z*q,seg=40,n=8) for z,r in((-.10,.435),(.22,.41),(.55,.235))]
    box(.80,.42,.14,'granit',x=.15,y=-.72,z=.16,b=.02); [box(.13,.26,.06,'four' if i==1 else 'lingotb',x=-.12+.18*i,y=-.72,z=.25,b=.01) for i in range(4)]
    cheminee(.86,.80,.10,1.05+.22*n,.13+.01*n,'brique' if n<3 else 'fonte','laiton'); pipe([(.80,.72,.5),(.55,.5,.62),(.30,.35,.80)],.06,'cuivre' if n>1 else 'rouille')
    if n>1: cyl(.20,.62,'cuivre',x=.82,y=-.10,z=.42); lathe([(.20,0),(.16,.10),(0,.16)],'cuivre',24,x=.82,y=-.10,z=.73); [torus(.205,.016,'laiton',x=.82,y=-.10,z=z,seg=28,n=6) for z in(.20,.42,.64)]; pipe([(.82,-.10,.88),(.70,0,1.02),(.45,.1,.95),(.25,.2,.92)],.035,'laitonv')
    if n==3: [ (lambda c:None)(0) ]; [ (pinacle_at(x,y)) for x,y in((-1.0,-.95),(1.0,-.95),(-1.0,1.0)) ]
def pinacle_at(x,y,z=.10,h=.75,r=.075):
    with T(x=x,y=y,z=z): pinacle(h,r)
def manu3(n):
    dalle({1:'bois',2:'pave',3:'pave'}[n]); m={1:'bois',2:'brique',3:'granit'}[n]; murs(2.05,1.30,.78,m,.08,0,.42)
    for i in range(3):       # sheds vitrés, face à l'avant
        x=-.68+.68*i; box(.64,1.30,.04,'rouille' if n==1 else 'ardoise',x=x+.03,y=.56,z=1.10,rx=-26,b=.006) if 0 else None
    for i in range(2):
        y=.10+.62*i; z=.88; box(2.12,.68,.04,'rouille' if n==1 else 'ardoise',y=y+.05,z=z+.22,rx=-34,b=.008); box(2.0,.03,.34,'vitrail' if n==3 else 'lueur',y=y-.24,z=z+.21,b=0); [box(.03,.05,.40,'fonte' if n>1 else 'bois',x=-1.0+.25*k,y=y-.25,z=z+.21,b=.004) for k in range(9)]; [prism([(y-.26,z),(y+.36,z),(y-.26,z+.42)],.04,m if n<3 else 'fonte',b=0,rx=90,rz=90,x=s*1.02) for s in(-1,1)]
    if n==3: [fenetre_og(x,-.24,.16,.24,.44) for x in(-.78,-.42)]; [pinacle_at(s*1.05,-.26,.86,.55,.06) for s in(-1,1)]
    else: [box(.24,.03,.34,'lueur' if n>1 else 'verren',x=x,y=-.24,z=.44,b=.004) for x in(-.78,-.42)]; [box(.02,.04,.34,'bois',x=x,y=-.25,z=.44,b=.002) for x in(-.78,-.42)]
    box(.52,.05,.60,'bois' if n<3 else 'fonte',x=.12,y=-.25,z=.38,b=.008); cheminee(.86,.86,.80,.80+.1*n,.10,'fonte','laiton')
    box(.9,.40,.10,'bois' if n==1 else 'acier',x=-.55,y=-.80,z=.16,b=.01); caisse(.30,.26,.22,'',x=-.80,y=-.80,z=.32)
def grande_roue(n=0): gear(.40,20,.10,'laitonv',ax='y',spokes=6); 
def petite_roue(): gear(.23,12,.09,'acier',ax='y',spokes=4)
def capt3(n):
    dalle({1:'bois',2:'acier',3:'pave'}[n],2.1); q={1:.85,2:1,3:1.08}[n]
    lathe([(.62*q,.08),(.64*q,.14),(.50*q,.22),(.46*q,.34),(.52*q,.40),(.52*q,.46),(0,.46)],{1:'bois',2:'laitonv',3:'fonte'}[n],40); torus(.52*q,.026,'laiton',z=.44,seg=44,n=8); cyl(.14*q,.03,'brumef',z=.475)
    z0=.46; 
    for i,c in ring(6,.50*q,z0):
        with c: pipe([(0,0,0),(.02,0,.62*q),(-.16*q,0,1.02*q),(-.46*q,0,1.22*q)],.020,'laiton' if n>1 else 'rouille',rf=.2)
    for z in(.30,.66): torus((.515 if z<.5 else .50)*q,.014,'laiton' if n>1 else 'rouille',z=z0+z*q,seg=44,n=6)
    lathe([(.16,0),(.18,.04),(.12,.12),(.06,.16),(.05,.30),(0,.32)],'laiton',24,z=z0+1.18*q); 
    for a in(35,145,215,325):
        if n==1 and a in(35,215): continue
        with T(rz=a): pipe([(.50*q,0,.36),(.80,0,.34),(.92,0,.12)],.045,'cuivre'); cyl(.09,.10,'laiton',x=.92,z=.13); 
    if n>1: [bouteille(.98*math.cos(rad(a)),.98*math.sin(rad(a)),.08) for a in(-60,-90,-120)]
    if n==3: [pinacle_at(1.0*math.cos(rad(a)),1.0*math.sin(rad(a)),.08,.8,.07) for a in(45,135,-45+0,225)]
def cloche(n):       # le verre, dessiné à part : le jeu le remplit de Brume
    q={1:.85,2:1,3:1.08}[n]; lathe([(.40*q,0),(.44*q,.10*q),(.45*q,.55*q),(.38*q,.86*q),(.22*q,1.04*q),(0,1.10*q)],'brumef',36)
MACH={'depot':depot,'ext':ext,'glan':glan,'forge':forge3,'fond':fond3,'manu':manu3,'capt':capt3}
# ------------------------------------------------------------ rails, wagons, tas, épaves, socles, signes de doctrine
def ballast(L,W,cx=0,cy=0):
    q=random.Random(int(cx*100+cy*31)+5); bm=bmesh.new(); n=22
    pts=[]; 
    for i in range(n): pts.append((-L/2+L*i/(n-1),-W/2+q.uniform(-.05,.05)))
    for i in range(n): pts.append((L/2-L*i/(n-1),W/2+q.uniform(-.05,.05)))
    vs=[bm.verts.new((x+cx,y+cy,.012)) for x,y in pts]; bm.faces.new(vs); place(fin(bm),'boue')
    for i in range(int(46*L*W)): x,y=q.uniform(-L/2,L/2),q.uniform(-W/2,W/2); blob((q.uniform(.025,.05),)*3,'granit',q.randrange(4),.2,3,2.4,sub=1,x=x+cx,y=y+cy,z=.015) if 0 else ball(q.uniform(.022,.042),'granit',6,x=x+cx,y=y+cy,z=.012,sz=.7)
def rail_prof(P,z=.10): 
    pipe(P,.022,'acier',raw=True); pipe([(x,y,zz-.055) for x,y,zz in P],.030,'fonte',raw=True)
E_=.31; CC=1.25
def tuile(t):
    """une case de rail (1,25 × 1,25) : h, v, courbes (ne = relie le haut et la droite), bouts, croisements, passages"""
    def trav(x,y,a,l=.98): box(l,.13,.06,'bois',x=x,y=y,z=.045,rz=a+R.uniform(-3,3),b=.012); [bolt(.018,'rouille',x=x+s*E_*math.cos(rad(a)),y=y+s*E_*math.sin(rad(a)),z=.08) for s in(-1.18,1.18)]
    if t in('h','v','xx','ph','pv'):
        with T(rz=0 if t in('h','xx','ph') else 90):
            if t in('h','v'): ballast(CC,.92); [trav(-CC/2+CC/5*(i+.5),0,90) for i in range(5)]
            if t in('ph','pv'):
                for y in(-.50,0,.50): box(CC*1.0,.36 if y==0 else .30,.05,'bois',y=y*.94,z=.035,b=.008); 
                for x in(-.45,-.15,.15,.45): [bolt(.02,'rouille',x=x,y=y,z=.06) for y in(-.42,.42)]
            for s in(-1,1): rail_prof([(-CC/2-.004,s*E_,.10),(CC/2+.004,s*E_,.10)])
        if t=='xx':
            ballast(CC,.92); 
            with T(rz=90): ballast(CC,.92); [rail_prof([(-CC/2,s*E_,.103),(CC/2,s*E_,.103)]) for s in(-1,1)]
            for i in(-2,2): trav(i*.24,0,90); trav(0,i*.24,0)
            box(.80,.80,.03,'peintgris',z=.04,b=.008); [rivet(.02,'acier',x=x,y=y,z=.055) for x in(-.34,.34) for y in(-.34,.34)]
    elif t in('ne','nw','se','sw'):
        rz={'ne':0,'nw':90,'sw':180,'se':270}[t]
        with T(rz=rz):       # arc de centre (+c,+c) reliant le haut et la droite
            c=CC/2; ballast(.95,.95,.14,.14)
            for i in range(5): a=rad(180+9+18*i); trav(c+c*math.cos(a),c+c*math.sin(a),180+9+18*i)
            for r in(c-E_,c+E_): rail_prof([(c+r*math.cos(rad(a)),c+r*math.sin(rad(a)),.10) for a in range(180,271,6)])
    else:    # bouts : la voie arrive du côté nommé et bute au centre
        rz={'eo':0,'en':270,'ee':180,'es':90}[t]
        with T(rz=rz): 
            ballast(CC*.75,.92,-.16,0); [trav(-CC/2+CC/5*(i+.5),0,90) for i in range(3)]; [rail_prof([(-CC/2,s*E_,.10),(.16,s*E_,.10)]) for s in(-1,1)]
            box(.14,.92,.16,'bois',x=.20,z=.28,b=.02); [box(.10,.10,.34,'bois',x=.20,y=s*E_,z=.17,b=.015) for s in(-1,1)]; [cyl(.05,.12,'acier',ax='x',x=.08,y=s*E_*.8,z=.28) for s in(-1,1)]; box(.02,.24,.12,'rougep',x=.12,z=.28,b=.004)
TUILES=['h','v','xx','ph','pv','ne','nw','se','sw','eo','en','ee','es']
def pont(v=False):         # passerelle au-dessus de la rue
    with T(rz=90 if v else 0):
        n=14; X=[-1.15+2.3*i/n for i in range(n+1)]; zf=lambda x:.62*math.cos(pi*x/2.45)
        for i in range(n): a,b=X[i],X[i+1]; box((b-a)*1.02,1.0,.06,'bois',x=(a+b)/2,z=(zf(a)+zf(b))/2-.02,ry=-math.degrees(math.atan2(zf(b)-zf(a),b-a)),b=.01)
        for s in(-1,1):
            rail_prof([(x,s*E_,zf(x)+.07) for x in X]); pipe([(x,s*.52,zf(x)-.02) for x in X],.05,'fonte',raw=True); pipe([(x,s*.52,zf(x)+.34) for x in X],.020,'fonte',raw=True); [cyl(.014,.36,'fonte',x=x,y=s*.52,z=zf(x)+.16) for x in X[1::2]]
            prism([(x,zf(x)-.04) for x in X]+[(x,max(0,(zf(x)-.04)*1.0-.22*(1-abs(x)/1.15)-.06)) for x in X[::-1]],.06,'fonte',b=0,rx=90,y=s*.46)
            for x in(-1.12,1.12): box(.16,.16,.62,'granit',x=x,y=s*.55,z=.30,b=.02); ball(.07,'bronze',12,x=x,y=s*.55,z=.68)
def wagon3(rot=0):
    for x in(-.24,.24):
        for s in(-1,1): tube(.10,.03,.04,'fonte',ax='y',x=x,y=s*E_,z=.20,seg=20); cyl(.03,.72,'acier',ax='y',x=x,z=.20)
    box(.88,.50,.07,'fonte',z=.27,b=.015); [cyl(.045,.08,'acier',ax='x',x=s*.48,z=.27) for s in(-1,1)]
    prism([(-.36,0),(.36,0),(.44,.30),(-.44,.30)],.05,'peintgris',b=.008,rx=90,y=-.25,z=.31); prism([(-.36,0),(.36,0),(.44,.30),(-.44,.30)],.05,'peintgris',b=.008,rx=90,y=.25,z=.31)
    for s in(-1,1): box(.04,.50,.32,'peintgris',x=s*.40,z=.46,ry=14*s,b=.008)
    box(.74,.46,.03,'rouille',z=.33,b=.004); [torus_rect(z) for z in(.61,)]; [rivet(.018,'acier',x=x,y=s*.278,z=z,rx=-90*s) for x in(-.30,-.1,.1,.30) for s in(-1,1) for z in(.36,.56)]
def torus_rect(z): [box(.92,.04,.04,'acier',y=s*.26,z=z,b=.008) for s in(-1,1)]; [box(.04,.54,.04,'acier',x=s*.45,z=z,b=.008) for s in(-1,1)]
MATT={'f':'rouille','c':'charbon','u':'minerai','a':'lingot','b':'lingotb'}
def morceau(k,q,x,y,z,s=1):
    if k=='f':
        t=q.randrange(5); ro=dict(x=x,y=y,z=z,rz=q.uniform(0,360),rx=q.uniform(-50,50),ry=q.uniform(-50,50)); m=q.choice(['rouille','rouille','acier','peintgris','fonte'])
        if t==0: box(.30*s,.10*s,.02*s,m,**ro)
        elif t==1: tube(.09*s,.05*s,.04*s,m,seg=18,**ro)
        elif t==2: cyl(.03*s,.34*s,m,seg=10,**ro)
        elif t==3: prism([(-.12*s,-.08*s),(.12*s,-.06*s),(.08*s,.09*s),(-.10*s,.07*s)],.02*s,m,b=.002,**ro)
        else: box(.10*s,.10*s,.08*s,m,**ro)
    elif k in 'ab': box(.26*s,.11*s,.08*s,MATT[k],x=x,y=y,z=z,rz=q.choice([0,90])+q.uniform(-9,9),b=.012)
    else: blob((q.uniform(.07,.12)*s,)*3,MATT[k],q.randrange(9),.34,2.6,2.0,x=x,y=y,z=z,rz=q.uniform(0,360))
def tas3(k,r,h,n,seed=1,s=1):
    q=random.Random(seed)
    if k not in 'ab': lathe([(r*.96,0),(r*.7,h*.45),(r*.3,h*.86),(0,h*.95)],'boue' if k!='c' else 'charbon',26)
    for i in range(n): t=math.sqrt(q.random()); a=q.uniform(0,6.28); morceau(k,q,r*t*math.cos(a),r*t*math.sin(a),h*(1-t)**.8+.04*s,s)
def fioles(n,seed=1):
    q=random.Random(seed)
    for i in range(n): x,y=-.24+.16*(i%4),-.12+.24*(i//4); cyl(.055,.16,'brumef',x=x,y=y,z=.10); cyl(.058,.03,'laiton',x=x,y=y,z=.03); lathe([(.05,.18),(.02,.22),(.024,.27),(0,.27)],'laiton',12,x=x,y=y)
def charge(k,plein):
    if k=='v': fioles(8 if plein else 4)
    elif k in 'ab':
        q=random.Random(3); [box(.24,.12,.08,MATT[k],x=-.25+.25*(i%3),y=(-.08 if (i//3)%2 else .08),z=.04+.085*(i//6),b=.014,rz=q.uniform(-4,4)) for i in range(12 if plein else 6)]
    else: tas3(k,.34,.26 if plein else .12,34 if plein else 20,2,.62)
def piece(mun=False):
    caisse(.44,.34,.28,'',z=.15); gear(.15,12,.05,'laiton' if not mun else 'cuivre',z=.32,rz=10); 
    if mun: [shell(.26,.045,x=-.12+.12*i,y=-.02,z=.20,rx=8) for i in range(3)]
def epave(i):
    q=random.Random(40+i); fillE=[('rouille',.0)]; 
    for k in range(7+i): t=math.sqrt(q.random())*.34; a=q.uniform(0,6.28); morceau('f',q,t*math.cos(a),t*math.sin(a)*.9,.05+.09*(1-t/.34)*q.random(),.72)
    if i in(1,3): [membre_os(q) for _ in range(3)]; ball(.075,'os',14,x=.14,y=-.10,z=.07,sz=1.1); [ball(.02,'verren',8,x=.20,y=-.10+s*.028,z=.08) for s in(-1,1)]
    if i in(2,4): box(.30,.22,.02,'capote' if 'capote' in DEF else 'bache',x=-.05,y=.05,z=.05,rz=30,rx=8); 
    if i in(0,3): gear(.11,10,.03,'laitonv',x=-.12,y=-.14,z=.05,rx=16)
    ball(.035,'brumef',10,x=.02,y=.02,z=.10)
def membre_os(q): cyl(.02,.26,'os',ax='x',x=q.uniform(-.2,.2),y=q.uniform(-.2,.2),z=.05,rz=q.uniform(0,360),seg=8)
def grosse_epave():
    q=random.Random(9)
    for k in range(60): t=math.sqrt(q.random()); a=q.uniform(0,6.28); morceau('f',q,1.0*t*math.cos(a),.75*t*math.sin(a),.05+.5*(1-t)*q.random(),1.5)
    with T(x=-.2,y=.1,z=.32,ry=78,rz=30): tube(.40,.36,.9,'fonte',seg=40); [torus(.405,.024,'laitonv',z=z,seg=40,n=6) for z in(-.3,.3)]
    with T(x=.62,y=-.22,z=.22,rx=70,rz=20): tube(.34,.27,.08,'fonte',seg=32); [box(.55,.05,.05,'fonte',rz=k*45,b=.006) for k in range(4)]
    for k in range(5): ball(.05,'brumef',10,x=q.uniform(-.5,.5),y=q.uniform(-.4,.3),z=.3)
def socle3(t):
    q=random.Random(4)
    if t=='b':
        lathe([(0,0),(1.28,0),(1.28,.10),(1.20,.12),(1.18,.40),(1.24,.42),(1.24,.48),(0,.48)],'granit',12,20,rz=15); [box(.30,.50-.12*i,.12,'granit',x=0,y=-1.18-.10*(2-i),z=.06+.12*i,rz=90,b=.015) for i in range(3)]; [box(.16,.10,.34,'fonte',x=1.20*math.cos(a),y=1.20*math.sin(a),z=.24,rz=math.degrees(a),b=.015) for a in np.linspace(0,5.8,6)]
    n=10
    for i,c in ring(n,0,0):
        a=pi/n*.94; pts=[(.86*math.cos(-a),.86*math.sin(-a))]+[(1.20*math.cos(u),1.20*math.sin(u)) for u in(-a,0,a)]+[(.86*math.cos(a),.86*math.sin(a))]
        with c: prism(pts,.09+q.uniform(0,.02),'granit',b=.02,z=.045+(.46 if t=='b' else 0)); bolt(.035,'rouille',x=1.03,z=.10+(.46 if t=='b' else 0))
    z=.46 if t=='b' else 0; lathe([(0,z),(.86,z),(.86,z+.03),(0,z+.03)],'boue',32); torus(.60,.02,'fonte',z=z+.035,seg=40,n=6); [box(.10,.10,.03,'rouille',x=.60*math.cos(a),y=.60*math.sin(a),z=z+.04,rz=math.degrees(a)) for a in(0,1.57,3.14,4.71)]
    if t=='v':
        for a in(40,140): 
            with T(rz=a): pipe([(1.25,-.30,.10),(1.25,.30,.10),(1.25,.36,.34)],.06,'cuivre',rf=.1); cyl(.09,.10,'laiton',x=1.25,y=-.05,z=.10,ax='y'); torus(.10,.018,'rougep',x=1.25,y=-.05,z=.28); cyl(.018,.16,'laiton',x=1.25,y=-.05,z=.20)
    if t=='r':
        with T(x=-.98,y=.95): lampadaire(1.55); 
        with T(x=-.98,y=.95,z=1.55): lant_verre(.13,.24,'fonte')
def signe(f,d):         # ce que la doctrine ajoute au pied de la tourelle
    k=f+d
    if d=='A': cyl(.020,.95,'bois',x=-.20,y=.16,z=.47); prism([(0,0),(.36,.05),(.24,.12),(.36,.20),(0,.24)],.012,'drapeau',b=0,rx=90,x=-.19,y=.16,z=.68)
    if k=='gunA': [cyl(.12,.16,'peintolive',ax='y',x=x,y=y,z=z) for x,y,z in((.0,-.10,.13),(.27,-.10,.13),(.13,-.10,.34))]; [cyl(.05,.18,'laiton',ax='y',x=x,y=-.10,z=z) for x,z in((0,.13),(.27,.13),(.13,.34))]
    if k=='gunS': [sandbag(x=x,y=y,z=z,sc=.72,rz=R.uniform(-9,9)) for x,y,z in((-.18,0,.06),(.20,0,.06),(0,.02,.17))]; box(.30,.02,.22,'bois',x=.05,y=.14,z=.34,rx=-14); box(.26,.015,.18,'email',x=.05,y=.125,z=.34,rx=-14)
    if k=='gunI': [tube(.16,.11,.05,'fonte',ax='y',x=x,y=-.12,z=.16,seg=24) for x in(-.18,.20)]; box(.62,.20,.06,'fonte',z=.22,b=.01); cyl(.04,.62,'acierbleu',ax='x',y=.05,z=.30); cyl(.04,.62,'acierbleu',ax='x',y=-.05,z=.30)
    if k=='mortarA': [shell(.40,.075,x=x,y=y) for x,y in((-.05,-.08),(.13,-.12),(.30,-.06),(.12,.08))]
    if k=='mortarS': [cyl(.018,.50,'bois',x=.18*math.cos(a),y=.18*math.sin(a),z=.24,rx=9*math.sin(a),ry=-9*math.cos(a)) for a in(.5,2.6,4.7)]; box(.50,.38,.03,'bois',z=.50); box(.42,.30,.012,'email',z=.52); cyl(.03,.05,'laiton',x=.14,y=.08,z=.54); petite_lampe(150,.19,.52,'laitonv')
    if k=='mortarI': caisse(.36,.26,.22,'',z=.12); [cyl(.035,.20,'rougep',ax='x',x=.0,y=-.06+.06*i,z=.26) for i in range(3)]; box(.16,.14,.18,'bois',x=.32,y=.05,z=.09); cyl(.016,.20,'acier',x=.32,y=.05,z=.26); cyl(.02,.16,'bois',ax='y',x=.32,y=.05,z=.36)
    if k=='teslaA': [bouteille(x,y) for x,y in((-.02,-.10),(.16,-.12),(.32,-.04),(.14,.06))]
    if k=='teslaS': isolateur(.34,.09); cyl(.02,.60,'cuivre',z=.36); ball(.07,'lampe',14,z=.70); torus(.13,.02,'cuivre',z=.52,seg=24,n=6)
    if k=='teslaI': [tube(.24,.05,.04,'bois',ax='y',y=s*.13,z=.24,seg=28) for s in(-1,1)]; [torus(.13+.02*(i%2),.022,'caout',ax='y',y=-.09+.045*i,z=.24,seg=24,n=6) for i in range(5)]
    if k=='phareA': 
        with T(z=.20): lathe([(.0,0),(.13,.02),(.20,.09),(.22,.14)],'nickel',28); ball(.05,'lampe',12,z=.12)
        cyl(.03,.2,'fonte',z=.10)
    if k=='phareS': [cyl(.015,.62,'bois',x=.16*math.cos(a),y=.16*math.sin(a),z=.30,rx=14*math.sin(a),ry=-14*math.cos(a)) for a in(.5,2.6,4.7)]; cyl(.05,.46,'laiton',ax='x',z=.66,ry=-12); cyl(.06,.10,'laiton',ax='x',x=.20,z=.70,ry=-12)
    if k=='phareI': box(.36,.30,.06,'bois',z=.03); [cyl(.018,.66,'bois',x=x,y=.05,z=.34,ry=r_) for x,r_ in((-.05,14),(.10,-12))]; prism([(-.09,0),(.09,0),(.10,.15),(0,.22),(-.10,.15)],.012,'acier',b=.002,rx=90,x=-.13,y=.05,z=.0); box(.34,.03,.04,'acier',x=.03,y=.05,z=.65,rz=0,ry=14)
DEF['drapeau']=('#7a1712','#551009',0,.9,'#8a5040',.4,.7,.5,3)
def barricade3(v=False):
    q=random.Random(8)
    with T(rz=90 if v else 0):        # barre la rue : longue de 1,9 selon Y
        for i in range(5): sandbag(y=-.76+.38*i,z=.08,rz=90+q.uniform(-8,8),x=-.10); sandbag(y=-.76+.38*i,x=.14,z=.08,rz=90+q.uniform(-8,8))
        for i in range(4): sandbag(y=-.57+.38*i,z=.23,rz=90+q.uniform(-8,8),x=.02)
        for i in range(3): sandbag(y=-.38+.38*i,z=.37,rz=90+q.uniform(-8,8),x=.0)
        for y in(-.62,.0,.62):
            with T(x=.30,y=y,z=.34): [cyl(.035,.95,'rouille',rx=a,ry=b) for a,b in((45,0),(-45,0),(0,55))]
        box(.05,.9,.5,'bois',x=-.34,y=.30,z=.30,ry=-18); box(.06,1.7,.10,'bois',x=-.26,z=.52,rx=6); pipe(sag((.30,-.8,.62),(.30,.8,.58),.10),.010,'rouille',raw=True); pipe([(.30+.07*math.cos(i*1.1),-.8+1.6*i/60,.52+.07*math.sin(i*1.1)) for i in range(61)],.006,'rouille',raw=True,seg=2)
def lanterne3():           # la Lanterne : ce qu'on défend
    kit.FAMC[0]='gun'
    for lv,(r,h,z) in enumerate(((1.45,.16,0),(1.22,.16,.16),(1.0,.16,.32))): lathe([(0,z),(r,z),(r,z+h-.03),(r-.04,z+h),(0,z+h)],'granit',8,20,rz=22.5)
    with T(z=.48):
        for i,c in ring(8,0,0):
            with c: prism(ogive(.42,.62,8),.03,'vitrail',b=0,rx=90,rz=90,x=.60,z=.10); prism([(-.30,0),(.30,0),(.30,.86),(-.30,.86)],.10,'fonte',b=.012,rx=90,rz=90,x=.66,holes=[[(a,b+.10) for a,b in ogive(.42,.62,8)]]); box(.03,.03,.60,'fonte',x=.66,z=.40,b=.004); prism([(-.28,0),(.28,0),(0,.46)],.06,'fonte',b=.01,rx=90,rz=90,x=.72,z=.88,holes=[circ(.08,14,0,.15)])
        for i,c in ring(8,0,0,a0=22.5):
            with c: 
                with T(x=.80): pinacle(1.55,.09)
                arcboutant(.80,1.15,.40,1.70,.06)
        lathe([(.70,.86),(.76,.90),(.70,.98),(.44,1.10),(.36,1.30),(.40,1.36),(0,1.36)],'fonte',8,20,rz=22.5)
        with T(z=1.36):          # la cage de la flamme
            for i,c in ring(8,.34,0,a0=22.5):
                with c: cyl(.026,.92,'bronze',z=.46,seg=10); pipe([(0,0,.70),(-.10,0,.98),(-.30,0,1.12)],.024,'bronze',rf=.1)
            lathe([(.30,0),(.32,.04),(.20,.08),(.14,.12),(0,.12)],'bronze',24); lathe([(.10,.12),(.21,.30),(.17,.52),(.07,.76),(0,.88)],'coeur',20); [torus(.345,.018,'bronze',z=z,seg=40,n=6) for z in(.02,.46,.90)]
            with T(z=.94): fleche(1.15,.36)
        for a in range(45,360,90): 
            with T(rz=a): pipe([(1.0,0,-.16),(1.05,0,.30),(1.16,0,.62)],.03,'fonte'); 
            with T(x=1.16*math.cos(rad(a)),y=1.16*math.sin(rad(a)),z=.62): lant_verre(.09,.16,'bronze')
EMI['coeur']=('#ffb04a',5)
def dechets(): pass
