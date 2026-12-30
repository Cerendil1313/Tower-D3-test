from lib import *
# ---------- 3. CATHEDRALE DE FONTE ----------
def ogive(w,h,n=10):
    """arc brise : contour, base en y=0"""
    hs=h-w*.95; r=w*1.02; P=[(-w/2,0),(w/2,0),(w/2,hs)]
    for i in range(1,n): 
        a=math.acos(max(-1,min(1,(r-w/2)/r)))*i/n; P.append((w/2-r+r*math.cos(a),hs+r*math.sin(a)))
    top=(0,hs+math.sqrt(r*r-(r-w/2)**2)); P.append(top)
    return P+[(-x,y) for x,y in P[-2:2:-1]]+[(-w/2,hs)]
def dallage(r0,r1,z,n=24):
    for i,c in ring(n,(r0+r1)/2,z):
        with c: box(r1-r0,.018,.022,'fonte',b=.004); box(.05,.05,.03,'bronze',b=.012,x=(r1-r0)*.18,rz=45)
    for r in(r0,(r0+r1)/2,r1): torus(r,.011,'bronze' if r==r1 else 'fonte',z=z+.006,seg=80)
def pinacle(h,r,mat='fonte'):
    box(r*2,r*2,h*.42,mat,z=h*.21,b=r*.18); box(r*2.5,r*2.5,h*.04,mat,z=h*.43,b=r*.1); box(r*2.4,r*2.4,h*.035,mat,z=h*.03,b=r*.1)
    for i in range(4):
        with T(rz=i*90): 
            prism([(-r*1.05,0),(r*1.05,0),(0,h*.16)],r*.25,mat,b=r*.05,rx=90,rz=90,x=r*.98,z=h*.45); prism(ogive(r*1.1,h*.26,5),r*.2,'braise' if False else 'acier',b=0,rx=90,rz=90,x=r*.96,z=h*.11)
    lathe([(r*.95,h*.45),(r*.08,h*.93),(0,h*.93)],mat,4,20,rz=45,sc=(1.1,1.1,1))
    for j in range(5):
        for i in range(4):
            q=r*1.0*(1-j/5.6); 
            with T(rz=i*90+45): ball(r*.17*(1-j*.1),mat,10,x=q*1.0,z=h*(.50+j*.085),sz=1.3)
    lathe([(0,h*.91),(r*.3,h*.945),(r*.12,h*.97),(r*.2,h*.985),(0,h*1.03)],'bronze',12)
def soubassement(r):
    for a,(rr,h,z) in enumerate(((r,.13,0),(r-.1,.10,.13))): lathe([(0,z),(rr,z),(rr,z+h*.6),(rr-.05,z+h),(0,z+h)],'granit',8,20,rz=22.5)
    k=.924
    with T(z=.23):
        lathe([(0,0),(r-.30,0),(r-.30,.44),(0,.44)],'fonte',8,20,rz=22.5)
        lathe([(r-.2,.44),(r-.12,.47),(r-.12,.52),(r-.2,.56),(r-.36,.58),(0,.58)],'fonte',8,20,rz=22.5); lathe([(r-.28,0),(r-.16,0),(r-.17,.04),(r-.26,.07)],'fonte',8,20,rz=22.5)
        for i,c in ring(8,0,0):
            with c:
                x=(r-.30)*k; w=(r-.3)*.72
                # triplet d'ogives a braises
                n=3; W=w/n
                for j in range(n):
                    y=(j-1)*W; prism(ogive(W*.72,.32,7),.02,'braise',b=0,rx=90,rz=90,x=x+.002,y=y,z=.08)
                prism([(-w/2-.02,0),(w/2+.02,0),(w/2+.02,.40),(-w/2-.02,.40)],.07,'fonte',b=.008,rx=90,rz=90,x=x+.045,z=.04,holes=[[(a+(j-1)*W,b+.04) for a,b in ogive(W*.72,.32,7)] for j in range(n)])
                for j in range(4): cyl(.014,.27,'bronze',x=x+.09,y=(j-1.5)*W,z=.17,seg=12); cyl(.024,.025,'bronze',x=x+.09,y=(j-1.5)*W,z=.31,seg=12); cyl(.024,.025,'bronze',x=x+.09,y=(j-1.5)*W,z=.05,seg=12)
                for j in range(n): box(.012,.010,.27,'fonte',x=x+.03,y=(j-1)*W,z=.20,b=.002)
                for j in range(9): prism([(-.022,0),(.022,0),(0,.06)],.02,'fonte',b=.003,rx=90,rz=90,x=(r-.15)*k,y=(j-4)*w/7.4,z=.55)
        for i,c in ring(8,r-.16,0,a0=22.5):
            with c: box(.15,.15,.50,'fonte',z=.25,b=.02); prism([(-.09,.0),(.10,.0),(.05,.13),(-.09,.13)],.13,'fonte',b=.01,rx=90,z=.50)
def arcboutant(r0,z0,r1,z1,t=.075):
    n=12; up=[];dn=[]
    for i in range(n+1):
        a=i/n; x=r0+(r1-r0)*a; up.append((x,z0+(z1-z0)*a+.05)); dn.append((x,(z0-.10)+(z1-.04-z0+.10)*math.sin(a*pi/2)**.8))
    prism(up+dn[::-1],t,'fonte',b=0,rx=90)
    pipe([(x,0,z+.012) for x,z in up],.03,'fonte',raw=True); pipe([(x,0,z) for x,z in dn[1:]],.024,'fonte',raw=True)
    for i in range(2,11,2): ball(.022,'bronze',10,x=up[i][0],z=up[i][1]+.05,sz=1.3)
def mitr():
    soubassement(1.38); dallage(.74,1.0,.815)
    for i,c in ring(8,0,0,a0=22.5):
        with c:
            with T(x=1.13,z=.80): pinacle(.92 if i%2 else .80,.075)
            arcboutant(1.09,1.02,.60,1.30)
    with T(z=.80):
        lathe([(.70,0),(.74,.02),(.74,.08),(.64,.12),(.60,.16),(.60,.34),(.66,.38),(.68,.42),(.60,.46),(.5,.47),(0,.47)],'fonte',64)
        for i,c in ring(24,.605,.25):
            with c: prism(ogive(.10,.16,5),.02,'fonte',b=.004,rx=90,rz=90,z=-.08); 
        torus(.70,.018,'bronze',z=.05); torus(.67,.014,'bronze',z=.40)
        with T(z=.80,ry=-3):
            # corps : lanterne gothique, rosace devant
            for i,c in ring(8,.40,-.32,a0=22.5):
                with c: cyl(.03,.60,'fonte',z=.30,seg=12); cyl(.045,.04,'bronze',z=.56,seg=12); cyl(.045,.04,'bronze',z=.05,seg=12)
            for i,c in ring(8,0,0):
                if i==0: continue
                with c:
                    prism([(-.15,-.3),(.15,-.3),(.15,.27),(-.15,.27)],.04,'fonte',b=.006,rx=90,rz=90,x=.37,holes=[[(a,b-.25) for a,b in ogive(.18,.46,7)]]); prism([(a,b-.25) for a,b in ogive(.18,.46,7)],.01,'braise',b=0,rx=90,rz=90,x=.345); box(.015,.012,.44,'fonte',x=.372,z=-.05,b=.002); box(.015,.18,.012,'fonte',x=.372,z=-.05,b=.002)
            lathe([(.46,.27),(.50,.29),(.50,.33),(.44,.36),(.0,.36)],'fonte',8,20,rz=22.5); lathe([(.44,.36),(.36,.44),(.05,1.16),(0,1.16)],'acier',8,20,rz=22.5)
            for i,c in ring(8,0,0,a0=22.5):
                with c:
                    pipe([(.46,0,.36),(.37,0,.45),(.055,0,1.16)],.018,'fonte',rf=.05)
                    for j in range(7): ball(.026-.002*j,'bronze',10,x=.35-.044*j,z=.50+.10*j,sz=1.3)
            for i,c in ring(8,.45,.36):
                with c: prism([(-.13,0),(.13,0),(0,.24)],.03,'fonte',b=.006,rx=90,rz=90,holes=[circ(.035,12,0,.085)])
            lathe([(0,1.14),(.07,1.18),(.03,1.22),(.05,1.25),(.015,1.30),(.012,1.46),(0,1.48)],'bronze',16)
            # rosace et canons tournants
            with T(x=.36):
                STACK.append(STACK[-1]@AX['x'])
                tube(.335,.265,.12,'fonte',seg=64,b=.015); torus(.30,.02,'bronze',z=.065); cyl(.26,.02,'braise',z=-.04)
                for i,c in ring(12):
                    with c: box(.10,.016,.05,'fonte',x=.22,z=.02,b=.004); torus(.034,.009,'fonte',x=.235,rz=0,z=.03,seg=16,n=6) if i%1==0 else 0
                tube(.18,.15,.10,'bronze',z=.05); STACK.pop()
                for i in range(6):
                    a=i*60; y,z=.105*math.cos(rad(a)),.105*math.sin(rad(a))
                    lathe([(.030,-.05),(.034,0),(.030,.05),(.028,.75),(.036,.77),(.036,.84),(.022,.85),(.018,.8)],'acierbleu',20,ax='x',y=y,z=z)
                for x in(.22,.45,.70): 
                    cyl(.145,.035,'bronze',ax='x',x=x); torus(.147,.010,'fonte',ax='x',x=x,seg=40)
                    for i in range(12): ball(.012,'bronze',8,x=x+.02,y=.125*math.cos(i*pi/6),z=.125*math.sin(i*pi/6))
                cyl(.025,.9,'acier',ax='x',x=.45); lathe([(.05,0),(.03,.05),(0,.12)],'bronze',16,ax='x',x=.72)
    light_pt(1.0,-.0,.35,(1,.35,.08),10); 
def mort():
    soubassement(1.46); dallage(.9,1.12,.815,32)
    for i,c in ring(4,0,0,a0=45):
        with c:
            with T(x=1.18,z=.80): pinacle(1.05,.09)
    with T(z=.80):
        lathe([(.86,0),(.90,.02),(.90,.09),(.80,.13),(0,.13)],'fonte',64); dallage(.30,.76,.135,20); torus(.87,.02,'bronze',z=.055)
        for i,c in ring(28,.885,.055):
            with c: ball(.016,'bronze',8)
        for s in(-1,1):   # flasques = pignons de cathedrale
            with T(y=s*.44,z=.12):
                og=[(a*1.0,b+.10) for a,b in ogive(.26,.42,8)]
                prism([(-.60,0),(.60,0),(.54,.22),(.36,.34),(.20,.74),(.0,.98),(-.20,.74),(-.36,.34),(-.54,.22)],.10,'fonte',b=.014,rx=90,holes=[[(a-.36,b*.55+.04) for a,b in og],[(a+.36,b*.55+.04) for a,b in og]]) 
                for q in((-.38,.36,-.02,.95),(.38,.36,.02,.95)):
                    for j in range(5): t=j/4.4; ball(.026,'bronze',10,x=q[0]+(q[2]-q[0])*t,z=q[1]+(q[3]-q[1])*t+.0,y=s*.05,sz=1.2)
                tube(.21,.13,.13,'bronze',ax='y',z=.52,seg=48); cyl(.12,.16,'fonte',ax='y',z=.52)
                for t in range(8): ball(.018,'bronze',8,x=.17*math.cos(t*pi/4),z=.52+.17*math.sin(t*pi/4),y=s*.07)
                for x in(-.36,.36): box(.012,.02,.24,'fonte',x=x,z=.2)
                with T(z=.97,sc=.55): pinacle(.6,.07)
        with T(z=.64,ry=-55):
            # mortier-cloche en bronze
            lathe([(0,-.44),(.10,-.44),(.20,-.40),(.30,-.30),(.335,-.18),(.335,-.12),(.30,-.10),(.30,.10),(.33,.12),(.33,.18),(.30,.20),(.30,.46),(.32,.52),(.37,.60),(.405,.66),(.405,.72),(.36,.74),(.27,.73),(.245,.66),(.24,.05),(0,.05)],'bronze',72,ax='x')
            blob((.10,.232,.232),'braise',2,.18,2.6,2.4,x=.40)
            for x,r in((-.15,.342),(.15,.337),(.69,.41)): torus(r,.013,'fonte',ax='x',x=x,seg=72)
            for i in range(14):
                a=i*360/14
                with T(rx=a): 
                    prism(ogive(.10,.22,6),.014,'fonte',b=.004,x=.235,z=.302,rz=-90) ; ball(.018,'laiton',10,z=.337,x=.15); prism(ogive(.09,.15,5),.012,'fonte',b=.003,x=-.075,z=.302,rz=-90)
            for a in(0,90,180,270):
                with T(rx=a): pipe([(-.38,0,.21),(-.48,0,.18),(-.52,0,.05)],.025,'fonte'); 
            lathe([(.09,0),(.07,-.05),(.09,-.09),(.05,-.14),(0,-.16)],'fonte',20,ax='x',x=-.43)
        for s in(-1,1): chain((-.9,s*.9,.62),(-.12,s*.52,.98),.026,'acier',.12)
    light_pt(.62,0,1.95,(1,.38,.1),14); 
    with T(z=.80):
        for i,(x,y) in enumerate(((-.62,-.48),(-.72,-.22),(-.48,-.66))): ball(.125,'fonte',24,x=x,y=y,z=.25); torus(.03,.008,'acier',x=x,y=y,z=.38,ax='y')
