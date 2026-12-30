# gestes à la souris dans la vraie page : rails, boucle, traversée, pont, pose, pouvoirs, évolution, touches, écrans
import sys; sys.path.insert(0,'/home/claude/v3/test')
from nav import *
W,H=(int(x) for x in (sys.argv[1] if len(sys.argv)>1 else '1600x900').split('x'))
g=G('http://127.0.0.1:8123/index.html',W,H); R=[]
def ok(n,v): R.append(bool(v)); print(('OK   ' if v else 'RATÉ ')+n)
for i in range(80):
    if g.ev('()=>!!(window.__v3&&window.__v3.pret)'): break
    time.sleep(.5)
time.sleep(1.2); g.ev('()=>{__v3.stop=true}'); im=lambda n=1,dt=1/30: g.ev('([dt,n])=>{__v3.image(dt,n)}',[dt,n]); im()
g.p.click('text=Jouer la nuit'); g.p.click('[data-doc=mortar][data-v=S]'); g.p.click('[data-diff=veilleur]'); g.p.click('text=Allumer la Lanterne'); im(2)
rich="()=>{const w=__v3.w;w.s.scrap=5000;w.h.a=900;w.h.b=900;w.h.v=30;}"; g.ev(rich)
xy=lambda x,y: g.ev('([x,y])=>R3.toScreen(x,y)',[x,y]); cell=lambda i,j: xy(i*40,j*40)
def click(i,j,dx=20,dy=20): x,y=xy(i*40+dx,j*40+dy); g.p.mouse.click(x,y); im()
def drag(*P):
    x,y=cell(*P[0]); g.p.mouse.move(x,y); g.p.mouse.down()
    for q in P[1:]: x,y=cell(*q); g.p.mouse.move(x,y,steps=8)
    g.p.mouse.up(); im()
key=lambda k: (g.p.keyboard.press(k),im()); toast=lambda: g.ev("()=>document.querySelector('#toasts').innerText")
key('c'); drag((22,18),(20,18),(20,14),(25,14),(25,19),(22,19)); L=g.ev("()=>{const L=__v3.w.h.lines[0];return L&&[L.cells.length,L.loop]}"); ok(f'boucle {L}',L and L[1])
drag((12,17),(12,10)); L=g.ev("()=>__v3.w.h.lines[1]&&__v3.w.h.lines[1].cells.map(c=>c.join(','))"); ok('traversée tout droit',L and '12,13' in L); drag((3,6),(3,4)); ok('aucun rail ne finit dans la rue',g.ev("()=>__v3.w.h.lines.every(L=>!__v3.w.street.has(L.cells[L.cells.length-1].join(',')))")); key('Escape')
x,y=cell(12,15); g.p.mouse.click(x,y); im(); ok('ligne choisie',g.ev("()=>__v3.ui.sel&&__v3.ui.sel.t")=='line'); g.shot('/tmp/g0.png'); g.p.click('[data-a=pont]'); im(); ok('pont',g.ev("()=>__v3.w.h.ponts.size")==1); key('Escape')
click(16,11); key('2'); ok('mortier construit au clavier',g.ev("()=>(__v3.w.s.towers[3]||{}).type")=='mortar'); g.p.click('[data-a=aim]'); x,y=xy(18*40,8*40); g.p.mouse.click(x,y); im(); ok('point pilonné',g.ev("()=>!!__v3.w.s.towers[3].aimPt")); key('Escape')
click(10,11); g.p.click('[data-a=build][data-t=gun]'); im(); ok('mitrailleuse construite à la souris',g.ev("()=>(__v3.w.s.towers[2]||{}).type")=='gun'); key('Escape')
key('f'); g.ev(rich); g.ev("()=>__v3.tick(1/60,60*46)"); im()
key('q'); x,y=cell(4,4); g.p.mouse.click(x,y); im(); ok('barrage',g.ev("()=>__v3.w.s.cds.barrage")>0); key('w'); x,y=cell(9,8); g.p.mouse.click(x,y); im(); ok('barricade',g.ev("()=>__v3.w.s.barricades.length")>0); key('e'); click(16,11); ok('surtension',g.ev("()=>__v3.w.s.towers[3].over")>0)
g.ev('()=>{R3.centre(330,300,2.4);__v3.image(1/30,9)}'); g.shot('/tmp/g1.png'); g.ev('()=>{R3.z=1;__v3.layout();__v3.image(1/30,1)}'); key(' '); ok('pause',g.ev("()=>document.body.classList.contains('paused')")); key('m'); click(16,14); ok('manufacture posée en pause '+repr(toast()),g.ev("()=>__v3.w.h.mach.some(m=>m.type==='manu')"))
key('g'); x,y=xy(10*40+20,14*40+20); g.p.mouse.move(x,y); im(2); g.shot('/tmp/g2.png'); g.p.mouse.click(x,y); im(); ok('glaneur posé',g.ev("()=>__v3.w.h.mach.some(m=>m.type==='glan')"))
click(16,11); key('u'); key('u'); ok('rang 3 en pause',g.ev("()=>__v3.w.s.towers[3].lvl")==3); key('u'); ok('voie demandée',"voie" in toast()); g.shot('/tmp/g3.png'); key('a'); ok('commande de pièce',g.ev("()=>__v3.w.h.orders.length+(__v3.w.s.towers[3].pend?1:0)")>0)
key('Escape'); key('Escape'); ok('menu',g.p.is_visible('text=Reprendre')); g.shot('/tmp/g4.png'); g.p.click('text=Réglages et touches'); g.p.click('[data-key=rail]'); g.p.keyboard.press('z'); ok('touche changée',g.ev("()=>document.querySelector('[data-key=rail]').textContent")=='Z'); g.p.click('[data-reg=sang][data-v=false]'); ok('sang coupé',g.ev("()=>R3.opt.sang")==False); g.p.click('text=Retour'); g.p.click('text=Bestiaire'); g.p.click('text=Retour'); g.p.click('text=Reprendre'); im(); key('z'); ok('outil rail sur Z',g.ev("()=>__v3.ui.tool")=='rail'); key('Escape')
x,y=xy(800,440); g.p.mouse.move(x,y); g.p.mouse.wheel(0,-400); im(); z=g.ev('()=>R3.z'); ok(f'zoom {z:.2f}',z>1); a=g.ev('()=>R3.cx'); g.p.mouse.down(); g.p.mouse.move(x-120,y,steps=6); g.p.mouse.up(); im(); ok('déplacement',abs(g.ev('()=>R3.cx')-a)>20)
print(sum(R),'/',len(R),[l for l in g.log if 'GPU stall' not in l and '404' not in l][:8] or 'aucune erreur'); g.fin()
