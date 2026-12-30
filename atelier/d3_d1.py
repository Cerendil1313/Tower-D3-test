from lib import *
# ---------- 1. FORT CUIRASSE ----------
def socle_granit(r=1.28,n=9):
    for lv,(rr,h,z) in enumerate(((r,.24,.0),(r-.13,.22,.24))):
        for i,c in ring(n,0,0,a0=lv*20):
            a=pi/n*.97; ri=.55
            pts=[(ri*math.cos(-a),ri*math.sin(-a))]+[(rr*math.cos(t),rr*math.sin(t)) for t in(-a,-a/3,a/3,a)]+[(ri*math.cos(a),ri*math.sin(a))]
            with c: prism(pts,h-.008,'granit',b=.022,z=z+h/2)
def avant_cuirasse(r,z):
    lathe([(r-.32,z),(r,z),(r+.01,z+.03),(r-.02,z+.1),(r-.12,z+.21),(r-.17,z+.23),(r-.3,z+.23)],'peintgris',72)
    for i,c in ring(20,r-.055,z+.155):
        with c: cyl(.034,.03,'acier',ry=35); bolt(.024,'acier',x=.012,z=.018,ry=35)
def mitr():
    socle_granit(); avant_cuirasse(1.1,.46)
    with T(z=.66):
        lathe([(.8,0),(.83,.03),(.83,.12),(.79,.15)],'acier',72)
        # coupole : tole epaisse en calotte
        prof=[(.79,.13)]+[(.79*math.cos(rad(t))**.8,.15+.60*math.sin(rad(t))) for t in range(4,84,8)]+[(.1,.752),(0,.752)]
        lathe(prof,'peintgris',80,50)
        for i,c in ring(8,0,0,a0=22.5):   # couvre-joints rivetes
            with c:
                P=[(.8*math.cos(rad(t))**.8,0,.15+.605*math.sin(rad(t))) for t in range(4,78,6)]
                for (a,_,b),(e,_,f) in zip(P,P[1:]):
                    d=math.hypot(e-a,f-b); box(d*1.12,.075,.022,'peintgris',b=.004,x=(a+e)/2,z=(b+f)/2,ry=-math.degrees(math.atan2(f-b,e-a)))
                    for s in(-.024,.024): rivet(.0095,'acier',x=(a+e)/2+.008,y=s,z=(b+f)/2+.008,ry=90-math.degrees(math.atan2(f-b,-(e-a)))+0)
        # masque + canons jumeles a ailettes
        with T(x=.60,z=.36,ry=-5):
            prism([(-.30,-.19),(.30,-.19),(.33,.02),(.22,.21),(-.22,.21),(-.33,.02)],.34,'acier',b=.03,ry=90,rz=0,rx=0) if False else None
            box(.36,.62,.40,'peintgris',b=.05); box(.10,.50,.28,'acier',b=.02,x=.18)
            for sx in(-1,1):
                for sz in(-1,1): bolt(.026,'acier',x=.19,y=sx*.265,z=sz*.155,ry=90)
            for y in(-.125,.125):
                with T(x=.2,y=y):
                    cyl(.078,.16,'acier',ax='x',x=.06); cyl(.036,1.02,'acierbleu',ax='x',x=.52)
                    for k in range(17): cyl(.066-.0008*k,.011,'fonte',ax='x',x=.18+k*.027,b=.002)
                    tube(.05,.028,.13,'acier',ax='x',x=1.03); cyl(.027,.02,'caout',ax='x',x=1.06); cyl(.046,.03,'laiton',ax='x',x=.70)
            box(.05,.12,.05,'verren',x=.185,z=.13,b=.01)
        # tourelleau : periscope, trappe, ventilateur
        with T(x=-.2,z=.70,ry=-12):
            cyl(.23,.07,'acier',z=.0); lathe([(.2,.03),(.19,.075),(.1,.1),(0,.105)],'peintgris',48)
            box(.16,.05,.035,'acier',x=-.22,z=.04); torus(.05,.011,'acier',z=.125,rx=90); 
            for i,c in ring(10,.21,.04): 
                with c: rivet(.012,'acier')
        with T(x=.17,y=.27,z=.62):
            cyl(.045,.36,'laitonv',z=.1); box(.1,.1,.11,'peintgris',z=.30,b=.02); cyl(.032,.03,'verren',ax='x',x=.05,z=.30); torus(.034,.008,'laiton',ax='x',x=.055,z=.30)
        with T(x=-.05,y=-.36,z=.58,rx=28):
            cyl(.05,.14,'peintgris',z=.05); lathe([(.05,.11),(.12,.10),(.125,.125),(.07,.17),(0,.18)],'peintgris',36)
        pipe([(-.55,-.42,.42),(-.62,-.48,.56),(-.62,.48,.56),(-.55,.42,.42)],.014,'acier')
        for a,b in((-28,34),(-70,50),(-95,22),(-48,16),(30,40)):
            with T(rz=a): torus(.026,.010,'acier',x=.80*math.cos(rad(b))**.8+.0,z=.15+.60*math.sin(rad(b)),ry=90-b,seg=14,n=6); cyl(.02,.012,'fonte',x=.80*math.cos(rad(b))**.8,z=.15+.60*math.sin(rad(b)),ry=90-b,seg=12)
        text('M 12',.17,'blanc',rz=-62,x=.30,y=-.575,z=.35,rx=62)
    # caisse a munitions blindee et conduits
    with T(rz=118):
        box(.34,.42,.30,'peintgris',x=1.0,z=.62,b=.03); box(.37,.45,.05,'acier',x=1.0,z=.785); 
        for y in(-.15,.15): cyl(.02,.09,'laiton',ax='y',x=1.19,y=y,z=.765)
        pipe([(.9,.1,.8),(.85,.1,.98),(.6,.05,1.0)],.045,'acier')
def mort():
    socle_granit(1.36,10); avant_cuirasse(1.2,.46)
    with T(z=.66):
        tube(.98,.80,.10,'acier',z=.03,seg=72,b=.02)
        # parapet cuirasse ouvert
        for i,c in ring(7,0,0,a0=62,arc=236):
            a=rad(18.6); pts=[(.76*math.cos(-a),.76*math.sin(-a)),(.94*math.cos(-a),.94*math.sin(-a)),(.955,0),(.94*math.cos(a),.94*math.sin(a)),(.76*math.cos(a),.76*math.sin(a)),(.77,0)]
            with c:
                prism(pts,.44,'peintgris',b=.02,z=.28)
                for z in(.13,.43):
                    for t in(-13,-4,5,14): 
                        with T(rz=t): rivet(.017,'acier',x=.945,z=z,ry=90)
        # affut
        for s in(-1,1):
            prism([(-.62,0),(.42,0),(.36,.18),(.14,.62),(-.06,.66),(-.24,.52),(-.60,.16)],.09,'peintgris',b=.014,y=s*.36,rx=90,holes=[circ(.075,16,-.3,.2),circ(.06,16,.15,.17)])
            cyl(.13,.14,'acier',ax='y',y=s*.42,x=.02,z=.52); cyl(.07,.18,'laiton',ax='y',y=s*.43,x=.02,z=.52)
            for t in range(6): bolt(.017,'acier',x=.02+.1*math.cos(t*1.047),y=s*.495,z=.52+.1*math.sin(t*1.047),rx=90)
            for x in(-.5,-.2,.1,.33): bolt(.024,'acier',x=x,y=s*.415,z=.06,rx=90)
        with T(x=.02,z=.52,ry=-56):
            # tube fretté 270
            lathe([(0,-.50),(.24,-.50),(.27,-.47),(.29,-.40),(.29,.02),(.265,.06),(.265,.34),(.24,.38),(.232,.86),(.262,.90),(.27,.95),(.262,1.0),(.20,1.01),(.175,.985),(.17,.4),(0,.4)],'acierbleu',64,ax='x')
            for x in(-.3,-.12,.2,.44): tube(.302 if x<.1 else .28 if x<.3 else .252,.2,.05,'acier',ax='x',x=x,seg=64)
            for s in(-1,1):   # freins de recul
                cyl(.062,.82,'acier',ax='x',x=.12,y=s*.2,z=-.235); cyl(.036,.4,'nickel',ax='x',x=.62,y=s*.2,z=-.235); cyl(.07,.05,'laiton',ax='x',x=.5,y=s*.2,z=-.235); cyl(.07,.05,'laiton',ax='x',x=-.26,y=s*.2,z=-.235)
            box(.10,.52,.12,'peintgris',x=.80,z=-.235); box(.7,.44,.05,'peintgris',x=.08,z=-.30)
            # culasse
            cyl(.2,.1,'acier',ax='x',x=-.53); 
            for i,c in ring(8,.15): 
                with T(x=-.585): 
                    STACK.append(STACK[-1]@AX['x'])
                    with c: bolt(.02,'laiton')
                    STACK.pop()
            pipe([(-.58,0,0),(-.66,0,.02),(-.66,.02,.2)],.018,'laiton'); ball(.034,'laiton',x=-.66,y=.02,z=.22)
        # secteur dente + volant
        prism([(.42*math.cos(rad(t)),.42*math.sin(rad(t))) for t in range(195,300,7)]+[(.36*math.cos(rad(t)),.36*math.sin(rad(t))) for t in range(299,194,-7)],.05,'laitonv',b=.004,x=.02,z=.52,y=-.30,rx=90)
        with T(x=-.42,y=-.47,z=.42): torus(.13,.014,'laiton',ax='y'); cyl(.03,.12,'acier',ax='y'); [box(.25,.012,.02,'laiton',ry=a) for a in(0,60,120)]
    # potence et obus suspendu
    with T(rz=128):
        with T(x=1.02,z=.66):
            cyl(.06,1.25,'peintgris',z=.62); cyl(.10,.08,'acier',z=.03); cyl(.075,.07,'laiton',z=1.24)
            with T(z=1.2,rz=172):
                box(.86,.055,.09,'peintgris',x=.36,b=.01); box(.60,.035,.05,'peintgris',x=.27,z=-.2,ry=34); cyl(.075,.05,'acier',ax='y',x=.76,z=-.02); chain((.76,0,-.08),(.76,0,-.36),.02,'acier')
                with T(x=.76,z=-.92): shell(.50,.105); torus(.03,.009,'acier',ax='y',z=.53)
    for i,c in ring(4,1.02,.69,a0=196,arc=54):
        with c: shell(.40,.082)
