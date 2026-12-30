# Les armes : même canon du premier au dernier rang, renforcé à chaque étape. Pivot en (0,0), canon vers +X, z=0 au plancher.
from assise import *
ACT={'z0':0}
def bande(y0,s=1):          # bande de cartouches vers une caisse
    Q=[Vector(p) for p in fillet([(.06,y0-.03*s,.035),(.06,y0-.18*s,.05),(.06,y0-.30*s,-.12),(.06,y0-.32*s,-.36)],.14)]; pts=[]
    for a,b in zip(Q,Q[1:]):
        n=max(1,round((b-a).length/.034)); pts+=[(a.lerp(b,i/n),b-a) for i in range(n)]
    for p,d in pts:
        with T(p.x,p.y,p.z,rx=-math.degrees(math.atan2(d.z,-d.y*s))*s): cyl(.012,.10,'laiton',ax='x',x=-.02,seg=8); cyl(.010,.04,'cuivre',ax='x',x=.047,r2=.003,seg=8,b=.0005)
    with T(.06,y0-.33*s,-.48): box(.28,.17,.24,'peintolive',b=.012); box(.29,.03,.03,'acier',y=-.08*s,z=.1,b=.004)
def maxim(y=0):
    with T(y=y):
        for k in range(13): tube(.108,.085,.046,'peintolive',ax='x',x=.24+k*.052,b=.014,seg=28)
        cyl(.098,.70,'peintolive',ax='x',x=.55); cyl(.118,.05,'laiton',ax='x',x=.20); cyl(.116,.05,'laiton',ax='x',x=.91)
        lathe([(.03,0),(.034,.06),(.05,.10),(.08,.17),(.082,.19),(.04,.19),(.022,.05)],'acier',24,ax='x',x=.95); cyl(.024,.05,'laiton',x=.32,z=.12)
        box(.52,.14,.20,'acier',x=-.07,b=.012); box(.50,.15,.03,'acier',x=-.07,z=.10,b=.006); box(.16,.22,.10,'laiton',x=.06,z=.035,b=.012)
        for s in(-1,1): cyl(.022,.17,'noyer',x=-.42,y=s*.06)
        box(.05,.18,.02,'acier',x=-.38,z=.085); box(.05,.18,.02,'acier',x=-.38,z=-.085)
def bouclier(k=1,w=1,mat='peintbleu',trous=(0,),x=.17,t='VII'):
    with T(x=x,ry=-9):
        STACK.append(STACK[-1]@Matrix(((0,0,1,0),(1,0,0,0),(0,1,0,0),(0,0,0,1))))
        P=[(-.52*w,-.36*k),(.52*w,-.36*k),(.60*w,-.08*k),(.50*w,.34*k),(.22*w,.46*k),(-.22*w,.46*k),(-.50*w,.34*k),(-.60*w,-.08*k)]
        prism(P,.028,mat,b=.006,holes=[[(q-.12,-.13),(q+.12,-.13),(q+.12,.14),(q-.12,.14)] for q in trous])
        for q in trous: prism([(-.17,-.17),(.17,-.17),(.17,.18),(-.17,.18)],.03,'acier',b=.004,holes=[circ(.118,24)],x=q,z=.02)
        for a,b in P: rivet(.02,'acier',x=a*.92,y=b*.9,z=.014)
        if t: text(t,.17,'blanc',x=-.36*w,y=.2*k,z=.017)
        STACK.pop()
def trepied(h=.56,mat='peintolive'):
    for a in(35,-35,180): pipe([(0,0,h),(.60*math.cos(rad(a)),.60*math.sin(rad(a)),.03)],.036,mat); cyl(.09,.03,mat,x=.60*math.cos(rad(a)),y=.60*math.sin(rad(a)),z=.02)
    torus(.32,.016,mat,z=h*.46); cyl(.085,.22,mat,z=h); tube(.12,.05,.05,'laitonv',z=h+.12)
def coupole(r=.72,h=.56,mat='peintgris',vit=False,nerv=8):
    lathe([(r*.98,-.02),(r*1.04,0),(r*1.04,.09),(r*.98,.12)],'acier',64)
    lathe([(r,.10)]+[(r*math.cos(rad(t))**.8,.12+h*math.sin(rad(t))) for t in range(4,84,8)]+[(.1,.12+h),(0,.12+h)],mat,64,50)
    for i,c in ring(nerv,0,0,a0=22.5):
        with c:
            P=[(r*1.01*math.cos(rad(t))**.8,.12+h*1.01*math.sin(rad(t))) for t in range(4,78,9)]
            for (a,b),(e,f) in zip(P,P[1:]):
                d=math.hypot(e-a,f-b); box(d*1.12,.07,.024,'fonte' if vit else mat,b=.004,x=(a+e)/2,z=(b+f)/2,ry=-math.degrees(math.atan2(f-b,e-a)))
                for s in(-.022,.022): rivet(.011,'bronze' if vit else 'acier',x=(a+e)/2+.008,y=s,z=(b+f)/2+.010,ry=50)
    if vit:
        for i,c in ring(8,0,0):
            if i in(0,): continue
            with c: 
                with T(x=r*.86,z=.17,ry=-20): prism(ogive(.20,.27,6),.03,'vitrail',b=0,rx=90,rz=90,x=.05); prism([(-.13,-.03),(.13,-.03),(.13,.25),(0,.36),(-.13,.25)],.05,'fonte',b=.006,rx=90,rz=90,x=.045,holes=[ogive(.20,.27,6)])
def gatling(n=6,R_=.105,L=.92,r=.032,mat='acierbleu',anneaux=(.22,.46,.72),chaud=False,x0=0):
    for i in range(n):
        a=i*2*pi/n; y,z=R_*math.cos(a),R_*math.sin(a); lathe([(r,-.05),(r*1.12,0),(r,.05),(r*.94,L*.88),(r*1.2,L*.90),(r*1.2,L),(r*.75,L*1.01),(r*.6,L*.94)],mat,16,ax='x',x=x0,y=y,z=z)
        if chaud: tube(r*1.24,r*.8,.05,'brulant',ax='x',x=x0+L*.95,y=y,z=z,seg=14)
    for x in anneaux: cyl(R_+r*1.35,.04,'bronze',ax='x',x=x0+x); torus(R_+r*1.35,.011,'fonte',ax='x',x=x0+x,seg=32)
    cyl(.028,L*.98,'acier',ax='x',x=x0+L*.5)
def masque(w=.62,h=.40,mat='peintgris',x=.60,z=.36):
    with T(x=x,z=z,ry=-5):
        box(.36,w,h,mat,b=.05); box(.10,w*.8,h*.7,'acier',b=.02,x=.18)
        for sy in(-1,1):
            for sz in(-1,1): bolt(.026,'acier',x=.19,y=sy*w*.42,z=sz*h*.39,ry=90)
def fleche(h,r,z=0,mat='acier',n=8):         # flèche de cathédrale
    lathe([(r*1.12,z),(r*1.2,z+.03),(r*1.1,z+.07),(0,z+.07)],'fonte',n,20,rz=180/n); lathe([(r,z+.07),(r*.8,z+.14),(r*.1,z+h),(0,z+h)],mat,n,20,rz=180/n)
    for i,c in ring(n,0,0,a0=180/n):
        with c:
            pipe([(r*1.0,0,z+.07),(r*.82,0,z+.15),(r*.11,0,z+h)],.016,'fonte',rf=.03)
            for j in range(5): q=j/5.; ball(.022*(1-q*.4),'bronze',8,x=(r*.80)*(1-q)+r*.1*q,z=z+.16+(h-.2)*q,sz=1.3)
    lathe([(0,z+h-.02),(.06,z+h+.02),(.025,z+h+.06),(.045,z+h+.09),(.012,z+h+.14),(.010,z+h+.26),(0,z+h+.28)],'bronze',12)
def lanternon(r=.40,h=.56,saute=(0,)):         # tour gothique à vitraux
    for i,c in ring(8,r,0,a0=22.5):
        with c: cyl(.030,h,'fonte',z=h/2,seg=10); cyl(.044,.04,'bronze',z=h-.04,seg=10); cyl(.044,.04,'bronze',z=.03,seg=10)
    w=r*.75
    for i,c in ring(8,0,0):
        if i in saute: continue
        with c: prism([(-w/2,0),(w/2,0),(w/2,h),(-w/2,h)],.04,'fonte',b=.006,rx=90,rz=90,x=r*.925,holes=[[(a,b+.05) for a,b in ogive(w*.62,h*.78,7)]]); prism([(a,b+.05) for a,b in ogive(w*.62,h*.78,7)],.01,'vitrail',b=0,rx=90,rz=90,x=r*.86)
        with c: prism([(-w*.45,0),(w*.45,0),(0,w*.75)],.03,'fonte',b=.006,rx=90,rz=90,x=r*1.05,z=h+.04)
    lathe([(r*1.1,h-.02),(r*1.2,h),(r*1.2,h+.04),(r*1.05,h+.07),(0,h+.07)],'fonte',8,20,rz=22.5)
def orgue(n,z,x,L0=.55,dl=.07,w=.10):         # tuyaux d'orgue, plus hauts au centre
    for i in range(n):
        q=abs(i-(n-1)/2); h=L0-dl*q; y=(i-(n-1)/2)*w; cyl(w*.42,h,'bronze' if i%2 else 'laitonv',x=x,y=y,z=z+h/2,seg=14); box(.02,w*.4,.05,'verren',x=x+w*.40,y=y,z=z+.10,b=.004); lathe([(w*.42,0),(w*.5,.02),(w*.42,.04)],'laiton',14,x=x,y=y,z=z+h-.03)
def tourelle_got(z=0,r=.60):
    lathe([(r*1.16,0),(r*1.23,.02),(r*1.23,.08),(r*1.07,.12),(r,.16),(r,.26),(r*1.1,.30),(r*1.13,.34),(r,.38),(0,.38)],'fonte',56)
    for i,c in ring(20,r*1.005,.13):
        with c: prism(ogive(.10,.13,5),.02,'fonte',b=.004,rx=90,rz=90)
    torus(r*1.17,.018,'bronze',z=.05); torus(r*1.12,.014,'bronze',z=.32)
# ---------------------------------------------------------------- MITRAILLEUSE
def gun(rg,v=None):
    if rg==1:
        trepied()
        with T(z=.86-.02,ry=-3): maxim(); bouclier(); bande(-.07)
        return dict(muz=(1.14,.88))
    if rg==2:
        cyl(.17,.10,'fonte',z=.05); lathe([(.15,.08),(.09,.2),(.085,.62),(.13,.68),(0,.68)],'peintgris',28); [box(.22,.05,.16,'peintgris',x=.13*math.cos(rad(a)),y=.13*math.sin(rad(a)),z=.16,rz=a,b=.01) for a in(45,135,225,315)]
        with T(z=.88,ry=-3): maxim(-.17); maxim(.17); bouclier(1.05,1.18,trous=(-.17,.17),t=None); bande(-.24); bande(.24,-1); box(.10,.5,.06,'acier',x=-.05,z=-.13)
        with T(x=.12,z=.62): planche(62,.44,.40,.42,.02); planche(-62,.44,.40,.42,.02)
        return dict(muz=(1.14,.90),n=2,dy=.17)
    if rg==3:
        coupole(); masque(.46,.42)
        with T(x=.74,z=.38,ry=-5): tube(.20,.15,.16,'acier',ax='x',x=.02); gatling(6,.10,.86,.034)
        with T(x=-.12,z=.66): cyl(.20,.16,'peintolive',ax='y',z=.12); cyl(.205,.02,'laiton',ax='y',y=.07,z=.12); cyl(.05,.2,'acier',ax='y',z=.12); pipe([(.10,0,.22),(.32,0,.14),(.55,0,-.12)],.05,'laitonv')
        return dict(muz=(1.62,.40))
    if (rg,v)==(4,'A'):
        coupole(.74,.54,vit=True); masque(.70,.38)
        for y in(-.17,.17):
            with T(x=.74,y=y,z=.38,ry=-5):
                cyl(.105,.18,'acier',ax='x',x=.02); cyl(.042,1.0,'acierbleu',ax='x',x=.5)
                for k in range(13): cyl(.088-.0012*k,.016,'fonte',ax='x',x=.16+k*.042,b=.003)
                tube(.066,.034,.15,'acier',ax='x',x=.98); cyl(.058,.035,'laiton',ax='x',x=.74)
        with T(z=.60): fleche(.42,.17,.04)
        return dict(muz=(1.76,.42),n=2,dy=.17)
    if (rg,v)==(5,'A'):
        tourelle_got(r=.60)
        with T(z=.36): lanternon(.44,.42); fleche(.62,.40,.47)
        with T(x=.42,z=.56,ry=-4): cyl(.24,.20,'fonte',ax='x',x=.02); torus(.24,.022,'bronze',ax='x',x=.12); gatling(5,.125,1.12,.052,'acierbleu',(.24,.62),True)
        for y in(-.46,.46): cyl(.13,.30,'laitonv',ax='x',x=.12,y=y,z=.52); pipe([(.22,y,.52),(.36,y*.8,.56),(.42,y*.4,.58)],.035,'cuivre')
        return dict(muz=(1.60,.62))
    if (rg,v)==(6,'A'):
        tourelle_got(r=.62)
        with T(z=.36): lanternon(.46,.56); fleche(1.02,.44,.62)
        orgue(9,.30,-.52,1.05,.12,.115)
        with T(x=.44,z=.62,ry=-4):
            box(.20,.92,.40,'fonte',b=.03); [torus(.035,.010,'bronze',ax='x',x=.11,y=(i-2.5)*.145,z=q*.1,seg=14,n=6) for i in range(6) for q in(-1,1)]
            for i in range(6):
                for q in(-1,1):
                    y=(i-2.5)*.145; lathe([(.040,0),(.044,.05),(.038,.10),(.035,.86),(.050,.88),(.052,.98),(.030,.99),(.026,.92)],'acierbleu',14,ax='x',x=.08,y=y,z=q*.10); tube(.053,.032,.05,'brulant',ax='x',x=1.03,y=y,z=q*.10,seg=14)
            for x in(.30,.62): box(.05,.94,.30,'bronze',x=x+.08,b=.02)
            prism([(-.47,0),(.47,0),(.30,.16),(0,.30),(-.30,.16)],.08,'fonte',b=.01,rx=90,rz=90,x=.02,z=.20,holes=[circ(.055,14,0,.11)])
        return dict(muz=(1.58,.70),n=6,dy=.36)
    if (rg,v)==(4,'B'):
        coupole(.70,.50,vit=True); masque(.36,.36)
        with T(x=.70,z=.38,ry=-3): cyl(.09,.24,'laiton',ax='x',x=.04); lathe([(.052,0),(.05,.2),(.034,1.30),(.05,1.32),(.05,1.40),(.018,1.41)],'acierbleu',20,ax='x',x=.1); [tube(.10-.012*k,.03,.07,'cuivre',ax='x',x=.34+k*.24,seg=24) for k in range(4)]; box(.9,.02,.07,'acier',x=.55,z=-.07,b=.004)
        with T(x=.30,z=.80): cyl(.05,.52,'laitonv',ax='x'); cyl(.065,.05,'laiton',ax='x',x=.26); cyl(.05,.02,'lampe',ax='x',x=.285); [cyl(.02,.16,'acier',x=x,z=-.10) for x in(-.14,.14)]
        return dict(muz=(2.18,.44))
    if (rg,v)==(5,'B'):
        tourelle_got(r=.58)
        with T(z=.36): lanternon(.42,.40); fleche(.50,.38,.45)
        with T(x=.40,z=.58,ry=-3):
            box(.24,.34,.30,'fonte',b=.03)
            for s in(-1,1): box(1.62,.045,.12,'acierbleu',x=.92,y=s*.085,b=.008); box(1.62,.02,.03,'bronze',x=.92,y=s*.112,z=.05,b=.004)
            for k in range(6): torus(.165-.008*k,.032,'cuivre',ax='x',x=.28+k*.25,seg=32); torus(.165-.008*k,.012,'vitrail',ax='x',x=.33+k*.25,seg=32)
        for y in(-.40,.40): cyl(.10,.36,'verre',x=-.16,y=y,z=.62); cyl(.05,.30,'vitrail',x=-.16,y=y,z=.62); cyl(.11,.05,'laiton',x=-.16,y=y,z=.42); cyl(.11,.05,'laiton',x=-.16,y=y,z=.80)
        return dict(muz=(2.14,.66))
    # 6B canon foudroyant
    tourelle_got(r=.60)
    with T(z=.36): lanternon(.44,.52); fleche(1.10,.42,.58)
    with T(x=.42,z=.62,ry=-3):
        box(.26,.40,.36,'fonte',b=.03); lathe([(.10,0),(.12,.05),(.085,.12),(.07,1.0),(.05,1.80),(.075,1.83),(.085,1.92),(.03,1.93)],'acierbleu',24,ax='x',x=.08)
        for k in range(7):
            q=.19-.014*k; tube(q,q*.55,.06,'fonte',ax='x',x=.26+k*.24,seg=32); torus(q,.018,'bronze',ax='x',x=.26+k*.24,seg=32); torus(q*.78,.014,'vitrail',ax='x',x=.295+k*.24,seg=28)
        prism([(.1,.0),(1.70,0),(1.60,.05),(.9,.10),(.3,.26),(.1,.30)],.03,'fonte',b=.004,rx=90,z=.16,holes=[circ(.05,12,.30,.12),circ(.035,12,.52,.09)])
        for s in(-1,1): pipe([(1.90,s*.05,0),(2.02,s*.16,.02),(2.18,s*.13,.02)],.020,'bronze')
    for a in(130,-130): 
        with T(rz=a,x=.62*math.cos(rad(a)),y=.62*math.sin(rad(a)),z=.30): pinacle(.9,.07)
    return dict(muz=(2.56,.76))
# ---------------------------------------------------------------- MORTIER
def tube240(L=.62,mat='peintolive',cercles=(-.3,-.1,.16,.42),k=1):
    lathe([(0,-.47),(.12,-.47),(.2*k,-.42),(.232*k,-.33),(.232*k,-.05),(.215*k,-.02),(.215*k,L),(.235*k,L+.02),(.235*k,L+.10),(.185*k,L+.11),(.178*k,L+.08),(.176*k,.1),(0,.1)],mat,48,ax='x')
    for x in cercles: tube(.248*k if x<0 else .232*k,.2*k,.05,'acier',ax='x',x=x,seg=48,b=.006)
def flasques(y=.31,mat='peintolive',h=.52,L=.5,b=.05):
    for s in(-1,1):
        prism([(-L,0),(L*.92,0),(L*.88,.10),(.10,h),(-.08,h),(-L*.72,.12)],b,mat,b=.008,y=s*y,rx=90,holes=[[(-.22,.10),(.20,.10),(.03,h*.65),(-.03,h*.65)]])
        for q in([(-L,.03),(L*.92,.03)],[(L*.88,.10),(.10,h)],[(-L*.72,.12),(-.08,h)]): (a,c),(e,f)=q; box(math.hypot(e-a,f-c),b*2.2,.022,mat,b=.004,x=(a+e)/2,z=(c+f)/2,y=s*y,ry=-math.degrees(math.atan2(f-c,e-a)))
        cyl(.10,.09,'acier',ax='y',y=s*(y+.05),x=.01,z=h-.06); cyl(.055,.12,'laitonv',ax='y',y=s*(y+.06),x=.01,z=h-.06)
    for x in(-.40,.36): cyl(.03,2*y+.04,'acier',ax='y',x=x,z=.09)
def volant(x,y,z,r=.12):
    with T(x=x,y=y,z=z): torus(r,.014,'laiton',ax='y'); [box(r*1.95,.013,.018,'laiton',ry=a) for a in(0,60,120)]; cyl(.024,.16,'acier',ax='y',y=.05)
def obus_deb(P,h=.46,r=.095,mat='obus'):
    for x,y in P: shell(h,r,mat,x=x,y=y,z=.0)
def braises(r,x=.40): blob((.10,r,r),'braise',2,.22,3.2,2.4,x=x)
def mortar(rg,v=None):
    if rg==1:
        for y in(-.36,.36): box(1.3,.16,.15,'bois',y=y,z=.07,b=.018)
        for x in(-.52,.50): box(.16,.98,.12,'bois',x=x,z=.19,b=.018)
        with T(z=.22):
            flasques()
            with T(x=.01,z=.46,ry=-52): tube240(); text('240',.13,'blanc',x=.27,y=-.222,rx=90)
            volant(-.34,-.40,.28)
        obus_deb([(-.62,-.42),(-.72,-.20)],.42,.085)
        return dict(muz=(.50,1.24),el=52)
    if rg==2:
        box(1.36,1.0,.12,'peintgris',z=.06,b=.02); [rivet(.02,'acier',x=x,y=y,z=.12) for x in(-.6,-.2,.2,.6) for y in(-.45,.45)]
        with T(z=.12):
            flasques(.33,'peintgris',.56,.56,.06)
            with T(x=.01,z=.50,ry=-52): tube240(.72,'peintolive',(-.36,-.22,-.08,.10,.28,.46,.62),1.10); [cyl(.045,.62,'acier',ax='x',x=.12,y=s*.18,z=-.20) for s in(-1,1)]
            volant(-.36,-.44,.30,.14); box(.05,.72,.34,'peintbleu',x=.42,z=.22,ry=-20,b=.01)
        obus_deb([(-.62,-.46),(-.76,-.24),(-.80,.02)],.46,.09)
        return dict(muz=(.58,1.30),el=52)
    if rg==3:
        for i,c in ring(7,0,0,a0=62,arc=236):
            a=rad(18.6); pts=[(.70*math.cos(-a),.70*math.sin(-a)),(.86*math.cos(-a),.86*math.sin(-a)),(.875,0),(.86*math.cos(a),.86*math.sin(a)),(.70*math.cos(a),.70*math.sin(a)),(.71,0)]
            with c:
                prism(pts,.36,'peintgris',b=.02,z=.20)
                for z in(.08,.32):
                    for t in(-13,-4,5,14): 
                        with T(rz=t): rivet(.017,'acier',x=.866,z=z,ry=90)
        with T(z=.02):
            flasques(.33,'peintgris',.60,.55,.08)
            with T(x=.02,z=.54,ry=-54):
                lathe([(0,-.46),(.22,-.46),(.255,-.40),(.265,.02),(.245,.06),(.245,.34),(.225,.38),(.215,.80),(.25,.84),(.255,.90),(.245,.95),(.19,.96),(.165,.93),(.16,.3),(0,.3)],'acierbleu',52,ax='x'); [tube(.278 if x<.1 else .258,.2,.05,'acier',ax='x',x=x,seg=48) for x in(-.28,-.10,.18,.44)]
                for s in(-1,1): cyl(.055,.76,'acier',ax='x',x=.10,y=s*.18,z=-.22); cyl(.032,.36,'nickel',ax='x',x=.56,y=s*.18,z=-.22); cyl(.064,.05,'laiton',ax='x',x=.44,y=s*.18,z=-.22)
                box(.10,.48,.12,'peintgris',x=.72,z=-.22)
            volant(-.38,-.45,.36,.13)
        return dict(muz=(.60,1.34),el=54)
    if (rg,v)==(4,'A'):
        tourelle_got(-.06,.66)
        with T(z=.30):
            flasques(.36,'peintgris',.58,.52,.08)
            with T(x=.02,z=.52,ry=-54):
                lathe([(0,-.42),(.12,-.42),(.22,-.38),(.28,-.28),(.28,.02),(.25,.06),(.25,.42),(.27,.50),(.33,.60),(.345,.66),(.32,.70),(.23,.69),(.215,.62),(.21,.05),(0,.05)],'bronze',56,ax='x'); [tube(.292,.2,.05,'acier',ax='x',x=x,seg=48) for x in(-.24,-.06)]; braises(.20,.44)
            for s in(-1,1): 
                with T(x=-.30,y=s*.52): cyl(.13,.24,'fonte',z=.12); ball(.10,'brulant',16,z=.24,sz=.5); torus(.13,.016,'bronze',z=.24)
        return dict(muz=(.46,1.32),el=54)
    if (rg,v)==(5,'A'):
        tourelle_got(-.08,.68)
        with T(z=.28):
            for s in(-1,1): prism([(-.52,0),(.50,0),(.44,.22),(.20,.44),(.12,.74),(0,.90),(-.12,.74),(-.20,.44),(-.44,.22)],.09,'fonte',b=.012,y=s*.42,rx=90,holes=[[(a-.28,b*.6+.05) for a,b in ogive(.20,.34,7)],[(a+.28,b*.6+.05) for a,b in ogive(.20,.34,7)]]); tube(.17,.10,.12,'bronze',ax='y',y=s*.42,z=.46,seg=40)
            with T(x=.02,z=.50,ry=-50):   # gueule de dragon
                lathe([(0,-.44),(.12,-.44),(.24,-.38),(.31,-.26),(.31,-.02),(.27,.04),(.27,.46),(.31,.56),(.34,.62),(.30,.66),(.24,.64),(.22,.05),(0,.05)],'bronze',56,ax='x'); braises(.20,.42)
                for k in range(4): torus(.285+.012*(k%2),.020,'fonte',ax='x',x=.06+k*.10,seg=40)
                for i in range(10):
                    a=i*36; 
                    with T(rx=a): lathe([(.036,0),(.028,.08),(0,.20)],'os',10,x=.62,z=.27,ry=78)
                for s in(-1,1): 
                    with T(y=s*.20,z=.24): lathe([(.055,0),(.048,.12),(.03,.26),(0,.40)],'fonte',12,x=.40,ry=-52,rx=-20*s); ball(.052,'vitrail',16,x=.50,z=.05)
                prism([(-.1,0),(.55,0),(.45,.12),(.32,.03),(.22,.15),(.10,.04),(0,.12)],.03,'fonte',b=.004,rx=90,z=.27)
        return dict(muz=(.50,1.36),el=50)
    if (rg,v)==(6,'A'):
        with T(z=-.02):
            lathe([(.80,0),(.84,.02),(.84,.09),(.74,.13),(0,.13)],'fonte',56); torus(.81,.02,'bronze',z=.055); [ball(.016,'bronze',8,x=.825*math.cos(i*pi/12),y=.825*math.sin(i*pi/12),z=.055) for i in range(24)]
            for s in(-1,1):
                with T(y=s*.44,z=.12):
                    og=[(a,b+.10) for a,b in ogive(.26,.42,8)]
                    prism([(-.60,0),(.60,0),(.54,.22),(.36,.34),(.20,.74),(.0,.98),(-.20,.74),(-.36,.34),(-.54,.22)],.10,'fonte',b=.014,rx=90,holes=[[(a-.36,b*.55+.04) for a,b in og],[(a+.36,b*.55+.04) for a,b in og]])
                    for x in(-.36,.36): prism([(a*.26/.26+x,b*.55+.095) for a,b in ogive(.22,.38,7)],.02,'vitrail',b=0,rx=90)
                    for q in((-.38,.36,-.02,.95),(.38,.36,.02,.95)):
                        for j in range(5): t=j/4.4; ball(.026,'bronze',10,x=q[0]+(q[2]-q[0])*t,z=q[1]+(q[3]-q[1])*t,y=s*.05,sz=1.2)
                    tube(.21,.13,.13,'bronze',ax='y',z=.52,seg=40); cyl(.12,.16,'fonte',ax='y',z=.52)
                    with T(z=.97,sc=.55): pinacle(.8,.08)
            with T(z=.64,ry=-55):
                lathe([(0,-.44),(.10,-.44),(.20,-.40),(.30,-.30),(.335,-.18),(.335,-.12),(.30,-.10),(.30,.10),(.33,.12),(.33,.18),(.30,.20),(.30,.46),(.32,.52),(.37,.60),(.405,.66),(.405,.72),(.36,.74),(.27,.73),(.245,.66),(.24,.05),(0,.05)],'bronze',60,ax='x'); braises(.232,.46)
                for x,r in((-.15,.342),(.15,.337),(.69,.41)): torus(r,.015,'fonte',ax='x',x=x,seg=56)
                for i in range(12):
                    with T(rx=i*30): prism(ogive(.11,.22,6),.016,'fonte',b=.004,x=.235,z=.302,rz=-90)
            for s in(-1,1):
                with T(x=-.56,y=s*.44,z=.12): lathe([(.11,0),(.09,.5),(.075,.95),(.10,.97),(.10,1.02),(.06,1.03),(.055,.9),(0,.9)],'fonte',20); torus(.092,.014,'bronze',z=.94); cyl(.052,.02,'brulant',z=.985)
        return dict(muz=(.50,1.40),el=55)
    if (rg,v)==(4,'B'):
        tourelle_got(-.06,.66)
        with T(z=.30):
            flasques(.42,'peintgris',.56,.52,.08)
            with T(x=.02,z=.50,ry=-54):
                box(.30,.66,.62,'peintgris',x=-.24,b=.03); [bolt(.022,'acier',x=-.38,y=y,z=z,ry=-90) for y in(-.26,.26) for z in(-.24,.24)]
                for y in(-.16,.16):
                    for z in(-.155,.155): lathe([(0,-.1),(.135,-.1),(.135,.10),(.122,.12),(.122,.62),(.142,.64),(.142,.72),(.105,.73),(.098,.70),(.096,.1),(0,.1)],'acierbleu',32,ax='x',y=y,z=z); torus(.128,.014,'bronze',ax='x',x=.36,y=y,z=z,seg=28)
                box(.07,.60,.58,'acier',x=.24,b=.02)
        obus_deb([(-.60,-.44),(-.66,.44)],.40,.08)
        return dict(muz=(.48,1.30),el=54,n=4)
    if (rg,v)==(5,'B'):
        tourelle_got(-.08,.68)
        with T(z=.28):
            for s in(-1,1): prism([(-.62,0),(.56,0),(.50,.18),(.16,.62),(0,.70),(-.16,.62),(-.56,.18)],.10,'fonte',b=.012,y=s*.42,rx=90,holes=[[(a-.32,b*.55+.05) for a,b in ogive(.20,.36,7)],[(a+.28,b*.55+.05) for a,b in ogive(.20,.36,7)]]); tube(.15,.09,.12,'bronze',ax='y',y=s*.42,z=.50,seg=36)
            with T(x=.0,z=.54,ry=-46):
                lathe([(0,-.62),(.08,-.62),(.10,-.56),(.07,-.52),(.20,-.50),(.33,-.40),(.365,-.24),(.36,.0),(.30,.24),(.24,.60),(.225,1.00),(.27,1.04),(.28,1.12),(.26,1.17),(.17,1.17),(.155,1.1),(.15,.2),(0,.2)],'acierbleu',56,ax='x'); [tube(r,r*.7,.07,'bronze',ax='x',x=x,seg=48) for x,r in((-.10,.385),(.20,.33),(.60,.262))]; torus(.265,.016,'bronze',ax='x',x=1.08,seg=40)
                [cyl(.02,.5,'laiton',ax='x',x=.05+.0,y=s*.37,z=.08) for s in(-1,1)]
        obus_deb([(-.72,-.36)],.50,.12,'obusnoir')
        return dict(muz=(.80,1.62),el=46)
    # 6B canon de la Lune
    with T(z=-.02):
        lathe([(.80,0),(.84,.02),(.84,.09),(.74,.13),(0,.13)],'fonte',56); torus(.81,.02,'bronze',z=.055)
        for s in(-1,1):
            with T(y=s*.42,z=.12):
                prism([(-.66,0),(.60,0),(.54,.20),(.24,.40),(.14,.86),(0,1.08),(-.14,.86),(-.24,.40),(-.60,.20)],.10,'fonte',b=.014,rx=90,holes=[[(a-.34,b*.5+.05) for a,b in ogive(.24,.42,7)],[(a+.32,b*.5+.05) for a,b in ogive(.24,.42,7)]]); [prism([(a+x,b*.5+.07) for a,b in ogive(.21,.38,7)],.02,'vitrail',b=0,rx=90) for x in(-.34,.32)]
                tube(.20,.12,.13,'bronze',ax='y',z=.58,seg=40); 
                with T(z=1.05,sc=.5): pinacle(.9,.09)
        with T(z=.70,ry=-50):
            lathe([(0,-.52),(.16,-.52),(.28,-.44),(.32,-.30),(.32,.10),(.27,.14),(.27,.62),(.225,.66),(.225,1.12),(.185,1.16),(.185,1.62),(.22,1.66),(.235,1.74),(.21,1.80),(.13,1.80),(.12,1.7),(.115,.2),(0,.2)],'acierbleu',56,ax='x')
            for x,r in((-.20,.338),(.0,.338),(.14,.33),(.38,.285),(.62,.28),(.90,.24),(1.13,.235),(1.40,.20),(1.70,.24)): torus(r,.017,'bronze',ax='x',x=x,seg=48)
            for x,r in((.26,.272),(.76,.227),(1.27,.187)): tube(r+.012,r*.8,.05,'vitrail',ax='x',x=x,seg=40)
            prism([(.20*math.cos(rad(t)),.20*math.sin(rad(t))) for t in range(60,301,12)]+[(.06+.15*math.cos(rad(t)),.15*math.sin(rad(t))) for t in range(290,69,-12)],.05,'laiton',b=.006,x=-.62,rx=90)
    return dict(muz=(1.18,2.06),el=50)
# ---------------------------------------------------------------- PHARE
def optique(r,L,mat='peintgris',vit='lampe',ann='laiton'):    # projecteur : tambour, lentille à échelons
    lathe([(0,-L),(r*.55,-L),(r*.92,-L*.55),(r,-L*.2),(r,L*.3),(r*1.08,L*.32),(r*1.08,L*.46),(r*.96,L*.47),(r*.94,L*.36),(0,L*.36)],mat,44,ax='x'); cyl(r*.93,.02,vit,ax='x',x=L*.37)
    for k in(.30,.55,.80): torus(r*k,.012,'verren' if 0 else ann,ax='x',x=L*.40,seg=36)
    torus(r*1.08,.018,ann,ax='x',x=L*.40,seg=40); [cyl(.018,.05,'fonte',ax='x',x=-L*.3,y=r*.98*math.cos(a),z=r*.98*math.sin(a)) for a in(.8,1.57,2.34)]
def lampadaire(h,mat='fonte'): lathe([(.17,0),(.17,.05),(.11,.10),(.08,.22),(.05,.30),(.042,h-.05),(.07,h-.02),(.07,h),(0,h)],mat,20)
def lant_verre(r,h,mat='laitonv',n=6):
    lathe([(r*.7,0),(r*.8,.02),(r*.8,.05),(0,.05)],mat,n); lathe([(r*.62,.05),(r,h),(0,h)],'lampe',n); [pipe([(r*.66*math.cos(a),r*.66*math.sin(a),.05),(r*1.04*math.cos(a),r*1.04*math.sin(a),h)],.012,mat,raw=True) for a in [2*pi*i/n for i in range(n)]]
    lathe([(r*1.18,h),(r*1.18,h+.03),(r*.6,h+.14),(r*.2,h+.20),(r*.1,h+.27),(0,h+.28)],mat,n,20)
def fut_phare(h,r,mat='peintgris'):
    lathe([(r*1.25,0),(r*1.25,.06),(r*1.08,.12),(r*.86,h-.08),(r*1.15,h-.03),(r*1.18,h),(0,h)],mat,40); [torus(r*(1.08-.22*k),.014,'acier',z=.12+(h-.2)*k,seg=40) for k in(.0,.5)]
def phare(rg,v=None):
    if rg==1:
        lampadaire(.92); 
        for a in(60,180,300): pipe([(0,0,.55),(.42*math.cos(rad(a)),.42*math.sin(rad(a)),.02)],.022,'bois')
        with T(z=.92): 
            with T(x=.02): lant_verre(.15,.26)
            prism([(-.26,-.02),(.26,-.02),(.22,.34),(0,.42),(-.22,.34)],.02,'peintbleu',b=.004,rx=90,rz=90,x=-.17); pipe([(-.17,0,.1),(-.05,0,.02)],.016,'rouille')
        return dict(muz=(.10,1.06))
    if rg==2:
        lampadaire(.90); box(.07,.86,.06,'fonte',z=.88,b=.01); [box(.05,.30,.04,'fonte',y=s*.16,z=.76,rx=35*s) for s in(-1,1)]
        for a in(60,180,300): pipe([(0,0,.5),(.40*math.cos(rad(a)),.40*math.sin(rad(a)),.02)],.024,'peintgris')
        for s in(-1,1):
            with T(y=s*.36,z=.92): lant_verre(.15,.26,'laiton'); prism([(-.21,-.02),(.21,-.02),(.18,.32),(0,.38),(-.18,.32)],.022,'peintgris',b=.004,rx=90,rz=90,x=-.17)
        return dict(muz=(.10,1.06),n=2,dy=.36)
    if rg==3:
        fut_phare(.72,.36); 
        for a in range(0,360,45): 
            with T(rz=a+20): box(.02,.11,.16,'verren',x=.372,z=.40,ry=-7,b=.004)
        with T(z=.72):
            tube(.44,.34,.04,'acier',z=.0); [cyl(.012,.18,'acier',x=.42*math.cos(a),y=.42*math.sin(a),z=.10) for a in [i*pi/6 for i in range(12)]]; torus(.42,.012,'acier',z=.19)
            cyl(.27,.44,'lampe',z=.27); [torus(.275,.014,'laiton',z=.08+k*.075,seg=40) for k in range(6)]; [cyl(.016,.46,'laiton',x=.285*math.cos(a),y=.285*math.sin(a),z=.27) for a in [i*pi/4 for i in range(8)]]
            prism([(-.30,0),(.30,0),(.30,.46),(-.30,.46)],.03,'peintgris',b=.006,rx=90,rz=90,x=-.27,z=.04); lathe([(.34,.49),(.36,.51),(.33,.56),(.20,.70),(.05,.76),(.04,.84),(0,.85)],'peintgris',40)
        return dict(muz=(.30,1.0))
    if rg>=4 and v=='A':
        n=rg-3; tourelle_got(0,.52 if n<3 else .58)
        for s in(-1,1): prism([(-.26,0),(.26,0),(.13,.62),(0,.78),(-.13,.62)],.07,'fonte',b=.01,y=s*(.50 if n<3 else .60),z=.36,rx=90,holes=[[(a,b*.7+.06) for a,b in ogive(.22,.42,7)]])
        with T(z=.92):
            if n==1:
                with T(ry=-4): optique(.40,.52,'peintgris'); [box(.30,.05,.03,'fonte',x=-.1,z=.42+.03*k,b=.004) for k in range(3)]
            elif n==2:
                for z in(-.20,.24):
                    with T(z=z+.02,ry=-4): optique(.30 if z<0 else .26,.46,'bronze')
                box(.22,.94,.10,'fonte',x=-.10,z=.02,b=.02); 
                with T(x=-.16,z=.46): fleche(.62,.17)
            else:
                for y,z in((-.30,-.08),(.30,-.08),(0,.40)):
                    with T(y=y,z=z,ry=-4): optique(.27,.44,'bronze')
                box(.22,1.12,.12,'fonte',x=-.12,z=.08,b=.02)
                with T(x=-.20,z=.10):
                    STACK.append(STACK[-1]@AX['x']); tube(.70,.62,.05,'bronze',seg=56); 
                    for i,c in ring(16,.70): 
                        with c: lathe([(.04,0),(.03,.10),(0,.26)],'laiton',8,ry=90)
                    STACK.pop()
                with T(x=-.30,z=.10): fleche(1.25,.22)
        return dict(muz=(.30,1.0 if n==1 else 1.02),n=n)
    n=rg-3
    if n==1:
        tourelle_got(0,.52)
        with T(z=.36): lanternon(.42,.72,()); cyl(.24,.60,'lampe',z=.34)
        with T(z=.36): fleche(.60,.40,.76)
        return dict(muz=(0,.90),fixe=1)
    if n==2:
        tourelle_got(0,.54)
        with T(z=.36): 
            lanternon(.40,.74,()); cyl(.24,.62,'lampe',z=.36); fleche(.72,.38,.78)
            for i,c in ring(8,0,0,a0=22.5):
                with c: pipe([(.46,0,.76),(.74,0,.98),(.78,0,1.30),(.60,0,1.56)],.022,'bronze',rf=.2); ball(.055,'lampe',14,x=.60,z=1.60); lathe([(.05,0),(.07,.03),(0,.10)],'bronze',10,x=.60,z=1.63)
            torus(.755,.016,'bronze',z=1.12)
        return dict(muz=(0,.94),fixe=1)
    tourelle_got(0,.56)
    with T(z=.36):
        lanternon(.40,.66,()); cyl(.24,.56,'lampe',z=.33); lathe([(.36,.70),(.20,.86),(.13,1.02),(.13,1.10),(0,1.10)],'fonte',8,20,rz=22.5)
        with T(z=1.62,ry=-22):   # la grande rosace
            STACK.append(STACK[-1]@AX['x'])
            tube(.66,.56,.10,'fonte',seg=64,b=.015); torus(.61,.024,'bronze',z=.055); cyl(.56,.02,'vitrail',z=0); cyl(.17,.05,'lampe',z=.01); torus(.18,.022,'bronze',z=.045)
            for i,c in ring(12):
                with c: box(.40,.018,.05,'fonte',x=.36,z=.02,b=.004); torus(.085,.014,'fonte',x=.46,z=.035,seg=18,n=6)
            for i,c in ring(24,.66):
                with c: lathe([(.035,0),(.022,.10),(0,.30 if i%2 else .20)],'laiton',8,ry=90)
            STACK.pop()
        for s in(-1,1): 
            with T(y=s*.34,z=.72): pinacle(.8,.06)
    return dict(muz=(.05,1.98),fixe=1)
# ---------------------------------------------------------------- TESLA (ne tourne pas : une seule image par forme)
def bobine(r,h,z=0,mat='cuivre',tours=None,socle='noyer'):     # bobine secondaire + primaire en spirale
    cyl(r*1.12,.05,socle,z=z+.025); cyl(r*.86,h,'verren',z=z+h/2+.03); n=tours or int(h/.034)
    for i in range(n): torus(r,.0125,mat,z=z+.06+i*(h-.06)/n,seg=28,n=6)
    cyl(r*1.12,.04,'laiton',z=z+h+.04)
def tore(R_,r,z,mat='nickel'): torus(R_,r,mat,z=z,seg=56,n=16); cyl(R_*.96,.03,'acier',z=z); 
def isolateur(h,r,z=0,x=0,y=0): 
    with T(x=x,y=y,z=z): [lathe([(0,k*h/4),(r,k*h/4+.01),(r*.55,(k+.8)*h/4),(0,(k+.8)*h/4)],'email',20) for k in range(4)]
def bouteille(x,y,z=0): cyl(.075,.22,'verre',x=x,y=y,z=z+.11); cyl(.066,.13,'laiton',x=x,y=y,z=z+.075); cyl(.012,.14,'laiton',x=x,y=y,z=z+.27); ball(.03,'laiton',12,x=x,y=y,z=z+.35)
def treillis(h,w0,w1,mat='peintgris',n=4):
    for i in range(4):
        with T(rz=i*90):
            P=[(w0+(w1-w0)*k/n,-(w0+(w1-w0)*k/n),h*k/n) for k in range(n+1)]; pipe([P[0],P[-1]],.030,mat,raw=True)
            for k in range(n):
                a,b=P[k],P[k+1]; pipe([(a[0],a[1],a[2]),(b[0],-b[1],b[2])],.014,mat,raw=True); pipe([(a[0],-a[1],a[2]),(b[0],b[1],b[2])],.014,mat,raw=True); box(.03,2*b[0],.03,mat,x=b[0],z=b[2],b=.004); rivet(.02,'acier',x=b[0]+.015,y=b[1],z=b[2],ry=90)
def tesla(rg,v=None):
    if rg==1:
        caisse(.72,.60,.26,'',z=.14,rz=8); bobine(.17,.62,.27); 
        for k in range(4): torus(.24+.035*k,.014,'cuivre',z=.32+.018*k,seg=36,n=6)
        cyl(.02,.14,'laiton',z=1.0); ball(.115,'laitonv',24,z=1.13); bouteille(-.50,-.28); bouteille(-.62,-.06); bouteille(.52,.34); pipe([(-.50,-.28,.35),(-.3,-.2,.5),(-.15,-.05,.36)],.012,'caout'); pipe([(.52,.34,.35),(.4,.2,.45),(.16,.08,.36)],.012,'caout')
        return dict(top=[(0,0,1.16)],fixe=1)
    if rg==2:
        box(1.2,.56,.16,'peintgris',z=.08,b=.02); [rivet(.02,'acier',x=x,y=y,z=.16) for x in(-.5,0,.5) for y in(-.22,.22)]
        for s in(-1,1):
            with T(x=s*.33): bobine(.17,.72,.16); [torus(.23+.032*k,.014,'cuivre',z=.20+.02*k,seg=32,n=6) for k in range(3)]; cyl(.02,.10,'laiton',z=.98); tore(.13,.05,1.05); ball(.06,'laiton',16,z=1.12)
        bouteille(0,-.42); bouteille(.2,.44); bouteille(-.2,.44); pipe([(-.33,0,1.14),(0,0,1.22),(.33,0,1.14)],.012,'cuivre')
        return dict(top=[(-.33,0,1.12),(.33,0,1.12)],fixe=1)
    if rg==3:
        treillis(1.05,.46,.22); bobine(.15,.86,.05); cyl(.30,.05,'acier',z=1.06); cyl(.05,.16,'laiton',z=1.14); tore(.36,.095,1.24); ball(.12,'nickel',24,z=1.36)
        for a in(45,135,225,315): isolateur(.26,.07,0,.68*math.cos(rad(a)),.68*math.sin(rad(a))); pipe([(.68*math.cos(rad(a)),.68*math.sin(rad(a)),.27),(.5*math.cos(rad(a)),.5*math.sin(rad(a)),.5),(.2*math.cos(rad(a)),.2*math.sin(rad(a)),.52)],.014,'cuivre')
        return dict(top=[(0,0,1.40)],fixe=1)
    if v=='A':
        n=rg-3; tourelle_got(-.06,.60); h=.95+.12*n
        with T(z=.28):
            treillis(h,.34,.16,'fonte'); bobine(.13,h-.12,.04,'cuivre'); cyl(.05,.14,'laiton',z=h+.06); tore(.30+.02*n,.085,h+.16); ball(.10,'lampe' if n>1 else 'nickel',20,z=h+.29)
            m=8; Rk=.66
            for i,c in ring(m,0,0,a0=22.5):       # la cage
                with c: pipe([(Rk,0,-.02),(Rk+.05,0,h*.45),(Rk*.92,0,h*.85),(Rk*.5,0,h+.42),(.06,0,h+.62)],.020,'bronze' if i%2 else 'fonte',rf=.3); isolateur(.16,.055,0,Rk,0)
            for z,r in((h*.45,Rk+.045),(h*.85,Rk*.92)): torus(r,.014,'cuivre',z=z,seg=56,n=6)
            if n==1: fl=.62
            lathe([(0,h+.58),(.07,h+.62),(.03,h+.67),(.05,h+.70),(.012,h+.76),(.010,h+.95),(0,h+.97)],'bronze',12)
            if n>=2:
                for i,c in ring(8,0,0):
                    with c: pipe([(Rk*.80,0,h*.95),(Rk*1.02,0,h*1.12),(Rk*1.08,0,h*1.42)],.018,'fonte',rf=.12); lathe([(.028,0),(.012,.12),(0,.20)],'cuivre',8,x=Rk*1.08,z=h*1.41)
            if n==3:    # l'oeil : anneaux de cardan
                with T(z=h+.96):
                    ball(.155,'lampe',28); 
                    for q,(rx,ry,r) in enumerate(((68,0,.30),(20,62,.37),(-38,-30,.44))): torus(r,.024,'bronze' if q%2 else 'cuivre',rx=rx,ry=ry,seg=56,n=8)
        return dict(top=[(0,0,.28+h+(.96 if n==3 else .30))],fixe=1)
    n=rg-3; tourelle_got(-.06,.60)
    with T(z=.28):
        if n==1:
            treillis(.72,.36,.24,'fonte'); bobine(.14,.62,.04); cyl(.34,.05,'bronze',z=.74)
            for s in(-1,1): 
                isolateur(.18,.08,.76,s*.18); pipe([(s*.18,0,.94),(s*.13,0,1.10),(s*.20,0,1.42),(s*.46,0,1.80)],.030,'cuivre',rf=.3); ball(.055,'lampe',14,x=s*.46,z=1.82)
            return dict(top=[(-.46,0,2.10),(.46,0,2.10)],fixe=1,corne=1)
        if n==2:
            lathe([(.44,0),(.46,.04),(.30,.12),(.24,.34),(.30,.42),(.34,.46),(0,.46)],'fonte',8,20,rz=22.5); [prism(ogive(.16,.24,6),.02,'vitrail',b=0,rx=90,rz=90,x=.27*math.cos(a),y=.27*math.sin(a),z=.10) for a in()]
            ball(.42,'verre',40,z=.92); ball(.17,'lampe',24,z=.92); cyl(.03,.42,'laiton',z=.66)
            for i,c in ring(4,0,0,a0=45):
                with c: pipe([(.40,0,.42),(.56,0,.70),(.54,0,1.10),(.30,0,1.40),(.05,0,1.52)],.032,'fonte',rf=.3); pipe([(.40,0,.40),(.62,0,.34),(.70,0,.02)],.026,'cuivre'); isolateur(.16,.06,0,.70,0)
            torus(.43,.022,'bronze',z=.92,seg=60); tore(.16,.05,1.50); ball(.075,'nickel',16,z=1.58)
            return dict(top=[(0,0,1.22)],fixe=1)
        lanternon(.34,.52,()); lathe([(.36,.56),(.22,.68),(.16,.86),(.16,.92),(0,.92)],'fonte',8,20,rz=22.5); bobine(.125,.62,.90); cyl(.04,.10,'laiton',z=1.62)
        for k,(r,q) in enumerate(((.34,.075),(.25,.06),(.16,.05))): tore(r,q,1.70+.15*k)
        ball(.09,'lampe',20,z=2.12)
        for i,c in ring(8,0,0,a0=22.5):
            with c:
                with T(x=.62): bobine(.075,.46,.0,'cuivre',12,'fonte'); cyl(.014,.08,'laiton',z=.55); tore(.085,.030,.60,'nickel'); ball(.034,'lampe',12,z=.66)
                pipe([(.62,0,.50),(.50,0,.74),(.18,0,.90)],.016,'bronze')
    return dict(top=[(0,0,2.42)]+[(.62*math.cos(rad(22.5+45*i)),.62*math.sin(rad(22.5+45*i)),.96) for i in range(8)],fixe=1)
