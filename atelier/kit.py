# VEILLEURS III, niveau vitrine : chaîne de rendu. Tout part de d3/lib.py (modelage + matières usées).
import sys,os,math,json,time,random
import numpy as np
SRC=open('/home/claude/d3/lib.py').read()
# les matières suivent le modèle (et non le monde) : une tête qui tourne garde son usure
SRC=SRC.replace("    geo=n('NewGeometry')\n","    geo=n('NewGeometry'); tcO=n('TexCoord'); PO=tcO.outputs['Object']; aL=n('Attribute',_attribute_name='pl'); aR=n('Attribute',_attribute_name='pr')\n",1)
SRC=SRC.replace("geo.outputs['Position']","PO")
SRC=SRC.replace("tc=n('TexCoord'); oi=n('ObjectInfo'); mp=n('Mapping')","mp=n('Mapping')").replace("ln(oi.outputs['Random'],sc.inputs['Scale'])","ln(aR.outputs['Fac'],sc.inputs['Scale'])").replace("ln(tc.outputs['Object'],mp.inputs[0]); ln(mp.outputs[0],ad.inputs[0])","ln(aL.outputs['Vector'],mp.inputs[0]); ln(mp.outputs[0],ad.inputs[0])").replace("ln(oi.outputs['Random'],vr.inputs[0])","ln(aR.outputs['Fac'],vr.inputs[0])")
SRC=SRC.replace("oi=n('ObjectInfo'); no=n('TexNoise',Scale=16","no=n('TexNoise',Scale=16").replace("ln(oi.outputs['Random'],cr.inputs[0])","ln(aR.outputs['Fac'],cr.inputs[0])")
SRC=SRC.replace("tc=n('TexCoord'); wv=","wv=").replace("ln(tc.outputs['Object'],wv.inputs[0]); ln(tc.outputs['Object'],wv2.inputs[0])","ln(aL.outputs['Vector'],wv.inputs[0]); ln(aL.outputs['Vector'],wv2.inputs[0])")
exec(compile(SRC,'lib.py','exec'),globals())
SE,CE=.75,math.sqrt(1-.75**2); PPU=64; ZMAX=8.
RAW='/home/claude/v3/raw/'; OUT='/home/claude/v3/assets/'

def bake(name='mod',keep=()):
    """réunit toutes les pièces posées en un seul maillage, avec coordonnées propres et hasard par pièce"""
    dg=bpy.context.evaluated_depsgraph_get(); obs=[o for o in bpy.context.scene.collection.objects if o.type in('MESH','CURVE','FONT') and o.name not in keep and not o.get('fini')]
    new=[]
    for o in obs:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=False,depsgraph=dg)
        if not len(me.vertices): continue
        ms=[q.material for q in o.material_slots]; me.materials.clear(); [me.materials.append(q) for q in ms]
        n=len(me.vertices); co=np.empty(n*3,np.float32); me.vertices.foreach_get('co',co)
        a=me.attributes.new('pl','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',co); b=me.attributes.new('pr','FLOAT','POINT'); b.data.foreach_set('value',np.full(n,R.random(),np.float32))
        q=bpy.data.objects.new('q',me); q.matrix_world=o.matrix_world.copy(); bpy.context.scene.collection.objects.link(q); new.append(q)
    for o in obs: bpy.data.objects.remove(o)
    root=bpy.data.objects.new(name,bpy.data.meshes.new(name)); bpy.context.scene.collection.objects.link(root)
    with bpy.context.temp_override(active_object=root,object=root,selected_objects=new+[root],selected_editable_objects=new+[root]): bpy.ops.object.join()
    root['fini']=1; return root
def lights(k=1,warm=1,moon=1):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; nt=w.node_tree; N=nt.nodes; bg=N['Background']
    tc=N.new('ShaderNodeTexCoord'); sp=N.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sp.inputs[0]); cr=N.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements
    e[0].position=.0; e[0].color=H('#0d0c0e'); e[1].position=1; e[1].color=H('#2c3a56'); q=e.new(.5); q.color=H('#3a3446'); q=e.new(.62); q.color=H('#242c42'); nt.links.new(sp.outputs[2],cr.inputs[0]); mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=-1; nt.links.new(sp.outputs[2],mr.inputs[0]); nt.links.new(mr.outputs[0],cr.inputs[0]); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.6; no.inputs['Detail'].default_value=6; no.inputs['Roughness'].default_value=.62; no.inputs['Distortion'].default_value=.5; nt.links.new(tc.outputs['Generated'],no.inputs['Vector'])
    nr=N.new('ShaderNodeMapRange'); nr.inputs['From Min'].default_value=.44; nr.inputs['From Max'].default_value=.72; nt.links.new(no.outputs[0],nr.inputs[0]); up=N.new('ShaderNodeMapRange'); up.inputs['From Min'].default_value=.05; up.inputs['From Max'].default_value=.35; nt.links.new(sp.outputs[2],up.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; nt.links.new(nr.outputs[0],mu.inputs[0]); nt.links.new(up.outputs[0],mu.inputs[1])
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; nt.links.new(mu.outputs[0],mx.inputs[0]); nt.links.new(cr.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=H('#7f90b4'); nt.links.new(mx.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=.75*k
    def sun(d,col,e,ang):
        l=bpy.data.lights.new('s','SUN'); l.color=col; l.energy=e*k; l.angle=rad(ang); o=bpy.data.objects.new('s',l); o.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
    sun((-5.2,4.6,7.2),(.60,.74,1),3.1*moon,9); sun((5.5,-4.6,4.4),(1,.70,.42),1.5*warm,14); sun((-5,-6,4),(.66,.76,1),.40,40); sun((6,6,3),(.70,.56,1),1.25,12)
def cam(cx,cy,w,h,ppu=PPU):
    """caméra du jeu : (cx,cy) = point du sol (en unités, z=0) au centre de l'image de w×h pixels"""
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); D=60; t=Vector((cx,cy,0)); o.location=t+Vector((0,-CE*D,SE*D)); o.rotation_euler=(t-o.location).to_track_quat('-Z','Y').to_euler()
    c.type='ORTHO'; c.ortho_scale=max(w,h)/ppu; c.clip_end=400; bpy.context.scene.collection.objects.link(o); return o
def shoot(path,cam,w,h,spp=16,ss=2,transp=True,thr=.05):
    s=bpy.context.scene; vl=bpy.context.view_layer; s.camera=cam; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=thr
    c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.transmission_bounces=5; c.transparent_max_bounces=10; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4
    s.render.resolution_x=w*ss; s.render.resolution_y=h*ss; s.render.resolution_percentage=100; s.render.film_transparent=transp; s.render.use_persistent_data=True
    for a in('normal','position','diffuse_color','glossy_color','emit'): setattr(vl,'use_pass_'+a,True)
    f=s.render.image_settings; f.media_type='MULTI_LAYER_IMAGE' if hasattr(f,'media_type') else f.file_format; f.file_format='OPEN_EXR_MULTILAYER'; f.color_depth='16'; f.exr_codec='ZIP'; s.render.filepath=path; bpy.ops.render.render(write_still=True)
    return load(path,ss)
def load(path,ss=2):
    import OpenEXR
    ch={}
    with OpenEXR.File(path,separate_channels=True) as f:
        for p in f.parts:
            for k in list(p.channels):
                q='.'.join(k.split('.')[-2:])
                if q.startswith(('Noisy','Emission')): continue
                v=p.channels[k].pixels.astype(np.float32)
                if ss>1: H_,W_=v.shape; v=v.reshape(H_//ss,ss,W_//ss,ss).mean((1,3))
                ch[q]=v
    g=lambda n,c: np.stack([ch[f'{n}.{q}'] for q in c],-1)
    return {'c':g('Combined','RGBA'),'n':g('Normal','XYZ'),'p':g('Position','XYZ'),'a':g('Diffuse Color','RGB')+.6*g('Glossy Color','RGB')}
def tone(x,ex=1.25):
    x=np.clip(x*ex,0,None); y=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return np.clip(y,0,1)**(1/2.2)
def apercu(d,path,bg=(.030,.032,.042),k=2,maps=True):
    import cv2
    a=d['c'][...,3:4]; im=tone(d['c'][...,:3]+(1-a)*np.array(bg)); L=[im]
    if maps:
        aa=np.clip(a,1e-4,1); hz=(d['p'][...,2]>.02)[...,None]; L+=[np.clip(d['a'],0,1)**(1/2.2),np.where(a>.02,d['n']/aa*.5+.5,0)*1,np.repeat(np.clip(d['p'][...,2:3]/aa/3.5,0,1),3,-1)]
    q=np.concatenate(L,1); q=(np.clip(q,0,1)*255).astype(np.uint8)[...,::-1]; cv2.imwrite(path,cv2.resize(q,None,fx=k,fy=k,interpolation=cv2.INTER_LANCZOS4) if k!=1 else q)
# ------------------------------------------------------------ vitraux et verres aux couleurs d'une famille
PAL={'gun':('#ff9a2a','#ffc861','#c9541a'),'mortar':('#ff4412','#ff8a2a','#a01606'),'tesla':('#3f9bff','#a6e4ff','#2a49d8'),'phare':('#ffdf8c','#fff4d0','#dc9c34'),'brume':('#8a4dff','#c79bff','#4a1fb0'),'atelier':('#ffa648','#ffcf88','#b8641e')}
FAMC=['gun']
_M=M
def M(name):
    if name in MATS or name not in('vitrail','lampe','brulant','givre'): return _M(name)
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear(); out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); L.new(em.outputs[0],out.inputs[0]); MATS[name]=m; P=PAL[FAMC[0]]
    if name=='lampe': em.inputs[0].default_value=H(P[1]); em.inputs[1].default_value=2.6 if FAMC[0]=='atelier' else 4.2; return m
    if name=='brulant': em.inputs[0].default_value=H('#ff5a14'); em.inputs[1].default_value=2.2; return m
    tc=N.new('ShaderNodeTexCoord'); vo=N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=17; vd=N.new('ShaderNodeTexVoronoi'); vd.feature='DISTANCE_TO_EDGE'; vd.inputs['Scale'].default_value=17
    for q in(vo,vd): L.new(tc.outputs['Object'],q.inputs['Vector'])
    sp=N.new('ShaderNodeSeparateColor'); L.new(vo.outputs['Color'],sp.inputs[0]); cr=N.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation='CONSTANT'; e=cr.color_ramp.elements; e[0].position=0; e[0].color=H(P[0]); e[1].position=.5; e[1].color=H(P[1]); q=e.new(.78); q.color=H(P[2]); L.new(sp.outputs[0],cr.inputs[0]); L.new(cr.outputs[0],em.inputs[0])
    mr=N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.02; mr.inputs['From Max'].default_value=.09; mr.inputs['To Min'].default_value=.02; mr.inputs['To Max'].default_value=1.3 if FAMC[0]=='atelier' else 3.2; L.new(vd.outputs['Distance'],mr.inputs[0]); L.new(mr.outputs[0],em.inputs[1]); return m
def mod(p,rep=()):
    s=open(p).read().replace('from lib import *','')
    for a,b in rep: s=s.replace(a,b)
    g=dict(globals()); exec(compile(s,p,'exec'),g); return g
def sol(cat=True,s=9):
    me=bpy.data.meshes.new('g'); me.from_pydata([(-s,-s,0),(s,-s,0),(s,s,0),(-s,s,0)],[],[(0,1,2,3)]); g=place(me,'caout'); g.is_shadow_catcher=cat; g['fini']=1; return g

# ------------------------------------------------------------ planches : plusieurs poses dans une seule image
VUE=Vector((0,CE,-SE)); KC=2.
def bornes(co,angs,mg=3):
    """boîte écran commune (en px, y vers le bas) d'un nuage de points tourné selon angs"""
    lo=np.array([1e9,1e9]); hi=-lo
    for a in angs:
        c,s=math.cos(rad(a)),math.sin(rad(a)); x=co[:,0]*c-co[:,1]*s; y=co[:,0]*s+co[:,1]*c; sy=-(y*SE+co[:,2]*CE); q=np.stack([x,sy],1); lo=np.minimum(lo,q.min(0)); hi=np.maximum(hi,q.max(0))
    lo=np.floor(lo*PPU/2-mg/2)*2; hi=np.ceil(hi*PPU/2+mg/2)*2; return lo.astype(int),hi.astype(int)
def coords(o): n=len(o.data.vertices); a=np.empty(n*3,np.float32); o.data.vertices.foreach_get('co',a); a=a.reshape(-1,3); m=np.array(o.matrix_world); return a@m[:3,:3].T+m[:3,3]
def grille(n): c=max(1,round(math.sqrt(n*1.5))); return c,math.ceil(n/c)
def planche_poses(poses,lo,hi,path,spp=10,ss=2,cols=None,eps=7.,mpx=2.6):
    """poses = liste de (objets, matrice) ; chaque pose dans sa case. Rendu par tranches pour la mémoire. z corrigé."""
    w,h=int(hi[0]-lo[0]),int(hi[1]-lo[1]); n=len(poses); c=cols or grille(n)[0]; r=math.ceil(n/c); W=c*w; col=bpy.context.scene.collection; ax,ay=-lo[0],-lo[1]; srcs={o.name for obs,m in poses for o in obs}
    for nme in srcs: bpy.data.objects[nme].hide_render=True
    par=max(1,int(mpx*1e6/(ss*ss*W*h))); parts=[]
    for r0 in range(0,r,par):
        nr=min(par,r-r0); H_=nr*h; z0=np.zeros((H_,W),np.float32); tmp=[]; lot=list(enumerate(poses))[r0*c:(r0+nr)*c]
        for k,(obs,m) in lot:
            j=k-r0*c; cx,cy=(j%c)*w+ax,(j//c)*h+ay; dx=(cx-W/2)/PPU; dy=-(cy-H_/2)/PPU/SE; off=Matrix.Translation(Vector((dx,dy,0))+VUE*(j*eps)); z0[(j//c)*h:(j//c+1)*h,(j%c)*w:(j%c+1)*w]=-SE*j*eps
            for o in obs: q=bpy.data.objects.new('i',o.data); q.matrix_world=off@m@o.matrix_world; col.objects.link(q); q['fini']=1; tmp.append(q)
        ca=cam(0,0,W,H_); ca.data.clip_end=60+len(lot)*eps+80; d=shoot(path,ca,W,H_,spp,ss); d['p'][...,2]-=z0*d['c'][...,3]; parts.append(d)
        for q in tmp: bpy.data.objects.remove(q)
    d={k:np.concatenate([q[k] for q in parts],0) for k in parts[0]}; return d,dict(w=w,h=h,ax=int(ax),ay=int(ay),cols=c,n=n)
def enc(d,name,meta,q=88,qg=84,zk=ZMAX):
    """écrit name.webp (couleur + alpha) et name_g.webp (matière | normale | hauteur, à demi-taille)"""
    import cv2
    from PIL import Image
    a=np.clip(d['c'][...,3],0,1); A=np.maximum(a,1e-3)[...,None]; rgb=np.clip(d['c'][...,:3]/A,0,None); alb=np.clip(d['a']/A,0,1); nor=d['n']/A; z=np.clip(d['p'][...,2]/A[...,0],0,zk)
    seuil=.35 if (a>=.35).any() else .02; m=(a<seuil).astype(np.uint8)
    if m.any() and not m.all():     # on étale les couleurs de 6 px sous la transparence, puis valeurs neutres
        dd,lab=cv2.distanceTransformWithLabels(m,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(m==0); lut=np.zeros((lab.max()+1,2),np.int32); lut[lab[ys,xs]]=np.stack([ys,xs],1); j=lut[lab]; jy,jx=j[...,0],j[...,1]; mm=m>0; loin=dd>7
        rgb=np.where((a<.02)[...,None],rgb[jy,jx],rgb); alb=np.where(mm[...,None],alb[jy,jx],alb); nor=np.where(mm[...,None],nor[jy,jx],nor); z=np.where(mm,z[jy,jx],z)
        rgb[loin&(a<.02)]=0; alb[loin]=.05; nor[loin]=(0,0,1); z[loin]=0
    c8=np.clip(rgb/KC,0,1)**(1/2.2)*255; im=np.dstack([c8,a*255]).round().astype(np.uint8); Image.fromarray(im,'RGBA').save(OUT+name+'.webp',quality=q,method=5,exact=True,alpha_quality=92)
    H_,W=a.shape; hw,hh=W//2,H_//2; ds=lambda v: cv2.resize(v.astype(np.float32),(hw,hh),interpolation=cv2.INTER_AREA)
    nn=ds(nor); nn/=np.maximum(np.linalg.norm(nn,axis=-1,keepdims=True),1e-3); zh=ds(z)
    if (meta.get('n') or 1)>1 or (meta.get('cols') or 1)>1:      # planche : on répare la hauteur au bord de chaque case (voir retouche_z.py)
        from retouche_z import nettoie
        w_,h_=meta['w']//2,meta['h']//2
        for j_ in range(H_//meta['h']):
            for i_ in range(W//meta['w']): zh[j_*h_:(j_+1)*h_,i_*w_:(i_+1)*w_]=nettoie(a[j_*2*h_:(j_+1)*2*h_,i_*2*w_:(i_+1)*2*w_],zh[j_*h_:(j_+1)*h_,i_*w_:(i_+1)*w_])
    zz=np.repeat((zh/zk)[...,None],3,-1); g=np.concatenate([np.clip(ds(alb),0,1)**(1/2.2),nn*.5+.5,zz],0); Image.fromarray((np.clip(g,0,1)*255).round().astype(np.uint8),'RGB').save(OUT+name+'_g.webp',quality=qg,method=5)
    META[name]=meta; p=OUT+'meta.json'; import fcntl
    with open(OUT+'.lock','w') as lk:
        fcntl.flock(lk,fcntl.LOCK_EX); D=json.load(open(p)) if os.path.exists(p) else {}; D[name]=meta; json.dump(D,open(p,'w'),separators=(',',':'))
    return (os.path.getsize(OUT+name+'.webp')+os.path.getsize(OUT+name+'_g.webp'))//1024
META={}
def seul(o,path,spp=16,ss=2,mg=4,ombre=(.9,.5),**k):
    """un objet fixe avec son ombre portée au sol"""
    co=coords(o); lo,hi=bornes(co,[0],mg); hi[0]+=int(ombre[0]*PPU); hi[1]+=int(ombre[1]*PPU*.6); lo[0]-=4; hi=hi//2*2; lo=lo//2*2; sol(); w,h=int(hi[0]-lo[0]),int(hi[1]-lo[1]); cx,cy=(lo[0]+hi[0])/2/PPU,-(lo[1]+hi[1])/2/PPU/SE
    d=shoot(path,cam(cx,cy,w,h),w,h,spp,ss); return d,dict(w=w,h=h,ax=int(-lo[0]),ay=int(-lo[1]),cols=1,n=1)
