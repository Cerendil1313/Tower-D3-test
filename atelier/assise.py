# L'assise des tourelles : une seule histoire en six rangs. Tranchée (1-2), Fort (3), Gothique (4-6).
from kit import *
import kit
G1=mod('/home/claude/d3/d1.py'); G2=mod('/home/claude/d3/d2.py',[("light_pt(.0,-.12,.1,(1,.6,.25),16,.06)","None")]); G3=mod('/home/claude/d3/d3.py',[("'braise',b=0,rx=90","'vitrail',b=0,rx=90")])
socle_granit,avant_cuirasse=G1['socle_granit'],G1['avant_cuirasse']; tertre,plancher,caisse,poteau_barbele,lanterne=(G2[k] for k in('tertre','plancher','caisse','poteau_barbele','lanterne')); ogive,dallage,pinacle,arcboutant,G3sou=(G3[k] for k in('ogive','dallage','pinacle','arcboutant','soubassement'))
PONT_={1:.27,2:.31,3:.66,4:.74,5:.93,6:.82}      # hauteur du plancher où tourne l'arme
def planche(a,r,w,h,z=0,mat='peintbleu',tilt=-10):   # plaque d'acier boulonnée sur deux piquets
    with T(rz=a):
        with T(x=r,z=z,ry=tilt):
            prism([(-w/2,0),(w/2,0),(w/2+.03,h*.55),(w/2-.07,h),(-w/2+.07,h),(-w/2-.03,h*.55)],.028,mat,b=.005,rx=90,rz=90)
            for y in(-w/2+.05,w/2-.05):
                for zz in(.07,h*.5,h-.07): rivet(.016,'acier',x=.016,y=y*(.92 if zz>h*.7 else 1),z=zz,ry=90)
        for y in(-w*.32,w*.32): cyl(.026,h*.9,'bois',x=r-.07,y=y,z=z+h*.4,ry=tilt)
def bloc(a,r,w,h,d,z=0): 
    with T(rz=a): box(d,w,h,'granit',b=.022,x=r,z=z+h/2,rz=R.uniform(-2,2))
def contrefort(a,r,h):
    with T(rz=a):
        box(.30,.17,h,'fonte',x=r,z=h/2,b=.02); prism([(-.15,0),(.15,0),(.02,.26),(-.15,.26)],.15,'fonte',b=.012,rx=90,x=r,z=h); box(.36,.22,.05,'fonte',x=r,z=.03,b=.012); box(.34,.20,.035,'bronze',x=r,z=h*.62,b=.008)
        for z in(h*.25,h*.45): rivet(.018,'acier',x=r+.151,z=z,ry=90)
def petite_lampe(a,r,z,mat='acier'):
    with T(rz=a):
        with T(x=r,z=z): cyl(.05,.10,'lampe',z=.05); [cyl(.007,.13,mat,z=.05,x=.055*math.cos(t),y=.055*math.sin(t)) for t in(0,1.57,3.14,4.71)]; lathe([(.07,.105),(.05,.14),(0,.15)],mat,16); cyl(.065,.02,mat,z=-.01)
def assise(rg,fam):
    kit.FAMC[0]=fam
    if rg==1:
        tertre(1.33,.15); plancher(1.55,1.62,.235); wall(8,1.02,48,312,2,.22,skip={(0,1),(7,1),(4,1)}); wall(3,1.05,-38,40,1,.22)
        with T(rz=205): cyl(.03,.95,'bois',x=1.12,z=.45,ry=4); pipe([(1.12,0,.88),(1.02,0,.92),(.96,0,.86)],.012,'rouille'); lanterne(x=.96,z=.62,sc=.8)
        poteau_barbele([(1.12,-.62,.42,4),(1.27,0,.40,-6),(1.12,.62,.42,5)])
    elif rg==2:
        tertre(1.30,.16); plancher(1.5,1.6,.27)
        for i in range(6): bloc(98+i*33,1.02,.52,.30,.30,.08)
        for i in range(5): bloc(114+i*33,1.0,.50,.24,.27,.38)
        wall(5,1.06,-78,80,1,.20); wall(3,1.02,-40,44,1,.34)
        planche(66,1.03,.62,.56,.20); planche(-66,1.03,.62,.56,.20)
        with T(rz=196): petite_lampe(0,1.0,.66,'laitonv'); cyl(.02,.12,'laitonv',x=1.0,z=.64)
        caisse(.38,.25,.2,'',x=-.52,y=.34,z=.40,rz=30)
    elif rg==3:
        socle_granit(1.24,9); avant_cuirasse(1.05,.46); tube(1.0,.55,.05,'acier',z=.655,seg=64,b=.01)
        for a in(150,170,190,210): 
            with T(rz=a): sandbag(x=1.22,z=.08,rz=90+R.uniform(-8,8)); sandbag(x=1.19,z=.22,rz=90+R.uniform(-9,9)) if a in(170,190) else None
        for a in(-128,-112): 
            with T(rz=a): sandbag(x=1.27,z=.08,rz=90+R.uniform(-9,9))
        petite_lampe(130,.98,.70); petite_lampe(-52,.98,.70)
    elif rg==4:
        socle_granit(1.24,9)
        with T(z=.46):
            lathe([(0,0),(1.03,0),(1.03,.20),(1.07,.22),(1.07,.27),(.98,.30),(0,.30)],'peintgris',64)
            for i,c in ring(8,0,0,a0=22.5):
                with c: prism(ogive(.17,.19,6),.03,'vitrail',b=0,rx=90,rz=90,x=1.025,z=.015); prism([(-.13,-.01),(.13,-.01),(.13,.215),(-.13,.215)],.05,'fonte',b=.006,rx=90,rz=90,x=1.035,z=0,holes=[[(a,b+.012) for a,b in ogive(.17,.19,6)]])
            for i,c in ring(32,1.045,.245):
                with c: rivet(.014,'acier',ry=60)
        for a in(0,90,180,270): contrefort(a+45,1.10,.80)
        for a in(172,188): 
            with T(rz=a): sandbag(x=1.27,z=.08,rz=90)
    elif rg==5:
        for i,c in ring(10,0,0):
            a=pi/10*.97; pts=[(.6*math.cos(-a),.6*math.sin(-a))]+[(1.24*math.cos(t),1.24*math.sin(t)) for t in(-a,-a/3,a/3,a)]+[(.6*math.cos(a),.6*math.sin(a))]
            with c: prism(pts,.235,'granit',b=.022,z=.12)
        with T(z=.22,sc=.88): G3sou(1.32)
        for i,c in ring(4,0,0,a0=45):
            with c:
                with T(x=1.05,z=.76): pinacle(.72,.075)
                arcboutant(1.02,1.04,.58,1.24)
        for i in range(4):
            a,b=rad(45+90*i),rad(135+90*i); chain((1.05*math.cos(a),1.05*math.sin(a),1.08),(1.05*math.cos(b),1.05*math.sin(b),1.08),.022,'acier',.13)
        lathe([(0,.92),(.90,.92),(.90,.95),(0,.95)],'peintgris',64); [rivet(.014,'acier',x=.86*math.cos(t*pi/14),y=.86*math.sin(t*pi/14),z=.95) for t in range(28)]
    else:
        G3sou(1.30); dallage(.72,.98,.815)
        for i,c in ring(8,0,0,a0=22.5):
            with c:
                with T(x=1.10,z=.80): pinacle(1.0 if i%2 else .80,.078)
                arcboutant(1.06,1.04,.60,1.30)
