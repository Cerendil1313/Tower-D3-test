import sys; sys.path.insert(0,'/home/claude/v3/test')
from nav import *
g=G('http://127.0.0.1:8123/index.html',1600,900); quoi=sys.argv[1:] or ['visite','perdu','gagne']
for i in range(80):
    if g.ev('()=>!!(window.__v3&&window.__v3.pret)'): break
    time.sleep(.5)
time.sleep(1.2); g.ev('()=>{__v3.stop=true}')
chaud="(n)=>{R3.resize(240,135,1);__v3.image(1/30,n);__v3.layout();__v3.image(1/30,1)}"
if 'visite' in quoi:
    g.ev("()=>{__v3.P.diff='visite';__v3.start();__v3.select({t:'socle',si:3});__v3.act('build',{t:'mortar'});for(let i=0;i<2;i++)__v3.act('up');__v3.act('specB');__v3.act('up');__v3.act('up')}"); print('visite',g.ev("()=>{const t=__v3.w.s.towers[3];return [t.type,t.lvl,t.spec,__v3.w.libre]}")); g.ev(chaud,30); time.sleep(1); g.ev(chaud,40); g.shot('/tmp/v1.png')
if 'perdu' in quoi:
    g.ev("()=>{__v3.P.diff='veilleur';__v3.start();const w=__v3.w;w.s.scrap=600;w.build(2,'gun');w.build(3,'mortar');w.start();for(let i=0;i<60*120;i++)w.step(1/60);w.fx.length=0;w.s.lives=0;w.s.status='lost';w.fx.push({k:'leak',n:1,type:'rat'})}"); g.ev(chaud,50); g.shot('/tmp/v2.png'); g.ev(chaud,60); g.shot('/tmp/v3.png'); print(g.ev("()=>document.querySelector('#screen h2').textContent"))
if 'gagne' in quoi:
    g.ev("""()=>{__v3.P.diff='veilleur';__v3.start();const w=__v3.w;const b=(si,t,l,z)=>{w.s.scrap=1e6;w.build(si,t);for(let i=1;i<l;i++)w.raise(si,i>=3?z:undefined)};[[0,'gun',6,'A'],[1,'mortar',5,'B'],[2,'tesla',6,'A'],[3,'gun',4,'B'],[4,'mortar',3],[5,'tesla',5,'B'],[6,'phare',6,'A'],[7,'gun',5,'A'],[10,'mortar',6,'A']].forEach(q=>b(...q));w.start();for(let i=0;i<60*50;i++)w.step(1/60);w.fx.length=0}"""); g.ev(chaud,30); time.sleep(2); g.ev(chaud,40)
    g.ev("()=>{__v3.w.s.enemies.length=0;__v3.w.s.wave=16;__v3.w.s.status='won';__v3.w.fx.push({k:'won'})}"); g.ev(chaud,75); g.shot('/tmp/v4.png'); g.ev(chaud,105); g.shot('/tmp/v5.png'); g.ev(chaud,40); g.shot('/tmp/v6.png'); print(g.ev("()=>document.querySelector('#screen h2').textContent"))
print([l for l in g.log if 'GPU stall' not in l and '404' not in l][:8] or 'aucune erreur'); g.fin()
