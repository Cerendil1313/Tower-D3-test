import sys; sys.path.insert(0,'/home/claude/v3/test')
from nav import *
def un(W,H,nom,dpr=1,q=('betes',)):
    g=G('http://127.0.0.1:8123/index.html',W,H,dpr)
    for i in range(80):
        if g.ev('()=>!!(window.__v3&&window.__v3.pret)'): break
        time.sleep(.5)
    time.sleep(1.2); g.ev('()=>{__v3.stop=true;__v3.P.guide=true}'); g.ev('()=>{for(let i=0;i<3;i++)__v3.image(1/30,1)}'); time.sleep(3.5); g.ev('()=>{R3.resize(240,135,1,{l:0,r:0,t:0,b:0});__v3.image(1/30,60);__v3.layout();__v3.image(1/30,1)}')
    if 'titre' in q: g.shot(f'/tmp/{nom}_titre.png')
    if 'nuit' in q: g.ev("()=>__v3.voir('nuit')"); g.shot(f'/tmp/{nom}_nuit.png')
    if 'arsenal' in q: g.ev("()=>__v3.voir('arsenal','tesla')"); g.shot(f'/tmp/{nom}_ars.png')
    if 'betes' in q: g.ev("()=>__v3.voir('betes')"); g.shot(f'/tmp/{nom}_betes.png')
    if 'jeu' in q: g.ev("()=>{__v3.start();__v3.select({t:'socle',si:2});__v3.image(1/30,2)}"); g.shot(f'/tmp/{nom}_jeu.png')
    print(nom,[l for l in g.log if 'GPU stall' not in l and '404' not in l][:6] or 'ok', g.ev('()=>[document.documentElement.scrollWidth,innerWidth]')); g.fin()
if __name__=='__main__':
    for a in sys.argv[1:]: n,s=a.split(':'); w,h=s.split('x')[:2]; un(int(w),int(h),n)
