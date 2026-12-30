# captures de vraies situations de jeu : python3 vues.py difficulté plan t1 t2 …
import sys; sys.path.insert(0,'/home/claude/v3/test')
from nav import *
D='/home/claude/v3/test/'; diff=sys.argv[1]; plan=json.load(open(sys.argv[2])); T=[int(x) for x in sys.argv[3:]]
src=open(D+'bot.js').read().split("function plan(o)")[0].split("const V3=require('../js/recolte.js');")[1]; ch=open(D+'cherche.js').read().split("const V3=require")[1].split("\n",1)[1].split("function run(")[0]
g=G('http://127.0.0.1:8123/index.html',1600,900)
for i in range(80):
    if g.ev('()=>!!(window.__v3&&window.__v3.pret)'): break
    time.sleep(.5)
g.ev("(d)=>{__v3.stop=true;__v3.P.diff=d;__v3.P.guide=false;__v3.start()}",diff)
g.ev("()=>{"+src+ch+";window.bot=mk(__v3.w,"+json.dumps(plan)+",{});bot.first();__v3.act('call');window.go=(sec)=>{const w=__v3.w;for(let t=0;t<sec&&w.s.status==='run';t+=1.5){__v3.tick(1/60,90);if(w.s.status==='run')bot();}}}")
t0=0
for n,t in enumerate(T):
    g.ev(f"()=>go({t-t0})"); t0=t; g.ev("async()=>{const L=[];__v3.w.s.enemies.forEach(e=>L.push('m_'+e.type));__v3.w.s.towers.forEach(t=>{if(t){const v=t.lvl>3?t.spec:'';L.push('b_'+t.type+t.lvl,'b_'+t.type+t.lvl+v,'t_'+t.type+t.lvl+v)}});__v3.w.h.mach.forEach(m=>L.push('r_'+m.type+Math.min(3,m.lvl),'r_bras'+Math.min(3,m.lvl)));await R3.veut([...new Set(L)]);R3.reset();R3.resize(240,135,1);__v3.image(1/60,150);__v3.layout();document.querySelector('#toasts').innerHTML='';__v3.image(1/60,1)}"); g.shot(f'/tmp/u{n}.png'); print(t,g.ev("()=>[__v3.w.s.wave,__v3.w.s.lives,__v3.w.s.enemies.length,JSON.stringify(R3.stats)]"))
print([l for l in g.log if 'GPU stall' not in l][:6] or 'aucune erreur'); g.fin()
