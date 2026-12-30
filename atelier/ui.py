# pièces d'interface : plaques de fer, de laiton et d'émail (vues de dessus), petites icônes, tôle répétable
import sys
from recolte3d import *
import cv2
from PIL import Image
def lum_ui(k=1.):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.42,.44,.50,1); bg.inputs[1].default_value=.75*k
    for d,col,e,a in(((-4,5,6),(1,.90,.74),3.4,10),((5,-3,4),(1,.62,.32),1.2,20),((-3,-5,3),(.6,.72,1),.6,30)):
        l=bpy.data.lights.new('s','SUN'); l.color=col; l.energy=e*k; l.angle=rad(a); o=bpy.data.objects.new('s',l); o.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def cam_haut(w,h,ppu):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); o.location=(0,0,30); c.type='ORTHO'; c.ortho_scale=max(w,h)/ppu; c.clip_end=100; bpy.context.scene.collection.objects.link(o); return o
def ton(d,ex=1.35):
    a=np.clip(d['c'][...,3],0,1); rgb=np.clip(d['c'][...,:3]/np.maximum(a,1e-3)[...,None],0,None)*ex; y=np.clip((rgb*(2.51*rgb+.03))/(rgb*(2.43*rgb+.59)+.14),0,1)**(1/2.2); return np.dstack([y,a])
def ecris(im,n,q=88): Image.fromarray((np.clip(im,0,1)*255).round().astype(np.uint8),'RGBA').save(OUT+n+'.webp',quality=q,method=6,exact=True)
def plaque(n,fond,bord,riv,ex=1.35):
    reset(); kit.FAMC[0]='atelier'; lum_ui(); W,H=4.0,1.6
    box(W-.02,H-.02,.16,bord,z=.08,b=.05); box(W-.22,H-.22,.10,fond,z=.15,b=.04); 
    for x in(-1,1):
        for y in(-1,1): ball(.055,riv,16,x=x*(W/2-.22),y=y*(H/2-.22),z=.20,sz=.7)
    bake('p'); d=shoot(RAW+n+'.exr',cam_haut(160,64,40),160,64,40,3); ecris(ton(d,ex),n)
def cadre():
    reset(); kit.FAMC[0]='atelier'; lum_ui(); 
    box(3.9,3.9,.08,'fonte',z=.04,b=.02)
    for s in(-1,1):
        cyl(.055,3.3,'laitonv',ax='x',y=s*1.82,z=.12); cyl(.055,3.3,'laitonv',ax='y',x=s*1.82,z=.12); cyl(.022,3.1,'laiton',ax='x',y=s*1.64,z=.10); cyl(.022,3.1,'laiton',ax='y',x=s*1.64,z=.10)
        for t in(-1,1):
            with T(x=s*1.62,y=t*1.62,z=.08): box(.62,.62,.10,'fonte',z=.05,b=.03,rz=45); torus(.20,.035,'laiton',z=.12,seg=32,n=10); ball(.12,'laitonv',18,z=.12,sz=.7); [torus(.10,.022,'laiton',x=.27*math.cos(a),y=.27*math.sin(a),z=.11,seg=20,n=8) for a in(0,1.571,3.142,4.712)]
    bake('p'); d=shoot(RAW+'ui_cadre.exr',cam_haut(160,160,40),160,160,40,3); im=ton(d,1.25); ecris(im,'ui_cadre')
def tole(N=256):
    r=np.random.RandomState(4); f=np.fft.fftfreq(N)*N; kx,ky=np.meshgrid(f,f); k=np.hypot(kx,ky); k[0,0]=1
    def b(p,s=1,ax=1): 
        kk=np.hypot(kx*ax,ky/ax); kk[0,0]=1; g=np.fft.ifft2(np.fft.fft2(r.randn(N,N))*kk**-p).real; return (g-g.mean())/g.std()
    n1,n2,n3=b(1.7),b(.9),b(1.1,1,3.2); v=.115+.018*n1+.009*n2+.007*n3; rou=np.clip(b(1.8)*.9-.9,0,1)[...,None]; base=np.stack([v*1.02,v*.88,v*.74],-1); base=base*(1-rou*.55)+np.array([.20,.105,.055])*rou*.55
    im=base.astype(np.float32)
    for _ in range(26): x,y=r.randint(0,N,2); L=r.randint(8,46); a=r.uniform(-.5,.5)+(1.57 if r.rand()<.2 else 0); c=r.uniform(.012,.05); t=np.zeros((N,N),np.float32); [cv2.line(t,(int(x+dx),int(y+dy)),(int(x+dx+L*math.cos(a)),int(y+dy+L*math.sin(a))),1.,1,cv2.LINE_AA) for dx in(-N,0,N) for dy in(-N,0,N)]; im+=t[...,None]*c
    Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8),'RGB').save(OUT+'ui_tole.webp',quality=82,method=6)
def flacons():
    for x,y,h in((-.20,.05,1.),(.19,.08,.86),(.02,-.20,.72)):
        with T(x=x,y=y,sc=h): lathe([(0,.02),(.16,.03),(.18,.10),(.18,.34),(.10,.44),(.07,.48),(.07,.58),(0,.58)],'fiole',28); torus(.185,.018,'laiton',z=.07,seg=28,n=8); torus(.185,.014,'laiton',z=.33,seg=28,n=8); lathe([(.085,.56),(.085,.66),(.04,.70),(0,.70)],'laiton',20)
def coil():
    kit.FAMC[0]='tesla'; cyl(.34,.10,'fonte',z=.05); torus(.30,.03,'laiton',z=.10,seg=32,n=8); cyl(.13,.70,'cuivre',z=.45); [torus(.14,.018,'cuivre',z=.18+.05*i,seg=28,n=6) for i in range(11)]; torus(.27,.075,'nickel',z=.86,seg=36,n=14); ball(.13,'lampe',20,z=.90)
def lant(): 
    kit.FAMC[0]='gun'; lant_verre(.30,.62,'bronze',8); pipe([(-.18,0,.86),(-.16,0,1.05),(0,0,1.12),(.16,0,1.05),(.18,0,.86)],.028,'bronze',rf=.1); torus(.31,.022,'laiton',z=.05,seg=32,n=8)
def obus3(): [shell(.95-.12*i,.15,x=x,y=y,z=0) for i,(x,y) in enumerate(((-.02,.12),(-.34,-.02),(.32,-.08)))]
ICO=[('f',lambda: tas3('f',.52,.30,44,5,1.15)),('c',lambda: tas3('c',.50,.30,46,5,1.15)),('u',lambda: tas3('u',.50,.30,46,5,1.15)),('a',lambda: charge('a',1)),('b',lambda: charge('b',1)),('v',flacons),
     ('wagon',lambda: wagon_i()),('rail',lambda: rail_i()),('barrage',obus3),('barricade',lambda: barr_i()),('surtension',coil),('lanterne',lant)]
def wagon_i():
    with T(rz=-28): wagon3(); 
    with T(rz=-28,z=.34): tas3('f',.34,.24,30,2,.7)
def rail_i():
    with T(rz=-24): tuile('h')
def barr_i():
    with T(rz=62): barricade3(False)
def icones(S=144):
    out=[]
    for n,f in ICO:
        reset(); kit.FAMC[0]='atelier'; lum_ui(1.15); f(); o=bake(); co=coords(o); sx=co[:,0]; sy=-(co[:,1]*SE+co[:,2]*CE); x0,x1,y0,y1=sx.min(),sx.max(),sy.min(),sy.max(); k=(S-10)/max(x1-x0,y1-y0); d=shoot(RAW+'ui_i.exr',cam((x0+x1)/2,-(y0+y1)/2/SE,S,S,k),S,S,24,2); out.append(ton(d,1.45)); print(n,flush=True)
    im=np.concatenate([np.concatenate(out[i:i+6],1) for i in(0,6)],0); ecris(im,'ui_petits',90)
EMI['fiole']=('#5b2ad0',1.15)
def betes(S=216):
    from monstres import LISTE
    BE=['rat','automate','scaph','vespere','goudron','taupe','spectre','loco','araignee','golem','escarbille','saboteur','forgeron','egoutier','cuirassier','colosse']; ROT={'loco':-38,'taupe':-35,'rat':-32,'vespere':-70,'araignee':-62,'egoutier':-70}; out=[]
    for n in BE:
        reset(); kit.FAMC[0]='brume'; lum_ui(1.0); f,nf=LISTE[n]; f(1/nf); o=bake(); o.matrix_world=Matrix.Rotation(rad(ROT.get(n,-62)),4,'Z')@o.matrix_world; bpy.context.view_layer.update(); co=coords(o); sx=co[:,0]; sy=-(co[:,1]*SE+co[:,2]*CE); x0,x1,y0,y1=sx.min(),sx.max(),sy.min(),sy.max(); k=(S-14)/max(x1-x0,y1-y0); d=shoot(RAW+'ui_b.exr',cam((x0+x1)/2,-(y0+y1)/2/SE,S,S,k),S,S,16,2); out.append(ton(d,1.35)); print(n,flush=True)
    ecris(np.concatenate([np.concatenate(out[i:i+8],1) for i in(0,8)],0),'ui_betes',88)
def fiole_seule(S=144):
    reset(); kit.FAMC[0]='atelier'; lum_ui(1.15); flacons(); o=bake(); co=coords(o); sx=co[:,0]; sy=-(co[:,1]*SE+co[:,2]*CE); x0,x1,y0,y1=sx.min(),sx.max(),sy.min(),sy.max(); k=(S-10)/max(x1-x0,y1-y0); d=shoot(RAW+'ui_i.exr',cam((x0+x1)/2,-(y0+y1)/2/SE,S,S,k),S,S,24,2); im=np.asarray(Image.open(OUT+'ui_petits.webp').convert('RGBA')).astype(np.float32)/255; im=im.copy(); im[0:S,5*S:6*S]=ton(d,1.45); ecris(im,'ui_petits',92)
if __name__=='__main__':
    t=time.time(); q=sys.argv[1]
    if q in('plaques','tout'): plaque('ui_plaque','fonte','acierbleu','laitonv',1.5); plaque('ui_laiton','laiton','laitonv','fonte',1.25); plaque('ui_cire','rougep','laitonv','laiton',1.7); cadre(); tole()
    if q in('icones','tout'): icones()
    if q=='fiole': fiole_seule()
    if q in('betes','tout'): betes()
    print('OK ui',q,round(time.time()-t),'s')
