# Le Faubourg assiégé : rue pavée sous la pluie, maisons rasées, immeubles éventrés, becs de gaz. 1 case = 1,25 unité.
from recolte3d import *
import kit
Q=random.Random(21); C_=1.25
CHEM=[(-2,4),(9,4),(9,13),(18,13),(18,5),(29,5),(29,15),(38,15)]; RUI=[(15,8,2,2),(27,17,2,3),(6,12,2,2),(22,12,2,2),(36,3,2,2),(9,1,2,2),(28,1,2,2)]
SOC=[(7,5),(11,8),(10,11),(16,11),(13,15),(20,9),(19,6),(27,6),(31,10),(25,11),(30,13),(13,6)]; DEP=[(9,17),(30,19),(14,19),(13,1),(23,9),(3,13),(34,6),(37,9),(37,18),(2,8),(33,2)]
X0,X1,YH,YB=-60,1660,-112,692        # cadre de l'image, en px logiques à l'écran
DEF.update({'pierre':('#6f675a','#4b453c',0,.86,'#8f8778',.4,1,.8,2.2),'platre':('#7d7362','#584f43',0,.9,'#5a3a2c',.8,1,.6,1.7),'terre':('#33281d','#15100b',0,.62,'#3d3226',0,.8,1.0,1.5),'dalles':('#4a4642','#2e2b2a',0,.60,'#6a665f',.5,1,1.0,1.3),'trot':('#5a5650','#3a3734',0,.55,'#7a766d',.5,1,.9,1.6),'suie':('#0f0d0c','#080706',0,.8,'#2a2420',0,.4,1,3),'carreauA':('#8a8374','#6e675a',0,.35,'#3a342c',.6,.9,.1,5),'carreauB':('#3a2320','#281715',0,.35,'#1c1412',.6,.9,.1,5),'herbe':('#2c3122','#1b1f16',0,.95,'#46492f',.2,.7,1,6)})
EMI['fenetre']=('#ffa650',1.5); EMI['bec']=('#ffc273',5)
def eau():
    if 'eau' in MATS: return
    m=bpy.data.materials.new('eau'); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(.010,.010,.012,1); p.inputs['Roughness'].default_value=.05; p.inputs['IOR'].default_value=1.6; p.inputs['Coat Weight'].default_value=1; p.inputs['Coat Roughness'].default_value=.03; MATS['eau']=m
def pave_mouille():      # pavés luisants, plus secs par endroits
    M('pave'); m=MATS['pave']; nt=m.node_tree
    for n_ in nt.nodes:
        if n_.type=='MAP_RANGE': n_.inputs['To Min'].default_value=.10; n_.inputs['To Max'].default_value=.42; n_.inputs['From Min'].default_value=.38; n_.inputs['From Max'].default_value=.7
        if n_.type=='VALTORGB': n_.color_ramp.elements[0].color=H('#1b1c21'); n_.color_ramp.elements[1].color=H('#46464d')
def semis(vars_,L,mat,name):
    """un seul maillage pour des milliers de pièces : L = liste (variante, x,y,z, rz, sx,sy,sz)"""
    V=[]; 
    for me in vars_:
        n=len(me.vertices); co=np.empty(n*3,np.float32); me.vertices.foreach_get('co',co); lt=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('loop_total',lt); vi=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',vi); V.append((co.reshape(-1,3),lt,vi))
    cs=[];lts=[];vis=[];pr=[];pl=[];o=0
    for (k,x,y,z,rz,sx,sy,sz) in L:
        co,lt,vi=V[k]; a=rad(rz); c,s=math.cos(a),math.sin(a); q=co*np.array([sx,sy,sz],np.float32); w=np.empty_like(q); w[:,0]=q[:,0]*c-q[:,1]*s+x; w[:,1]=q[:,0]*s+q[:,1]*c+y; w[:,2]=q[:,2]+z; cs.append(w); pl.append(q); lts.append(lt); vis.append(vi+o); pr.append(np.full(len(co),Q.random(),np.float32)); o+=len(co)
    co=np.concatenate(cs); lt=np.concatenate(lts); vi=np.concatenate(vis); me=bpy.data.meshes.new(name); me.vertices.add(len(co)); me.vertices.foreach_set('co',co.ravel()); me.loops.add(len(vi)); me.loops.foreach_set('vertex_index',vi); me.polygons.add(len(lt)); ls=np.concatenate([[0],np.cumsum(lt)[:-1]]).astype(np.int32); me.polygons.foreach_set('loop_start',ls); me.update(calc_edges=True); me.validate()
    me.attributes.new('pr','FLOAT','POINT').data.foreach_set('value',np.concatenate(pr)); me.attributes.new('pl','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.concatenate(pl).ravel()); me.materials.append(M(mat)); me.shade_smooth(); me.set_sharp_from_angle(angle=rad(38)); ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob); ob['fini']=1; return ob
def pavés_var(sx,sy,sz,n=5,b=.018,am=.013):
    base=box_me((sx,sy,sz),b,2); out=[]
    for s in range(n):
        c=base.copy()
        for v in c.vertices: v.co+=Vector(noise.noise_vector(v.co*6+Vector((s*9,s*3,0))))*am
        out.append(c)
    return out
SEG=[((a[0]*C_,-a[1]*C_),(b[0]*C_,-b[1]*C_)) for a,b in zip(CHEM,CHEM[1:])]
def drue(x,y):       # distance à l'axe de la rue
    m=1e9
    for (ax,ay),(bx,by) in SEG:
        vx,vy=bx-ax,by-ay; t=max(0,min(1,((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy))); m=min(m,math.hypot(x-ax-t*vx,y-ay-t*vy))
    return m
def dseg_h(x,y):     # la portion la plus proche est-elle horizontale ?
    b=None;m=1e9
    for (ax,ay),(bx,by) in SEG:
        vx,vy=bx-ax,by-ay; t=max(0,min(1,((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy))); d=math.hypot(x-ax-t*vx,y-ay-t*vy)
        if d<m-1e-6: m=d; b=abs(vy)<1e-6
    return b
def bruit(x,y,f=.18,s=0): return noise.fractal(Vector((x*f+s,y*f,s*1.7)),1,2,4)
def libre(x,y,r=0): return drue(x,y)>.95+r and all(not(i*C_-.625-r<x<(i+w)*C_-.625+r and -(j+h)*C_+.625-r<y<-j*C_+.625+r) for i,j,w,h in RUI)
def rue():
    va=pavés_var(.205,.128,.16); L=[]; W=.93
    def pose(horiz,x0,x1,yc):
        n=int(2*W/.136); 
        for r in range(n):
            v=-W+(r+.5)*.136; u=x0+(r%2)*.105
            while u<x1:
                x,y=(u,yc+v) if horiz else (yc+v,u); b=.018*math.cos(v/W*1.5)*1.6
                L.append((Q.randrange(5),x+Q.uniform(-.006,.006),y+Q.uniform(-.006,.006),-.105+b+Q.uniform(-.010,.010),(0 if horiz else 90)+Q.uniform(-2.5,2.5),1,1,1)); u+=.212
    for k,((ax,ay),(bx,by)) in enumerate(SEG):
        if ay==by: pose(True,min(ax,bx)-(W if k else 2.5),max(ax,bx)+W,ay)
        else: pose(False,min(ay,by)+W,max(ay,by)-W,ax)
    semis(va,L,'pave','pavés'); n=len(L)
    # bordures et trottoir
    vb=pavés_var(.50,.13,.12,4,.02,.010); B=[]; vt=pavés_var(.44,.40,.08,5,.016,.010); Tt=[]
    for i in range(-24,2200):
        pass
    step=.52
    for (ax,ay),(bx,by) in SEG:
        ho=ay==by; L_=abs(bx-ax)+abs(by-ay); sg=1 if (bx-ax)+(by-ay)>0 else -1; k=0
        while k*step<L_:
            u=(k+.5)*step*sg
            for s in(-1,1):
                x,y=(ax+u,ay+s*1.0) if ho else (ax+s*1.0,ay+u)
                if abs(drue(x,y)-1.0)<.03: B.append((Q.randrange(4),x,y,-.018+Q.uniform(-.008,.006),(0 if ho else 90)+Q.uniform(-1.5,1.5),1,1,1))
                for m_ in(0,1):
                    x,y=(ax+u,ay+s*(1.29+.42*m_)) if ho else (ax+s*(1.29+.42*m_),ay+u)
                    if drue(x,y)>1.2+.42*m_ and libre(x,y) and Q.random()>(.10 if m_==0 else .52): Tt.append((Q.randrange(5),x,y,-.022+Q.uniform(-.012,.006),(0 if ho else 90)+Q.uniform(-3,3),1,1,1))
            k+=1
    semis(vb,B,'trot','bordures'); semis(vt,Tt,'trot','trottoir'); return n
def sol_terre():
    n,m=620,380; xs=np.linspace(-6,56,n); ys=np.linspace(5,-33,m); vs=[]
    for y in ys:
        for x in xs: d=drue(x,y); vs.append((x,y,-.050+.05*bruit(x,y,.55,3)+.045*bruit(x,y,2.0,8)-.030*max(0,1-abs(((y*.8+bruit(x,y,.12,6)*5)%4.6)-2.3)/.16)-.030*max(0,1-abs(((y*.8+bruit(x,y,.12,6)*5)%4.6)-1.5)/.16)-(0 if d>1.1 else .12)))
    f=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(m-1) for i in range(n-1)]; me=bpy.data.meshes.new('t'); me.from_pydata(vs,[],[q[::-1] for q in f]); me.shade_smooth(); place(me,'terre')
def cours():         # cours pavées défoncées, planchers et carrelages de maisons rasées
    vg=pavés_var(.235,.165,.10,6,.022,.018); L=[]
    for i in range(int(53/.248)):
        for j in range(int(29/.178)):
            x,y=-1+i*.248+(j%2)*.124,.6-j*.178; b=bruit(x,y,.17,1)+.35*bruit(x,y,.9,4)
            if b>.02 and libre(x,y,.1) and drue(x,y)>1.5 and Q.random()<min(.93,(b-.02)*4.2): t=min(1,(b-.02)*3); L.append((Q.randrange(6),x+Q.uniform(-.03,.03)*(1.6-t),y+Q.uniform(-.03,.03)*(1.6-t),-.075+.022*t+Q.uniform(-.022,.012),Q.uniform(-5,5)+Q.uniform(-22,22)*(1-t),1,1,1))
    semis(vg,L,'dalles','cours')
    vb=pavés_var(.20,.10,.08,4,.010,.006); B=[]; A=[];Z=[]; vc=[box_me((.235,.235,.03),.006,1)]; P=[]; vp=[box_me((1.3,.15,.03),.01,1)]
    for k in range(17):
        cx,cy=Q.uniform(2,48),-Q.uniform(1.5,26); w,h=Q.uniform(2.4,4.6),Q.uniform(2.0,3.6)
        def ok(x,y): return libre(x,y,.05) and drue(x,y)>1.35
        for e in(0,1):
            for t in np.arange(0,2*(w+h),.215):
                if t<w: x,y,rz=cx-w/2+t,cy+h/2,0
                elif t<w+h: x,y,rz=cx+w/2,cy+h/2-(t-w),90
                elif t<2*w+h: x,y,rz=cx+w/2-(t-w-h),cy-h/2,0
                else: x,y,rz=cx-w/2,cy-h/2+(t-2*w-h),90
                dx,dy=((0,.055-.11*e) if rz==0 else (.055-.11*e,0))
                if ok(x,y) and bruit(x,y,.7,k)>-.25: B.append((Q.randrange(4),x+dx+(e*.1 if rz==0 else 0),y+dy+(e*.1 if rz else 0),-.012+Q.uniform(-.014,.010),rz+Q.uniform(-4,4),1,1,1))
        ty=k%3
        for x in np.arange(cx-w/2+.25,cx+w/2-.2,.25):
            for y in np.arange(cy-h/2+.25,cy+h/2-.2,.25):
                if not ok(x,y) or bruit(x,y,.45,k+5)<.02: continue
                if ty==0: (A if (round(x/.25)+round(y/.25))%2 else Z).append((0,x,y,-.018+Q.uniform(-.006,.004),Q.uniform(-2,2),1,1,1))
        if ty==1:
            for y in np.arange(cy-h/2+.2,cy+h/2-.15,.165):
                for x in np.arange(cx-w/2+.75,cx+w/2-.6,1.34):
                    if ok(x-.6,y) and ok(x+.6,y) and bruit(x,y,.4,k)>-.05: P.append((0,x+Q.uniform(-.04,.04),y,-.012+Q.uniform(-.01,.008),Q.uniform(-2.5,2.5),Q.uniform(.7,1),1,1))
    for l,m,n_ in((B,'brique','fondations'),(A,'carreauA','ca'),(Z,'carreauB','cb')): l and semis(vb if m=='brique' else vc,l,m,n_)
    P and semis(vp,P,'bois','planchers')
    D=[]; 
    for k in range(5200):
        x,y=Q.uniform(-2,52),Q.uniform(-29,1.5)
        if drue(x,y)<1.0 and Q.random()<.86: continue
        s=Q.uniform(.35,1.1); D.append((Q.randrange(4),x,y,-.02,Q.uniform(0,360),s,s*Q.uniform(.7,1.6),s*.8))
    semis(vb,D[:1700],'brique','gravats1'); semis(vb,D[1700:],'dalles','gravats2')
    vh=[]
    for q in range(3):      # touffes d'herbe morte
        bm=bmesh.new()
        for i in range(16):
            a=Q.uniform(0,6.28); d=Q.uniform(0,.07); h=Q.uniform(.05,.12); px,py=d*math.cos(a),d*math.sin(a); t=Q.uniform(.02,.07); vv=[bm.verts.new((px-.006*math.sin(a),py+.006*math.cos(a),0)),bm.verts.new((px+.006*math.sin(a),py-.006*math.cos(a),0)),bm.verts.new((px+t*math.cos(a),py+t*math.sin(a),h))]; bm.faces.new(vv)
        vh.append(fin(bm,80,False))
    G=[]
    while len(G)<1500:
        x,y=Q.uniform(-1,51),Q.uniform(-28.5,1)
        if drue(x,y)>1.35 and libre(x,y) and bruit(x,y,.3,12)>.02: G.append((Q.randrange(3),x,y,-.05,Q.uniform(0,360),1,1,Q.uniform(.7,1.2)))
    semis(vh,G,'herbe','herbe')
def flaques():
    eau(); 
    def fl(x,y,r,z):
        n=30; s=Q.uniform(0,99); pts=[(r*(1+.42*noise.noise(Vector((math.cos(a)*1.3+s,math.sin(a)*1.3,0))))*math.cos(a)*1.25,r*(1+.42*noise.noise(Vector((math.cos(a)*1.3+s,math.sin(a)*1.3,0))))*math.sin(a)) for a in np.linspace(0,2*pi,n,endpoint=False)]; me=bpy.data.meshes.new('f'); me.from_pydata([(p[0],p[1],0) for p in pts],[],[tuple(range(n))]); o=place(me,'eau',x=x,y=y,z=z)
    k=0
    while k<34:
        (ax,ay),(bx,by)=Q.choice(SEG); t=Q.random(); s=Q.choice((-1,1))*Q.uniform(.15,.82); x,y=(ax+(bx-ax)*t,ay+s) if ay==by else (ax+s,ay+(by-ay)*t)
        if x>-1: fl(x,y,Q.uniform(.22,.55),-.022+.018*(1-abs(s))+Q.uniform(-.003,.006)); k+=1
    k=0
    while k<30:
        x,y=Q.uniform(.5,49),-Q.uniform(.5,27)
        if libre(x,y,.3) and drue(x,y)>1.7:
            r=Q.uniform(.35,.95); fl(x,y,r,-.030); k+=1
            if k%3==0:      # cratère : bourrelet de terre
                me=lathe_me([(r*1.0,-.075),(r*1.16,-.005),(r*1.36,.026),(r*1.62,-.02),(r*2.1,-.075)],72,80)
                for v in me.vertices: v.co=Vector((v.co.x*(1+.30*noise.noise(v.co*1.3+Vector((k,0,0)))),v.co.y*(1+.30*noise.noise(v.co*1.3+Vector((0,k,0)))),v.co.z*(1+.9*noise.noise(v.co*5))))
                place(me,'terre',x=x,y=y)
def bec(x,y,h=1.95,allume=True):
    with T(x=x,y=y): 
        lathe([(.13,0),(.13,.06),(.08,.12),(.06,.30),(.035,.42),(.028,h-.22),(.05,h-.18),(.05,h-.14),(.02,h-.12),(0,h-.12)],'fonte',14); pipe([(-.10,0,h-.30),(.10,0,h-.30)],.012,'fonte',raw=True)
        with T(z=h-.12): lathe([(.05,0),(.11,.22),(0,.22)],'bec' if allume else 'verren',6); [pipe([(.052*math.cos(a),.052*math.sin(a),0),(.115*math.cos(a),.115*math.sin(a),.22)],.008,'fonte',raw=True) for a in [i*pi/3 for i in range(6)]]; lathe([(.14,.22),(.05,.32),(.02,.36),(0,.38)],'fonte',6)
BECS=[(3,4,-1,1),(7,4,1,-1),(9,7,1,1),(9,11,-1,1),(12,13,1,-1),(16,13,-1,1),(18,10,1,1),(18,7,-1,-1),(21,5,1,1),(25,5,-1,-1),(29,7,1,1),(29,11,-1,1),(31,15,1,-1),(35,15,-1,1)]
def bec_pos(b): i,j,sx,sy=b; ho=dseg_h(i*C_,-j*C_); return (i*C_+.625*sx,-j*C_+1.02*sy) if ho else (i*C_+1.02*sx,-j*C_+.625*sy)
# ------------------------------------------------------------ façades
def module(x,y,z,w=.95,h=1.18,ty='f',mat='platre',lit=0,prof=.16):
    """une travée de façade : fenêtre, porte, ou mur plein"""
    if ty=='m': box(w,prof,h,mat,b=.01,x=x,y=y,z=z+h/2); return
    fw,fh,fz=(.40,.74,.22) if ty=='f' else (.52,.92,.0); prism([(-w/2,0),(w/2,0),(w/2,h),(-w/2,h)],prof,mat,b=.006,rx=90,x=x,y=y,z=z,holes=[[(-fw/2,fz+.012),(fw/2,fz+.012),(fw/2,fz+fh),(-fw/2,fz+fh)]])
    v={0:'verren',1:'fenetre',2:None}[lit]
    if v: box(fw,.02,fh,v,b=0,x=x,y=y+.03,z=z+fz+fh/2); [box(.022,.03,fh,'fonte',b=0,x=x+k*fw*.0,y=y+.01,z=z+fz+fh/2) for k in(0,)]; [box(fw,.03,.02,'fonte',b=0,x=x,y=y+.01,z=z+fz+fh*q) for q in(.33,.68)]
    else: box(fw,.02,fh,'boue',b=0,x=x,y=y+.07,z=z+fz+fh/2); Q.random()<.5 and [box(fw*1.15,.03,.11,'bois',b=.004,x=x,y=y-.09,z=z+fz+.15+.24*k,ry=Q.uniform(-12,12)) for k in range(3)]
    box(fw+.12,prof+.05,.05,'pierre',b=.008,x=x,y=y-.01,z=z+fz-.01) if ty=='f' else None; box(fw+.14,prof+.06,.07,'pierre',b=.008,x=x,y=y-.01,z=z+fz+fh+.03)
    if ty=='f' and Q.random()<.30: [box(.17,.02,fh,'peintolive',b=.003,x=x+s*(fw/2+.09),y=y-.10,z=z+fz+fh/2,rz=s*Q.uniform(0,25)) for s in(-1,1)]
def garde(x,y,z,w): [cyl(.007,.24,'fonte',x=x-w/2+w*k/7,y=y,z=z+.12,seg=5) for k in range(8)]; box(w,.02,.02,'fonte',b=0,x=x,y=y,z=z+.24)
def immeuble(x,y,n,et,casse=0,mat='platre',prof=2.4,lits=.16):
    """n travées, et étages ; casse = part de la façade écroulée par le haut"""
    w=.95; h=1.18; prof_h=[et]*n
    if casse: s=Q.uniform(0,99); prof_h=[max(0,min(et,int(round(et*(1-casse)+1.6*noise.noise(Vector((i*.55+s,0,0)))*et*.9)))) for i in range(n)]
    for i in range(n):
        X=x+(i-(n-1)/2)*w
        for e in range(prof_h[i]):
            ty='p' if e==0 and i%3==1 else 'f'; vide=casse and Q.random()<.45; module(X,y,e*h+.02,w,h,ty,mat,2 if vide else (1 if Q.random()<lits else 0))
            if e==1 and ty=='f' and Q.random()<.7: garde(X,y-.16,e*h+.18,.72); box(.82,.18,.04,'pierre',b=.008,x=X,y=y-.13,z=e*h+.16)
        if casse and prof_h[i]<et:   # arrachement
            z=prof_h[i]*h
            for k in range(7): box(Q.uniform(.12,.26),.16,Q.uniform(.08,.30),mat if k%2 else 'brique',b=.02,x=X+Q.uniform(-.42,.42),y=y+Q.uniform(-.03,.03),z=z+Q.uniform(.0,.22),ry=Q.uniform(-20,20))
    for e in range(1,et+1):
        for i in range(n):
            if prof_h[i]>=e: box(w,.24,.07,'pierre',b=.012,x=x+(i-(n-1)/2)*w,y=y-.03,z=e*h)
    L=n*w; hmax=et*h
    for s in(-1,1):      # murs mitoyens en brique
        k=0 if s<0 else -1; hh=max(1,prof_h[k])*h; box(.14,prof,hh,'brique',b=.01,x=x+s*(L/2-.06),y=y+prof/2,z=hh/2)
    box(L,.14,max(prof_h)*h*(.75 if casse else 1),'brique',b=.01,x=x,y=y+prof,z=max(prof_h)*h*(.75 if casse else 1)/2)
    for e in range(1,et):
        if casse:
            for k in range(int(L/.28)): Q.random()<.75 and box(.09,prof*Q.uniform(.35,.95),.10,'bois',b=.01,x=x-L/2+.2+k*.28,y=y+prof*.55,z=e*h-.05,rx=Q.uniform(-5,9))
        elif 0: pass
    if not casse:        # toit d'ardoise à la Mansart
        box(L+.1,.10,.86,'ardoise',b=.01,x=x,y=y+.16,z=hmax+.42,rx=-14); box(L+.1,prof-.1,.06,'ardoise',b=.01,x=x,y=y+prof/2+.2,z=hmax+.86,rx=3)
        for i in range(n):
            if i%2==0: X=x+(i-(n-1)/2)*w; box(.44,.34,.58,'pierre',b=.01,x=X,y=y+.05,z=hmax+.36); box(.28,.02,.38,'fenetre' if Q.random()<lits else 'verren',b=0,x=X,y=y-.125,z=hmax+.34); prism([(-.26,0),(.26,0),(0,.18)],.40,'ardoise',b=.006,rx=90,x=X,y=y+.05,z=hmax+.64)
    for k in range(max(1,n//2)):
        X=x+Q.uniform(-L*.42,L*.42); z=(max(prof_h)*h*(.75 if casse else 1)); box(.62,.24,1.0,'brique',b=.015,x=X,y=y+prof-.1,z=z+.4); [cyl(.055,.24,'rouille',x=X-.2+.13*q,y=y+prof-.1,z=z+1.0,seg=10) for q in range(4)]
    if casse: eboulis(x,y-.55,L*.55,.8,int(70*n))
def eboulis(x,y,rx,ry,n,h=.55):
    for i in range(n):
        t=math.sqrt(Q.random()); a=Q.uniform(0,6.283); px,py=x+rx*t*math.cos(a),y+ry*t*math.sin(a); z=h*(1-t)**1.2*Q.uniform(.2,1); k=Q.random()
        if k<.45: box(.20,.10,.08,'brique',b=.008,x=px,y=py,z=z+.03,rz=Q.uniform(0,360),rx=Q.uniform(-40,40),ry=Q.uniform(-40,40))
        elif k<.86: s=Q.uniform(.10,.30); box(s,s*Q.uniform(.5,1),s*.6,Q.choice(('platre','pierre','granit')),b=.02,x=px,y=py,z=z+.04,rz=Q.uniform(0,360),rx=Q.uniform(-35,35),ry=Q.uniform(-35,35))
        elif k<.96: box(Q.uniform(.5,1.1),.08,.07,'bois',b=.008,x=px,y=py,z=z+.10,rz=Q.uniform(0,360),ry=Q.uniform(-24,24))
        else: pipe([(px,py,z),(px+.1,py+.05,z+.35),(px+.3,py+.1,z+.38)],.014,'rouille')
def ruine(i,j,w,h):        # une maison réduite à ses coins, dans son bloc de cases
    x0,x1=(i-.5)*C_+.10,(i+w-.5)*C_-.10; yh,yb=-(j-.5)*C_-.10,-(j+h-.5)*C_+.10; L=x1-x0; P=yh-yb; me='platre' if (i+j)%2 else 'pierre'
    H1=[Q.choice((1,2)) if k in(0,int(L/.95)-1 if 0 else 1) else 1 for k in range(2)]
    n=max(2,round(L/.95)); ww=L/n
    for k in range(n):
        X=x0+ww*(k+.5); t=1+(1 if (k==(i%n)) else 0)
        for e in range(t): module(X,yh-.08,e*1.0,ww,1.0,'f',me,2 if Q.random()<.7 else 1)
        for q in range(6): box(Q.uniform(.1,.24),.16,Q.uniform(.08,.34),me if q%2 else 'brique',b=.02,x=X+Q.uniform(-ww/2,ww/2),y=yh-.08,z=t*1.0+Q.uniform(0,.2),ry=Q.uniform(-20,20))
    s=1 if (i%2) else -1; X=x0+.08 if s<0 else x1-.08; m=max(2,round(P/.55))
    for k in range(m): hh=1.35*(1-k/m)**.8+.10; box(.16,P/m*1.02,hh,'brique' if k%2 else me,b=.015,x=X,y=yh-P/m*(k+.5),z=hh/2)
    X2=x1-.08 if s<0 else x0+.08
    for k in range(m): hh=.55*(1-k/m)+.08; box(.16,P/m*1.02,hh,me,b=.015,x=X2,y=yh-P/m*(k+.5),z=hh/2)
    for k in range(5): box(.08,P*Q.uniform(.4,.8),.09,'bois',b=.01,x=x0+.3+k*(L-.5)/4,y=(yh+yb)/2+.3,z=.95-Q.uniform(0,.25),rx=Q.uniform(8,34),rz=Q.uniform(-8,8))
    eboulis((x0+x1)/2,(yh+yb)/2-.25,L*.42,P*.36,120,.62)
def porte_brume():         # l'arche par où la Brume entre
    x,y=-.75,-4*C_
    for s in(-1,1):
        box(1.15,.95,2.9,'pierre',b=.03,x=x,y=y+s*1.72,z=1.45); [box(1.25,1.05,.10,'pierre',b=.02,x=x,y=y+s*1.72,z=z) for z in(.10,.95,2.05)]; [cyl(.12,2.3,'pierre',x=x+.60,y=y+s*1.72+q*.30,z=1.3,seg=16) for q in(-1,1)]
    prism([(1.26*math.cos(a),1.26*math.sin(a)) for a in np.linspace(0,pi,18)]+[(-2.2,0),(-2.2,1.75),(-.6,1.75),(-.35,1.30),(.10,1.62),(.5,1.9),(2.2,1.9),(2.2,0)],1.1,'pierre',b=.02,rx=90,rz=90,x=x,y=y,z=1.62) if 0 else None
    for k in range(15):
        a=pi*(k+.5)/15
        if k in(6,7): continue
        with T(x=x,y=y,z=1.62): box(1.12,.30,.46,'pierre',b=.03,y=1.42*math.cos(a),z=1.42*math.sin(a),rx=math.degrees(a)-90)
    for s in(-1,1): box(1.2,1.1,.62,'pierre',b=.03,x=x,y=y+s*1.75,z=3.2); [box(.16,.12,.34,'granit',b=.02,x=x+.62,y=y+s*1.75+q*.3,z=3.1) for q in(-1,0,1)]
    eboulis(x+.9,y+1.9,.8,.6,60,.4); eboulis(x+.8,y-1.9,.8,.6,60,.4)
def place_lanterne():
    x,y=38*C_,-15*C_; va=pavés_var(.24,.15,.12,5,.016,.010); L=[]
    for r in np.arange(1.55,2.9,.17):
        n=int(2*pi*r/.255)
        for k in range(n): a=2*pi*k/n+r; px,py=x+r*math.cos(a),y+r*math.sin(a); L.append((Q.randrange(5),px,py,-.045+Q.uniform(-.008,.008),math.degrees(a)+90,1,1,1))
    semis(va,L,'granit','place')
def decor():
    # rangée nord : immeubles éventrés, quelques fenêtres encore allumées
    x=-3.0; k=0; plan=[(4,3,0,'platre'),(3,3,.45,'pierre'),(5,3,0,'pierre'),(4,3,.55,'platre'),(5,4,.12,'platre'),(3,3,.6,'pierre'),(5,3,0,'platre'),(4,3,.4,'pierre'),(4,4,0,'platre'),(4,3,.5,'platre'),(5,3,.1,'pierre'),(4,3,.35,'platre'),(4,3,0,'pierre')]
    for n,et,c,m in plan: L=n*.95; immeuble(x+L/2,1.15+Q.uniform(-.1,.25),n,et,c,m); x+=L+Q.uniform(.02,.5)
    for i in range(9): eboulis(Q.uniform(0,50),.25,1.2,.35,24,.22)
    # flancs ouest et est, puis premier plan sombre au sud
    for y,h in((-1.2,2.4),(-9.2,2.0),(-12.6,2.7),(-16.4,1.7),(-20.5,2.3),(-24.8,1.8)): box(2.2,3.1,h,'dalles',b=.03,x=-2.2,y=y,z=h/2); box(2.3,3.2,.10,'ardoise',b=.01,x=-2.2,y=y,z=h+.05,ry=Q.uniform(4,12)); eboulis(-.75,y,.45,1.3,40,.5)
    for y,h in((-1.5,2.5),(-5.4,2.0),(-9.2,2.6),(-13.0,1.6),(-24.5,2.2)): box(2.2,3.2,h,'dalles',b=.03,x=52.3,y=y,z=h/2); box(2.3,3.3,.10,'ardoise',b=.01,x=52.3,y=y,z=h+.05,ry=-Q.uniform(4,12)); eboulis(50.9,y,.4,1.3,36,.5)
    x=-2
    while x<53:
        w=Q.uniform(.5,1.3); h=Q.uniform(.08,.95)**1.4
        if Q.random()<.72: box(w,.22,h,Q.choice(('brique','dalles','dalles')),b=.03,x=x+w/2,y=-28.55+Q.uniform(-.15,.15),z=h/2,rz=Q.uniform(-4,4))
        eboulis(x+w/2,-28.5,w*.7,.5,12,.30); x+=w+Q.uniform(-.05,.35)
    porte_brume(); place_lanterne()
    for r in RUI: ruine(*r)
    for b in BECS: bec(*bec_pos(b))
    for k in range(9):      # plaques d'égout, affiches
        (ax,ay),(bx,by)=SEG[k%7]; t=Q.uniform(.15,.85); cyl(.20,.02,'fonte',x=ax+(bx-ax)*t,y=ay+(by-ay)*t,z=.012,seg=24)
def ambiance(k):
    if k=='nuit': lights()
    elif k=='becs':
        w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0
        for b in BECS: x,y=bec_pos(b); light_pt(x,y-.02,1.78,(1,.60,.28),88,.10)
        light_pt(38*C_,-15*C_,3.0,(1,.62,.28),420,.3)
        for i,j,w_,h_ in RUI[:4]: light_pt((i+w_/2-.5)*C_,-(j+h_/2-.5)*C_,.5,(1,.38,.12),16,.15)
    else:
        w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.42,.46,.62,1); bg.inputs[1].default_value=.55
        def sun(d,col,e,ang): l=bpy.data.lights.new('s','SUN'); l.color=col; l.energy=e; l.angle=rad(ang); o=bpy.data.objects.new('s',l); o.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
        sun((7,2.0,3.0),(1,.64,.36),4.2,4); sun((-5,-6,5),(.66,.70,1),.5,40)
def scene(): reset(); kit.FAMC[0]='atelier'; pave_mouille(); rue(); sol_terre(); cours(); flaques(); decor(); o=bake('decor'); return o
def rendre(k,x0,x1,yh,yb,spp,ppu=2,nom=None,bandes=1,ss=1):
    """fenêtre en px logiques écran ; ppu = px image par px logique"""
    out=[]; W=(x1-x0)*ppu; Hh=(yb-yh)*ppu; bw=W//bandes; ov=16
    for b in range(bandes):
        a0=b*bw-(ov if b else 0); a1=(b+1)*bw+(ov if b<bandes-1 else 0); w=a1-a0; w+=w%2; cx=(x0+(a0+w/2)/ppu)/32; cy=-((yh+yb)/2)/32/SE; d=shoot(RAW+f'carte_{k}_{b}.exr',cam(cx,cy,w,Hh,32*ppu),w,Hh,spp,ss,transp=False,thr=.03); g=ov if b else 0; out.append({q:v[:,g:g+bw] for q,v in d.items()})
    return {q:np.concatenate([o[q] for o in out],1) for q in out[0]}
if __name__=='__main__':
    t=time.time(); scene(); print('scène',round(time.time()-t),'s',len(bpy.data.objects['decor'].data.vertices),flush=True); m=sys.argv[1]
    if m=='essai':
        k=sys.argv[2]; ambiance(k); d=rendre(k,X0,X1,YH,YB,16,1); d['c'][...,3]=1; apercu(d,'/tmp/carte.png',k=1,maps=False)
    elif m=='detail': ambiance('nuit'); a=[int(v) for v in sys.argv[2:6]]; d=rendre('d',*a,24,2); d['c'][...,3]=1; apercu(d,'/tmp/carte_d.png',k=1,maps=False)
    print('OK carte',round(time.time()-t),'s',flush=True)
