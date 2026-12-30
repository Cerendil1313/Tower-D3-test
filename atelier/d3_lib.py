# Atelier 3D Veilleurs III : outils de modelage + matieres + decor
import bpy, bmesh, math, random
from mathutils import Matrix, Vector, noise
R=random.Random(7)
pi=math.pi
def rad(a): return a*pi/180
STACK=[Matrix.Identity(4)]
class T:
    def __init__(s,x=0,y=0,z=0,rz=0,ry=0,rx=0,sc=1):
        s.m=Matrix.Translation((x,y,z))@Matrix.Rotation(rad(rz),4,'Z')@Matrix.Rotation(rad(ry),4,'Y')@Matrix.Rotation(rad(rx),4,'X')@Matrix.Scale(sc,4)
    def __enter__(s): STACK.append(STACK[-1]@s.m)
    def __exit__(s,*a): STACK.pop()
def ring(n,r=0,z=0,a0=0,arc=360):
    """boucle : for i,ctx in ring(...): with ctx: ..."""
    for i in range(n):
        a=a0+arc*i/(n if arc==360 else max(1,n-1))
        yield i,T(r*math.cos(rad(a)),r*math.sin(rad(a)),z,rz=a)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); CACHE.clear()
MATS={}; CACHE={}
AX={'z':Matrix.Identity(4),'x':Matrix.Rotation(pi/2,4,'Y'),'y':Matrix.Rotation(-pi/2,4,'X')}
def place(me,mat,x=0,y=0,z=0,ax='z',rz=0,ry=0,rx=0,sc=1,wn=False):
    ob=bpy.data.objects.new('o',me)
    if mat is not None:
        m=M(mat)
        if not me.materials: me.materials.append(m)
        if me.materials[0]!=m:
            ob.material_slots[0].link='OBJECT'; ob.material_slots[0].material=m
    L=Matrix.Translation((x,y,z))@Matrix.Rotation(rad(rz),4,'Z')@Matrix.Rotation(rad(ry),4,'Y')@Matrix.Rotation(rad(rx),4,'X')@AX[ax]
    if isinstance(sc,(tuple,list)): L=L@Matrix.Diagonal((*sc,1))
    else: L=L@Matrix.Scale(sc,4)
    ob.matrix_world=STACK[-1]@L
    bpy.context.scene.collection.objects.link(ob)
    if wn:
        w=ob.modifiers.new('w','WEIGHTED_NORMAL'); w.keep_sharp=True
    return ob
def fin(bm,ang=38,recalc=True):
    if recalc: bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=rad(ang)); return me
def cached(key,f):
    if key not in CACHE: CACHE[key]=f()
    return CACHE[key]
def lathe_me(p,seg=56,ang=38):
    bm=bmesh.new(); rows=[]
    for r,z in p:
        if r<1e-5: rows.append([bm.verts.new((0,0,z))])
        else: rows.append([bm.verts.new((r*math.cos(2*pi*i/seg),r*math.sin(2*pi*i/seg),z)) for i in range(seg)])
    for a,b in zip(rows,rows[1:]):
        for i in range(seg):
            j=(i+1)%seg
            if len(a)==1 and len(b)==1: continue
            if len(a)==1: bm.faces.new((a[0],b[i],b[j]))
            elif len(b)==1: bm.faces.new((a[i],a[j],b[0]))
            else: bm.faces.new((a[i],a[j],b[j],b[i]))
    return fin(bm,ang)
def lathe(p,mat,seg=56,ang=38,**k): return place(cached(('L',tuple(p),seg,ang),lambda:lathe_me(p,seg,ang)),mat,**k)
def cyl(r,h,mat,b=None,seg=40,r2=None,c=True,**k):
    """cylindre chanfreine, base en z=0 (ou centre si c)"""
    r2=r if r2 is None else r2; b=min(r,r2,h/2)*.18 if b is None else b; z=-h/2 if c else 0
    return lathe([(0,z),(r-b,z),(r,z+b),(r2,z+h-b),(r2-b,z+h),(0,z+h)],mat,seg,**k)
def tube(ro,ri,h,mat,b=.008,seg=40,c=True,**k):
    z=-h/2 if c else 0
    return lathe([(ri,z+b),(ri+b,z),(ro-b,z),(ro,z+b),(ro,z+h-b),(ro-b,z+h),(ri+b,z+h),(ri,z+h-b),(ri,z+b)],mat,seg,**k)
def ball(r,mat,seg=28,sz=1,**k):
    n=seg//2; return lathe([(abs(r*math.sin(pi*i/n)) if 0<i<n else 0,-r*sz*math.cos(pi*i/n)) for i in range(n+1)],mat,seg,60,**k)
def torus(R_,r,mat,seg=64,n=12,**k):
    p=[(R_+r*math.cos(2*pi*i/n),r*math.sin(2*pi*i/n)) for i in range(n+1)]
    return lathe(p,mat,seg,60,**k)
def box_me(s,b,seg=2):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co=Vector((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))
    if b: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=seg,profile=.5,affect='EDGES')
    return fin(bm,50)
def box(sx,sy,sz,mat,b=None,**k):
    b=min(sx,sy,sz)*.12 if b is None else b
    return place(cached(('B',round(sx,4),round(sy,4),round(sz,4),round(b,4)),lambda:box_me((sx,sy,sz),b)),mat,wn=True,**k)
def prism(pts,d,mat,b=.01,holes=(),**k):
    """polygone (x,y) extrude sur z, centre ; trous possibles"""
    def mk():
        bm=bmesh.new(); es=[]
        for lp in [pts,*holes]:
            vs=[bm.verts.new((p[0],p[1],-d/2)) for p in lp]
            es+=[bm.edges.new((vs[i],vs[(i+1)%len(vs)])) for i in range(len(vs))]
        if holes: bmesh.ops.triangle_fill(bm,use_beauty=True,edges=es)
        else: bm.faces.new(vs)
        ex=bmesh.ops.extrude_face_region(bm,geom=bm.faces[:])
        for v in ex['geom']:
            if isinstance(v,bmesh.types.BMVert): v.co.z+=d
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        if b:
            ed=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>1.2]
            ed=[e for e in ed if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6]
            try: bmesh.ops.bevel(bm,geom=ed,offset=b,segments=2,profile=.5,affect='EDGES',clamp_overlap=True)
            except Exception: pass
        return fin(bm,40)
    key=('P',tuple(map(tuple,pts)),d,b,tuple(tuple(map(tuple,h)) for h in holes))
    return place(cached(key,mk),mat,wn=True,**k)
def circ(r,n=24,cx=0,cy=0,a0=0): return [(cx+r*math.cos(2*pi*i/n+a0),cy+r*math.sin(2*pi*i/n+a0)) for i in range(n)]
def gear(r,n,d,mat,rim=.16,spokes=5,hub=.2,**k):
    """engrenage : denture + jante + rayons + moyeu"""
    t=2*pi*r/n*.5; pts=[]
    for i in range(n):
        a=2*pi*i/n; w=2*pi/n
        for da,rr in((-.30,r-t*.95),(-.17,r),(.17,r),(.30,r-t*.95)): pts.append((rr*math.cos(a+da*w),rr*math.sin(a+da*w)))
    ri=(r-t)*(1-rim)
    M0=T(k.get('x',0),k.get('y',0),k.get('z',0),k.get('rz',0),k.get('ry',0),k.get('rx',0))
    with M0:
        STACK.append(STACK[-1]@AX[k.get('ax','z')])
        prism(pts,d,mat,b=d*.08,holes=[circ(ri,48)])
        for i in range(spokes):
            a=360*i/spokes
            with T(rz=a): box(ri*1.02-hub*r*.8,r*.09,d*.55,mat,x=(ri+hub*r*.8)/2)
        cyl(hub*r,d*1.5,mat); cyl(hub*r*.5,d*2,'nickel' if 'nickel' in DEF else mat,seg=6)
        STACK.pop()
def fillet(pts,rf):
    P=[Vector(p) for p in pts]; out=[P[0]]
    for a,b,c in zip(P,P[1:],P[2:]):
        u=(a-b); v=(c-b); q=min(rf,u.length*.48,v.length*.48); u.normalize(); v.normalize(); p0=b+u*q; p1=b+v*q
        for i in range(7):
            t=i/6; out.append((1-t)**2*p0+2*t*(1-t)*b+t*t*p1)
    return out+[P[-1]]
def pipe(pts,r,mat,rf=.12,seg=6,raw=False):
    P=[Vector(p) for p in pts] if raw else fillet(pts,rf)
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=seg; cu.use_fill_caps=True
    s=cu.splines.new('POLY'); s.points.add(len(P)-1); s.use_smooth=True
    for i,p in enumerate(P): s.points[i].co=(*p,1)
    ob=bpy.data.objects.new('p',cu); cu.materials.append(M(mat)); ob.matrix_world=STACK[-1].copy()
    bpy.context.scene.collection.objects.link(ob); return ob
def sag(a,b,d,n=16):
    a=Vector(a);b=Vector(b); return [a.lerp(b,i/n)+Vector((0,0,-d*4*(i/n)*(1-i/n))) for i in range(n+1)]
def helix(r,h,turns,wire,mat,**k):
    n=int(turns*18)
    with T(**k): pipe([(r*math.cos(2*pi*turns*i/n),r*math.sin(2*pi*turns*i/n),h*i/n) for i in range(n+1)],wire,mat,raw=True,seg=4)
def bolt(r,mat,**k): cyl(r,r*1.1,mat,seg=6,b=r*.18,**k)
def rivet(r,mat,**k): lathe([(r*1.02,0),(r*.92,r*.35),(r*.6,r*.62),(0,r*.75)],mat,12,60,**k)
def chain(a,b,r,mat,s=0):
    a=Vector(a);b=Vector(b);n=max(2,int((b-a).length/(r*3.1)));P=sag(a,b,s,n)
    for i,(p,q) in enumerate(zip(P,P[1:])):
        d=(q-p); m=d.to_track_quat('X','Y').to_matrix().to_4x4()
        STACK.append(STACK[-1]@Matrix.Translation((p+q)/2)@m@Matrix.Rotation(pi/2*(i%2),4,'X'))
        torus(r,r*.3,mat,seg=14,n=6,sc=(1.45,1,1)); STACK.pop()
def blob_me(s,seed,amp=.05,fr=2.2,p=3.2,sub=4):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
    for v in bm.verts:
        c=v.co; k=(abs(c.x)**p+abs(c.y)**p+abs(c.z)**p)**(-1/p); c=c*k; n=noise.fractal(c*fr+Vector((seed*7.3,seed,0)),1,2,4)
        c=c*(1+amp*n); v.co=Vector((c.x*s[0],c.y*s[1],c.z*s[2]))
    return fin(bm,80)
def blob(s,mat,seed=0,amp=.05,fr=2.2,p=3.2,**k): return place(cached(('S',tuple(s),seed,amp,fr,p),lambda:blob_me(s,seed,amp,fr,p)),mat,**k)
def sandbag(**k):
    i=R.randrange(5); blob((.27,.155,.085),'toile',i,.13,1.9,3.0,**k)
def wall(n,r,a0,a1,rows,z=0,skip=()):
    for j in range(rows):
        for i in range(n):
            if (i,j) in skip: continue
            a=a0+(a1-a0)*(i+(.5 if j%2 else 0))/n+R.uniform(-2,2); q=r-j*.03+R.uniform(-.02,.02)
            sandbag(x=q*math.cos(rad(a)),y=q*math.sin(rad(a)),z=z+.08+j*.145,rz=a+90+R.uniform(-7,7),ry=R.uniform(-5,5),rx=R.uniform(-8,8))
def text(s,size,mat,ext=.002,**k):
    cu=bpy.data.curves.new('t','FONT'); cu.body=s; cu.size=size; cu.extrude=ext; cu.align_x='CENTER'; cu.align_y='CENTER'
    ob=bpy.data.objects.new('t',cu); cu.materials.append(M(mat))
    with T(**k): ob.matrix_world=STACK[-1].copy()
    bpy.context.scene.collection.objects.link(ob)
def shell(L,r,mat='obus',tip='laiton',**k):
    z=L
    with T(**k):
        lathe([(0,0),(r*.92,0),(r,.02*z),(r,.5*z),(r*.96,.62*z),(r*.8,.78*z),(r*.52,.9*z),(r*.34,.945*z)],mat,28,30)
        lathe([(r*.36,.94*z),(r*.34,.97*z),(r*.2,z),(0,z*1.01)],tip,20,30)
        tube(r*1.03,r*.9,.05*z,'cuivre',z=.1*z,seg=28,b=.002)
def light_pt(x,y,z,col,e,r=.05):
    l=bpy.data.lights.new('l','POINT'); l.color=col; l.energy=e; l.shadow_soft_size=r
    o=bpy.data.objects.new('l',l); o.location=(STACK[-1]@Vector((x,y,z))); bpy.context.scene.collection.objects.link(o)

# ------------------------------------------------------------ matieres
def H(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return tuple(((v+.055)/1.055)**2.4 if v>.04 else v/12.92 for v in c)+(1,)
# nom:(col,col2,metal,rough,usure couleur,usure,crasse,bump,echelle)
DEF={
 'acier':('#55585c','#3b3e42',1,.42,'#b9bcc0',.7,.7,.25,3),
 'acierbleu':('#262c38','#1a1e27',1,.3,'#9aa3b3',.55,.45,.12,3),
 'fonte':('#1d1d20','#131316',.75,.55,'#77777c',.6,.6,.8,4),
 'peintgris':('#3b454b','#2a3237',.0,.52,'#8b8d8e',1,1,.45,2.4),
 'peintbleu':('#3d4b5b','#2f3b49',.0,.6,'#7d7a76',1,1,.45,2.6),
 'peintolive':('#454530','#323223',.0,.62,'#7e7a6c',1,1,.45,2.6),
 'peintnoir':('#0d0e11','#08090b',.0,.22,'#8a7a5c',.45,.4,.05,2),
 'laiton':('#8f6f35','#6b5026',1,.33,'#e0bd78',.55,.85,.15,3),
 'laitonv':('#6a5227','#43391f',1,.45,'#cfa862',.5,1,.3,3),
 'bronze':('#5b4128','#39291b',1,.42,'#b98a55',.6,.95,.35,3),
 'cuivre':('#8d4c2f','#62331f',1,.36,'#d98f68',.5,.8,.15,3),
 'nickel':('#a9a59b','#86837b',1,.24,'#e8e5dc',.3,.6,.08,3),
 'verdet':('#2b544b','#3a2c1e',.35,.6,'#a86c45',1,1,.9,2.8),
 'rouille':('#5a321d','#2f1c14',.3,.8,'#7d5a44',.3,.8,.8,3),
 'obus':('#5c5a48','#46442f',.1,.48,'#8b8678',.8,.7,.2,3),
 'obusnoir':('#1b1c1f','#121316',.4,.4,'#8b8678',.7,.6,.2,3),
 'granit':('#6d6b69','#4d4c4d',0,.82,'#8c8a86',.4,1,1.0,3.2),
 'toile':('#62563f','#3d3525',0,.95,'#857658',.2,1,.7,3),
 'bache':('#3c3d2e','#2a2b21',0,.9,'#5b5a45',.3,.9,.6,3),
 'cuir':('#3a2115','#21130c',0,.5,'#7a5236',.6,.7,.4,5),
 'boue':('#1d160f','#120d09',0,.6,'#30261c',0,.7,1.0,3),
 'os':('#a89c84','#7d705a',0,.42,'#c9bfa8',.3,1,.3,3),
 'caout':('#121212','#0c0c0c',0,.6,'#2a2a2a',.4,.7,.2,4),
 'email':('#d9d4c4','#c5bda8',0,.25,'#8a7a5c',.2,.5,.0,3),
 'blanc':('#b9b4a4','#9b9686',0,.6,'#55585c',.6,.6,.0,3),
 'rougep':('#6d1c16','#4d130f',0,.4,'#8a7a5c',.6,.6,.1,3),
}
EMI={'braise':('#ff5a0a',3.0),'flamme':('#ffb45a',30),'brume':('#8a2dff',3.4),'brumec':('#9a66ff',9),'lueur':('#ff9d45',1.5)}
def M(name):
    if name in MATS: return MATS[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear()
    out=N.new('ShaderNodeOutputMaterial'); 
    def n(t,**k):
        q=N.new('ShaderNode'+t)
        for a,b in k.items():
            if a[0]=='_': setattr(q,a[1:],b)
            else: q.inputs[a.replace('_',' ')].default_value=b
        return q
    def ln(a,b): L.new(a,b)
    MATS[name]=m
    if name in EMI:
        c,e=EMI[name]; em=n('Emission',Strength=e); em.inputs[0].default_value=H(c)
        if name in('braise','brume'):
            g=n('NewGeometry'); no=n('TexNoise',Scale=9 if name=='braise' else 5,Detail=6,Distortion=1.2); ln(g.outputs['Position'],no.inputs['Vector'])
            r=n('MapRange'); r.inputs['From Min'].default_value=.42; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=.04*e; r.inputs['To Max'].default_value=e*1.6
            ln(no.outputs[0],r.inputs[0]); ln(r.outputs[0],em.inputs['Strength'])
        ln(em.outputs[0],out.inputs[0]); return m
    p=n('BsdfPrincipled'); ln(p.outputs[0],out.inputs[0])
    if name=='verre':
        p.inputs['Base Color'].default_value=(.93,.9,1,1); p.inputs['Transmission Weight'].default_value=1; p.inputs['Roughness'].default_value=.04; p.inputs['IOR'].default_value=1.25
        tr=n('BsdfTransparent'); lp=n('LightPath'); mx=n('MixShader'); ln(lp.outputs['Is Shadow Ray'],mx.inputs[0]); ln(p.outputs[0],mx.inputs[1]); ln(tr.outputs[0],mx.inputs[2]); ln(mx.outputs[0],out.inputs[0]); return m
    if name=='verren':
        p.inputs['Base Color'].default_value=(.02,.03,.05,1); p.inputs['Roughness'].default_value=.05; p.inputs['Coat Weight'].default_value=1; return m
    geo=n('NewGeometry')
    if name=='bois' or name=='noyer':
        tc=n('TexCoord'); oi=n('ObjectInfo'); mp=n('Mapping'); mp.inputs['Scale'].default_value=(1.1,11,11)
        ad=n('VectorMath',_operation='ADD'); sc=n('VectorMath',_operation='SCALE'); sc.inputs[0].default_value=(13,7,5); ln(oi.outputs['Random'],sc.inputs['Scale'])
        ln(tc.outputs['Object'],mp.inputs[0]); ln(mp.outputs[0],ad.inputs[0]); ln(sc.outputs[0],ad.inputs[1])
        no=n('TexNoise',Scale=2.6,Detail=9,Roughness=.65,Distortion=.6); ln(ad.outputs[0],no.inputs['Vector'])
        cr=n('ValToRGB'); e=cr.color_ramp; a,b=('#1d140d','#6a5038') if name=='bois' else ('#170a05','#5a2f18')
        e.elements[0].position=.3; e.elements[0].color=H(a); e.elements[1].position=.72; e.elements[1].color=H(b); ln(no.outputs[0],cr.inputs[0])
        hs=n('HueSaturation'); vr=n('MapRange'); vr.inputs['To Min'].default_value=.55; vr.inputs['To Max'].default_value=1.25; ln(oi.outputs['Random'],vr.inputs[0]); ln(vr.outputs[0],hs.inputs['Value']); ln(cr.outputs[0],hs.inputs['Color'])
        ao=n('AmbientOcclusion',Distance=.2,_samples=4); am=n('Mix',_data_type='RGBA',_blend_type='MULTIPLY'); am.inputs[0].default_value=.9; ln(hs.outputs[0],am.inputs[6]); ln(ao.outputs['AO'],am.inputs[7]); ln(am.outputs[2],p.inputs['Base Color'])
        p.inputs['Roughness'].default_value=.72 if name=='bois' else .3
        bu=n('Bump',Strength=.7 if name=='bois' else .15,Distance=.012); ln(no.outputs[0],bu.inputs['Height']); ln(bu.outputs[0],p.inputs['Normal']); return m
    if name=='pave':
        oi=n('ObjectInfo'); no=n('TexNoise',Scale=16,Detail=9,Roughness=.7); ln(geo.outputs['Position'],no.inputs['Vector'])
        cr=n('ValToRGB'); cr.color_ramp.elements[0].color=H('#1f2024'); cr.color_ramp.elements[1].color=H('#3f3f45'); ln(oi.outputs['Random'],cr.inputs[0])
        mu=n('Mix',_data_type='RGBA',_blend_type='MULTIPLY'); mu.inputs[0].default_value=.8; ln(cr.outputs[0],mu.inputs[6]); ln(no.outputs[0],mu.inputs[7]); ln(mu.outputs[2],p.inputs['Base Color'])
        n2=n('TexNoise',Scale=.8,Detail=4); ln(geo.outputs['Position'],n2.inputs['Vector']); r=n('MapRange'); r.inputs['From Min'].default_value=.4; r.inputs['From Max'].default_value=.62; r.inputs['To Min'].default_value=.24; r.inputs['To Max'].default_value=.85; ln(n2.outputs[0],r.inputs[0]); ln(r.outputs[0],p.inputs['Roughness'])
        bu=n('Bump',Strength=.9,Distance=.014); ln(no.outputs[0],bu.inputs['Height']); ln(bu.outputs[0],p.inputs['Normal']); return m
    c1,c2,me,ro,wc,wa,gr,bp,sc=DEF[name]
    nA=n('TexNoise',Scale=sc,Detail=8,Roughness=.62); nB=n('TexNoise',Scale=sc*9,Detail=7,Roughness=.65)
    st=n('Mapping'); st.inputs['Scale'].default_value=(7,7,.7); nC=n('TexNoise',Scale=1.6,Detail=5); ln(geo.outputs['Position'],st.inputs[0]); ln(st.outputs[0],nC.inputs['Vector'])
    for q in(nA,nB): ln(geo.outputs['Position'],q.inputs['Vector'])
    def rmp(s,a,b,c=0,d=1):
        r=n('MapRange'); r.inputs['From Min'].default_value=a; r.inputs['From Max'].default_value=b; r.inputs['To Min'].default_value=c; r.inputs['To Max'].default_value=d; ln(s,r.inputs[0]); return r.outputs[0]
    def mth(op,a,b):
        q=n('Math',_operation=op,_use_clamp=op in('ADD','MULTIPLY'))
        for i,v in enumerate((a,b)):
            if isinstance(v,(int,float)): q.inputs[i].default_value=v
            else: ln(v,q.inputs[i])
        return q.outputs[0]
    def mix(f,a,b):
        q=n('Mix',_data_type='RGBA'); ln(f,q.inputs[0])
        for i,v in((6,a),(7,b)):
            if isinstance(v,tuple): q.inputs[i].default_value=v
            else: ln(v,q.inputs[i])
        return q.outputs[2]
    col=mix(rmp(nA.outputs[0],.35,.68),H(c1),H(c2))
    # aretes usees
    bv=n('Bevel',Radius=.022,_samples=3); dt=n('VectorMath',_operation='DOT_PRODUCT'); ln(bv.outputs[0],dt.inputs[0]); ln(geo.outputs['Normal'],dt.inputs[1])
    ed=rmp(dt.outputs['Value'],.995,.86); br=rmp(nB.outputs[0],.36,.6); chip=mth('MULTIPLY',rmp(nA.outputs[0],.60,.66),rmp(nB.outputs[0],.52,.58))
    w=mth('MULTIPLY',mth('ADD',mth('MULTIPLY',ed,br),mth('MULTIPLY',chip,.8 if me<.5 else .15)),wa)
    # crasse dans les creux + coulures
    ao=n('AmbientOcclusion',Distance=.28,_samples=2); g1=mth('MULTIPLY',rmp(ao.outputs['AO'],.92,.35),rmp(nB.outputs[0],.25,.6,.55,1)); g2=mth('MULTIPLY',rmp(nC.outputs[0],.50,.70),.6)
    g=mth('MULTIPLY',mth('ADD',g1,g2),gr*.85)
    if name.startswith('peint') and name!='peintnoir':
        ru=mth('MULTIPLY',rmp(nC.outputs[0],.50,.66),rmp(nA.outputs[0],.45,.62)); ru2=mth('MULTIPLY',mth('ADD',mth('MULTIPLY',ru,.75),mth('MULTIPLY',chip,.6)),.85); col=mix(ru2,col,H('#4a2917'))
    col=mix(w,col,H(wc)); col=mix(g,col,H('#0e0a07' if name!='verdet' else '#1a0f09')); ln(col,p.inputs['Base Color'])
    rr=mth('ADD',ro-.12,mth('MULTIPLY',nB.outputs[0],.24)); q=n('Mix'); ln(g,q.inputs[0]); ln(rr,q.inputs[2]); q.inputs[3].default_value=.82; ln(q.outputs[0],p.inputs['Roughness'])
    mm=mth('ADD',me,mth('MULTIPLY',w,.9 if wc[1] not in '3' else 0)) if name in('peintgris','peintnoir','fonte') else None
    mb=mth('MULTIPLY',mm if mm is not None else me,mth('SUBTRACT',1,mth('MULTIPLY',g,.8))); ln(mb,p.inputs['Metallic'])
    if name=='peintnoir': p.inputs['Coat Weight'].default_value=.6
    bu=n('Bump',Strength=min(1,bp),Distance=.01); ln(nB.outputs[0],bu.inputs['Height'])
    if name=='toile' or name=='bache':
        tc=n('TexCoord'); wv=n('TexWave',Scale=26,Distortion=.6); wv.bands_direction='X'; wv2=n('TexWave',Scale=26,Distortion=.6); wv2.bands_direction='Z'
        ln(tc.outputs['Object'],wv.inputs[0]); ln(tc.outputs['Object'],wv2.inputs[0]); b2=n('Bump',Strength=.35,Distance=.004); ln(mth('MULTIPLY',wv.outputs[1],wv2.outputs[1]),b2.inputs['Height']); ln(bu.outputs[0],b2.inputs['Normal']); ln(b2.outputs[0],p.inputs['Normal'])
    else: ln(bu.outputs[0],p.inputs['Normal'])
    return m

# ------------------------------------------------------------ decor
def cam_look(loc,tgt,lens=60,ortho=None,fstop=None):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=lens
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    if fstop: c.dof.use_dof=True; c.dof.aperture_fstop=fstop; c.dof.focus_distance=(Vector(tgt)-Vector(loc)).length-.9
    bpy.context.scene.collection.objects.link(o); return o
def area(loc,tgt,size,col,e):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.color=col; l.energy=e; o=bpy.data.objects.new('a',l); o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; bpy.context.scene.collection.objects.link(o)
def fogcard(y,h,col,a,seed,w=40):
    m=bpy.data.materials.new('fog'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; N.clear(); L=nt.links
    o=N.new('ShaderNodeOutputMaterial'); mx=N.new('ShaderNodeMixShader'); tr=N.new('ShaderNodeBsdfTransparent'); em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=H(col); em.inputs[1].default_value=1
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(seed,seed*2,0); mp.inputs['Scale'].default_value=(.16,.3,1); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.4; no.inputs['Detail'].default_value=7; no.inputs['Distortion'].default_value=.7
    L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],no.inputs['Vector'])
    sp=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sp.inputs[0])
    r=N.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.inputs['From Min'].default_value=h; r.inputs['From Max'].default_value=0; L.new(sp.outputs[1],r.inputs[0])
    r2=N.new('ShaderNodeMapRange'); r2.inputs['From Min'].default_value=.3; r2.inputs['From Max'].default_value=.75; r2.inputs['To Max'].default_value=a; L.new(no.outputs[0],r2.inputs[0])
    mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L.new(r.outputs[0],mu.inputs[0]); L.new(r2.outputs[0],mu.inputs[1]); L.new(mu.outputs[0],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(em.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0])
    me=bpy.data.meshes.new('f'); me.from_pydata([(-w/2,0,0),(w/2,0,0),(w/2,h,0),(-w/2,h,0)],[],[(0,1,2,3)]); me.materials.append(m)
    ob=bpy.data.objects.new('f',me); ob.location=(0,y,-.05); ob.rotation_euler=(pi/2,0,0); ob.visible_shadow=False; ob.visible_diffuse=False; ob.visible_glossy=False; bpy.context.scene.collection.objects.link(ob); return ob
def stage(hero=True):
    q=random.Random(3)
    var=[box_me((.200,.194,.2),.020,3) for _ in range(1)]
    for me in list(var):
        for s in range(4):
            c=me.copy()
            for v in c.vertices: v.co+=Vector(noise.noise_vector(v.co*7+Vector((s*9,0,0))))*.017
            var.append(c)
    x0,x1,y0,y1=(-7,7,-4.6,8) if hero else (-6,6,-5,5)
    y=y0;j=0
    while y<y1:
        x=x0+(j%2)*.106
        while x<x1:
            place(var[q.randrange(5)],'pave',x=x+q.uniform(-.008,.008),y=y,z=-.1+q.uniform(-.014,.012)+.02*math.sin(x*.9+y*.6),rz=q.uniform(-2.5,2.5),rx=q.uniform(-2,2),ry=q.uniform(-2,2)); x+=.212
        y+=.205;j+=1
    me=bpy.data.meshes.new('g'); s=40; me.from_pydata([(-s,-s,0),(s,-s,0),(s,s,0),(-s,s,0)],[],[(0,1,2,3)]); place(me,'boue',z=-.045)
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=H('#1b2333'); bg.inputs[1].default_value=.55
    area((-5.5,5,7.5),(0,0,.6),3.2,(.60,.74,1),1450)      # lune, contre-jour
    area((5.5,-4.2,4.6),(.3,0,.7),1.3,(1,.76,.52),900)    # bec de gaz
    area((-5.5,-5.5,3.2),(0,0,.8),4,(.68,.76,.95),260)   # debouchage froid
    area((6,6,3),(0,0,1),2.5,(.68,.56,1),650)              # lisere brume
    if hero:
        for i in range(9):
            wd=q.uniform(3.0,3.7); h=q.uniform(6.5,8); x=-14.5+i*3.6; y=15
            box(wd,1,h,'granit',b=.02,x=x,y=y,z=h/2)
            for zz in(1.9,3.7,5.5): box(wd+.08,1.12,.09,'granit',b=.01,x=x,y=y,z=zz)
            for a in range(4):
                for b in range(4):
                    X=x+(a-1.5)*wd/4.3; Z=1.0+b*1.8; lit=q.random()<.2
                    box(.62,.08,1.22,'granit',b=.01,x=X,y=14.49,z=Z); box(.44,.05,1.04,'lueur' if lit else 'verren',b=0,x=X,y=14.44,z=Z); box(.03,.05,1.04,'fonte',b=0,x=X,y=14.40,z=Z); box(.44,.05,.03,'fonte',b=0,x=X,y=14.40,z=Z+.15)
                    if b: [box(.012,.02,.3,'fonte',b=0,x=X+(k-3.5)*.075,y=14.25,z=Z-.42) for k in range(8)]; box(.62,.03,.03,'fonte',b=0,x=X,y=14.25,z=Z-.27)
        for x in(-4.9,.0,5.0):
            with T(x=x,y=7.6):
                lathe([(.2,0),(.2,.1),(.12,.2),(.09,.5),(.055,.7),(.045,2.5),(.07,2.55),(.03,2.62),(0,2.62)],'fonte',20); lathe([(.09,2.62),(.17,3.0),(0,3.0)],'flamme',6); lathe([(.2,3.0),(.05,3.2),(0,3.25)],'fonte',6); light_pt(0,-.3,2.8,(1,.62,.3),130,.12)
        box(40,6,.24,'granit',b=.03,y=11.4,z=.05)
        fogcard(13,9,'#39435c',.95,3); fogcard(10,5.5,'#3d4562',.75,11); fogcard(6.6,3.2,'#45466a',.55,23); fogcard(3.2,1.1,'#4a4668',.36,31)
def render(path,cam,w,h,spp):
    s=bpy.context.scene; s.camera=cam; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.06
    c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.diffuse_bounces=2; c.glossy_bounces=4; c.transmission_bounces=6; c.transparent_max_bounces=12; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=.32
    s.render.image_settings.file_format='PNG'; s.render.filepath=path; s.render.use_persistent_data=True; bpy.ops.render.render(write_still=True)
