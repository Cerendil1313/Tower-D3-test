from lib import *
# ---------- 2. TRANCHEE ----------
def tertre(r,h):
    def mk():
        bm=bmesh.new(); n=90;m=26; rows=[]
        for j in range(m+1):
            t=j/m; rows.append([])
            for i in range(n):
                a=2*pi*i/n; rr=r*(1-t); q=noise.fractal(Vector((math.cos(a)*rr*2.2,math.sin(a)*rr*2.2,3)),1,2,5)
                rows[-1].append(bm.verts.new((rr*math.cos(a)*(1+.07*q),rr*math.sin(a)*(1+.07*q),-.03+h*min(1,(t*3.4))**.7*(1+.25*q))))
        for a,b in zip(rows,rows[1:]):
            for i in range(n):
                try: bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
                except Exception: pass
        return fin(bm,80)
    place(mk(),'boue')
def plancher(w,l,z,rz=0,n=8):
    with T(z=z,rz=rz):
        for i in range(n): box(l*R.uniform(.96,1.03),w/n*.93,.055,'bois',b=.008,y=-w/2+w/n*(i+.5),x=R.uniform(-.03,.03),z=R.uniform(-.006,.006),rz=R.uniform(-.8,.8))
        for x in(-l*.38,l*.38):
            for i in range(n):
                for s in(-.03,.03): rivet(.013,'rouille',x=x+s,y=-w/2+w/n*(i+.5),z=.03)
def caisse(sx,sy,sz,t='',**k):
    with T(**k):
        n=3
        for i in range(n):
            h=sz/n*.95; z=-sz/2+sz/n*(i+.5)
            for s in(-1,1): box(sx,.025,h,'bois',b=.004,y=s*sy/2,z=z); box(.025,sy,h,'bois',b=.004,x=s*sx/2,z=z)
        for i in range(3): box(sx,sy/3*.95,.025,'bois',b=.004,y=-sy/2+sy/3*(i+.5),z=sz/2)
        for x in(-.36,.36): box(.05,sy+.05,sz+.02,'bois',b=.004,x=x*sx)
        for x in(-1,1):
            for y in(-1,1): box(.05,.05,sz+.05,'peintolive',b=.004,x=x*sx/2,y=y*sy/2)
        if t: text(t,sz*.34,'blanc',y=-sy/2-.015,rx=90)
        pipe(sag((sx/2+.01,-.08,0),(sx/2+.01,.08,0),.05),.009,'toile',raw=True)
def poteau_barbele(P):
    for x,y,h,t in P: cyl(.032,h,'bois',x=x,y=y,z=h/2-.05,ry=t,rx=t*.6)
    for (x,y,h,t),(u,v,k,w) in zip(P,P[1:]):
        for f in(.45,.85):
            Q=sag((x,y,h*f),(u,v,k*f),.05,14); pipe([(a.x+.012*math.sin(i*2.1),a.y,a.z+.012*math.cos(i*2.1)) for i,a in enumerate(Q)],.006,'rouille',raw=True,seg=2)
            for a in Q[1:-1]:
                for s in(-1,1): cyl(.004,.075,'rouille',x=a.x,y=a.y,z=a.z,rx=45*s,ry=40*s,seg=5)
def lanterne(**k):
    with T(**k):
        cyl(.06,.03,'laitonv',z=0); cyl(.045,.12,'flamme',z=.08,r2=.03); 
        for i,c in ring(4,.055): 
            with c: cyl(.006,.15,'acier',z=.08)
        lathe([(.07,.155),(.05,.19),(.02,.21),(0,.21)],'laitonv',24); torus(.035,.005,'acier',z=.24,ax='y'); light_pt(.0,-.12,.1,(1,.6,.25),16,.06)
def mitr():
    tertre(1.5,.20); plancher(1.7,1.8,.24)
    wall(9,1.12,42,318,3,.24,skip={(0,2),(8,2),(1,2)}); 
    wall(3,1.16,-36,40,1,.24)
    # affut trepied
    with T(z=.27):
        for a in(35,-35,180): 
            pipe([(.0,0,.56),(.62*math.cos(rad(a)),.62*math.sin(rad(a)),.03)],.035,'peintolive'); cyl(.09,.03,'peintolive',x=.62*math.cos(rad(a)),y=.62*math.sin(rad(a)),z=.02)
        torus(.33,.016,'peintolive',z=.26); cyl(.085,.22,'peintolive',z=.58); tube(.12,.05,.05,'laitonv',z=.70)
        prism([(.2*math.cos(rad(t)),.2*math.sin(rad(t))) for t in range(150,211,10)]+[(.26*math.cos(rad(t)),.26*math.sin(rad(t))) for t in range(210,149,-10)],.025,'laitonv',b=.003,z=.70)
        with T(z=.86,ry=-3):
            # manchon a eau ondule
            for k in range(26): tube(.108,.09,.0225,'peintolive',ax='x',x=.22+k*.0262,b=.007,seg=36)
            cyl(.098,.70,'peintolive',ax='x',x=.55); cyl(.115,.05,'laiton',ax='x',x=.20); cyl(.112,.045,'laiton',ax='x',x=.91)
            lathe([(.03,0),(.034,.06),(.05,.10),(.075,.17),(.078,.19),(.04,.19),(.022,.05)],'acier',32,ax='x',x=.95)
            cyl(.022,.04,'laiton',x=.32,z=.12); cyl(.03,.02,'laiton',x=.32,z=.145,seg=8)
            # boite de culasse
            box(.52,.13,.20,'acier',x=-.07,z=0,b=.012); box(.50,.145,.03,'acier',x=-.07,z=.10,b=.006); box(.16,.21,.10,'laiton',x=.06,z=.035,b=.012)
            for x in(-.28,-.18,-.02,.12): 
                for z in(-.07,.065): bolt(.011,'acier',x=x,y=-.07,z=z,rx=90)
            pipe([(-.1,-.07,.0),(-.1,-.11,.0),(-.2,-.12,.05)],.011,'acier'); ball(.02,'noyer',x=-.2,y=-.12,z=.05)
            for s in(-1,1): cyl(.022,.17,'noyer',x=-.42,y=s*.07,z=0); 
            box(.05,.2,.02,'acier',x=-.38,z=.085); box(.05,.2,.02,'acier',x=-.38,z=-.085); prism([(0,0),(.05,0),(.04,.14),(.015,.14)],.01,'acier',b=.002,x=-.2,z=.11,rx=90)
            # bande de cartouches
            Q=[Vector(p) for p in fillet([(.06,-.10,.035),(.06,-.26,.05),(.06,-.40,-.12),(.06,-.42,-.42)],.16)]
            L=0; pts=[]
            for a,b in zip(Q,Q[1:]):
                n=max(1,round((b-a).length/.024)); pts+=[(a.lerp(b,i/n),b-a) for i in range(n)]
            for i,(p,d) in enumerate(pts):
                an=math.degrees(math.atan2(d.z,-d.y))
                with T(p.x,p.y,p.z,rx=-an):
                    cyl(.0085,.09,'laiton',ax='x',x=-.02,seg=10); cyl(.0075,.035,'cuivre',ax='x',x=.043,r2=.002,seg=10,b=.0005); box(.05,.026,.012,'toile',b=.002,x=-.02)
            with T(.06,-.44,-.56): box(.28,.17,.24,'peintolive',b=.012); box(.29,.03,.03,'acier',y=-.08,z=.1,b=.004); text('8mm',.07,'blanc',y=-.088,rx=90)
            # tuyau et bidon
            pipe([(.85,.09,-.04),(.85,.17,-.1),(.78,.24,-.5),(.62,.4,-.75)],.018,'caout',rf=.14)
            with T(.55,.47,-.72): cyl(.12,.26,'peintolive',z=0); cyl(.03,.05,'laiton',z=.15); [torus(.121,.007,'peintolive',z=z) for z in(-.06,.05)]
            # bouclier
            with T(x=.17,z=.0,ry=-9):
                for s in(-1,1):
                    prism([(s*.075,-.30),(s*.50,-.36),(s*.56,-.05),(s*.47,.30),(s*.075,.42)][::s],.028,'peintbleu',b=.005,ry=90,rz=0,rx=0,x=0) if False else None
                STACK.append(STACK[-1]@Matrix(((0,0,1,0),(1,0,0,0),(0,1,0,0),(0,0,0,1))))
                prism([(-.52,-.40),(.52,-.40),(.60,-.08),(.50,.34),(.22,.46),(-.22,.46),(-.50,.34),(-.60,-.08)],.026,'peintbleu',b=.006,holes=[[(-.13,-.13),(.13,-.13),(.13,.14),(-.13,.14)],[(.17,.22),(.33,.22),(.33,.265),(.17,.265)]])
                prism([(-.17,-.17),(.17,-.17),(.17,.18),(-.17,.18)],.03,'acier',b=.004,holes=[circ(.118,28)],z=.02)
                box(.2,.05,.03,'acier',x=.25,y=.30,z=.03,b=.004); 
                for x,y in((-.46,-.34),(.46,-.34),(-.53,-.08),(.53,-.08),(-.44,.30),(.44,.30),(-.18,.41),(.18,.41),(0,.41),(-.2,-.35),(.2,-.35)): rivet(.017,'peintbleu',x=x,y=y,z=.013)
                text('VII',.15,'blanc',x=-.33,y=.05,z=.016)
                STACK.pop()
    # tole ondulee, caisses, lanterne
    with T(rz=196):
        for s in(-.42,.42): cyl(.04,1.35,'bois',x=1.05,y=s,z=.66)
        def onde():
            bm=bmesh.new(); n=90;v=[]
            for z in(0,.5,1.0): v.append([bm.verts.new((.022*math.sin(i*.75)+.03*z*z,-.62+1.24*i/n,z)) for i in range(n+1)])
            for a,b in zip(v,v[1:]):
                for i in range(n): bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
            return fin(bm,80,False)
        o=place(onde(),'rouille',x=.80,z=1.33,ry=-62,sc=(1,1,.62)); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.008
        lanterne(x=.92,y=-.5,z=.98)
    caisse(.46,.28,.26,'BALLES',x=-.42,y=-.02,z=.40,rz=95); caisse(.42,.26,.2,'',x=-.45,y=.03,z=.64,rz=78)
    poteau_barbele([(1.42,-.75,.55,4),(1.62,0,.5,-6),(1.42,.72,.55,5)])
def mort():
    tertre(1.62,.18); plancher(1.9,2.0,.22,0,9); 
    wall(8,1.25,60,300,2,.22,skip={(4,1),(3,1)}); wall(3,1.28,-34,42,1,.22)
    for y in(-.42,.42): box(1.5,.17,.17,'bois',y=y,z=.34,b=.018); [bolt(.026,'rouille',x=x,y=y,z=.435) for x in(-.6,-.2,.3,.62)]
    for x in(-.62,.60): box(.17,1.1,.13,'bois',x=x,z=.47,b=.018)
    with T(z=.42):
        for s in(-1,1):
            prism([(-.50,0),(.46,0),(.44,.10),(.10,.52),(-.08,.52),(-.36,.12)],.05,'peintolive',b=.008,y=s*.31,rx=90,holes=[[(-.22,.10),(.20,.10),(.03,.34),(-.03,.34)]])
            for q in([(-.5,.03),(.46,.03)],[(.44,.10),(.10,.52)],[(-.36,.12),(-.08,.52)]):
                (a,b),(c,d)=q; box(math.hypot(c-a,d-b),.12,.022,'peintolive',b=.004,x=(a+c)/2,z=(b+d)/2,y=s*.31,ry=-math.degrees(math.atan2(d-b,c-a)))
            for x in(-.4,-.2,0,.2,.38): rivet(.02,'peintolive',x=x,y=s*.337,z=.055,rx=-90*s)
            cyl(.10,.09,'acier',ax='y',y=s*.36,x=.01,z=.46); cyl(.055,.12,'laitonv',ax='y',y=s*.37,x=.01,z=.46)
        cyl(.03,.66,'acier',ax='y',x=-.40,z=.09); cyl(.03,.66,'acier',ax='y',x=.36,z=.09)
        with T(x=.01,z=.46,ry=-52):
            lathe([(0,-.47),(.12,-.47),(.2,-.42),(.232,-.33),(.232,-.05),(.215,-.02),(.215,.62),(.235,.64),(.235,.72),(.185,.73),(.178,.70),(.176,.1),(0,.1)],'peintolive',56,ax='x')
            for x in(-.3,-.1,.16,.42): tube(.246 if x<0 else .23,.2,.045,'acier',ax='x',x=x,seg=56,b=.006)
            for x in(-.3,-.1): 
                box(.05,.07,.05,'acier',x=x,z=.255); bolt(.018,'acier',x=x,z=.285)
            pipe([(-.38,.0,.16),(-.44,0,.27),(-.40,.05,.34)],.014,'laiton'); text('240',.13,'blanc',x=.27,y=-.222,z=.0,rx=90)
            pipe([(-.2,-.25,.02),(-.1,-.30,.02),(.05,-.30,.02),(.15,-.24,.02)],.015,'acier')
        with T(x=-.36,y=-.40,z=.30): torus(.12,.013,'acier',ax='y'); [box(.23,.012,.016,'acier',ry=a) for a in(0,60,120)]; cyl(.022,.18,'acier',ax='y',y=.06)
    # bombes a ailettes
    def bombe(**k):
        with T(**k):
            lathe([(0,.20),(.05,.21),(.13,.30),(.15,.42),(.15,.60),(.12,.73),(.06,.82),(.04,.83)],'obus',36,40); lathe([(.045,.82),(.04,.87),(.018,.9),(0,.9)],'laiton',20)
            torus(.151,.007,'rougep',z=.60); cyl(.035,.22,'acier',z=.12)
            for i,c in ring(4): 
                with c: prism([(.03,.0),(.15,-.01),(.15,.13),(.03,.24)],.008,'peintolive',b=.001,rx=90)
    bombe(x=-.62,y=-.62,z=.25,rz=20); bombe(x=-.92,y=-.42,z=.25,rz=50); bombe(x=-.30,y=-.80,z=.25,rz=10)
    bombe(x=-.9,y=.45,z=.40,rx=90,rz=80)
    caisse(.62,.36,.3,'BOMBES',x=-.62,y=.50,z=.40,rz=120)
    with T(x=.55,y=-.92,z=.25,rz=20): 
        cyl(.018,1.0,'bois',z=.5,rx=-14); prism([(-.09,0),(.09,0),(.1,.16),(0,.24),(-.1,.16)],.01,'acier',b=.002,z=.0,rx=76,y=-.01)
    lanterne(x=-1.0,y=-.88,z=.32)
    poteau_barbele([(1.5,-.8,.55,-4),(1.72,0,.5,6),(1.5,.8,.55,-5)])
