# une nuit entière jouée par le joueur automatique dans la vraie page : python3 partie.py veilleur [fichier plan] [captures 0/1]
import sys; sys.path.insert(0,'/home/claude/v3/test')
from nav import *
D='/home/claude/v3/test/'; diff=sys.argv[1] if len(sys.argv)>1 else 'veilleur'; plan=json.load(open(sys.argv[2] if len(sys.argv)>2 else D+'plan_fort.json')); cap=len(sys.argv)>3 and sys.argv[3]=='1'
src=open(D+'bot.js').read().split("function plan(o)")[0].split("const V3=require('../js/recolte.js');")[1]; ch=open(D+'cherche.js').read().split("const V3=require")[1].split("\n",1)[1].split("function run(")[0]
g=G('http://127.0.0.1:8123/index.html',1600,900)
for i in range(80):
    if g.ev('()=>!!(window.__v3&&window.__v3.pret)'): break
    time.sleep(.5)
g.ev("(d)=>{__v3.stop=true;__v3.P.diff=d;__v3.start()}",diff)
g.ev("()=>{"+src+ch+";window.bot=mk(__v3.w,"+json.dumps(plan)+",{});bot.first();__v3.act('call');window.go=(sec)=>{const w=__v3.w;for(let t=0;t<sec&&w.s.status==='run';t+=1.5){__v3.tick(1/60,90);if(w.s.status==='run')bot();}}}")
INFO="()=>{const w=__v3.w,s=w.s,h=w.h;return [s.status,'v'+s.wave,Math.round(s.t)+'s','vie '+s.lives,'f'+Math.round(s.scrap),'a'+Math.round(h.a),'b'+Math.round(h.b),'v'+h.v,h.mach.length+' mach','rangs '+w.force(),s.enemies.length+' ennemis']}"
for n in range(13):
    g.ev("()=>go(75)"); print(*g.ev(INFO))
    if cap: g.ev("()=>__v3.image(1/60,2)"); time.sleep(1.5); g.ev("()=>__v3.image(1/60,14)"); g.shot(f'/tmp/n{n}.png')
    if g.ev("()=>__v3.w.s.status")!='run': break
g.ev("()=>__v3.tick(1/60,400)"); g.ev("()=>__v3.image(1/30,3)"); time.sleep(.3); g.shot('/tmp/n_fin.png'); print(g.ev("()=>(document.querySelector('#screen h2')||{}).textContent"),[l for l in g.log if 'GPU stall' not in l and '404' not in l][:8] or 'aucune erreur'); g.fin()
